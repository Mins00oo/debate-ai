import type { DebateConfig, Message } from '@/types/debate';
import type { ChatMessage } from '@/lib/ai/types';
import { buildSystemPrompt } from '@/lib/prompts/system';
import { getFirstSpeakerPrompt, getFollowUpPrompt, getFinalRoundPrompt } from '@/lib/prompts/templates';
import { getCurrentPanelist } from './turn-manager';

// 컨텍스트 윈도우 관리를 위한 최대 라운드 수 (전문 유지)
const MAX_FULL_ROUNDS = 2;

interface BuildContextResult {
  systemPrompt: string;
  chatMessages: ChatMessage[];
}

// 메시지를 대화 기록 형태로 변환
function messagesToChatHistory(messages: Message[], config: DebateConfig): ChatMessage[] {
  const chatMessages: ChatMessage[] = [];

  for (const msg of messages) {
    if (msg.role === 'moderator') {
      chatMessages.push({
        role: 'user',
        content: `[사회자]: ${msg.content}`,
      });
    } else {
      const panelist = config.panelists.find((p) => p.id === msg.panelistId);
      const name = panelist?.name ?? msg.panelistId ?? 'Unknown';
      chatMessages.push({
        role: 'assistant',
        content: `[${name}]: ${msg.content}`,
      });
    }
  }

  return chatMessages;
}

// 이전 라운드 메시지를 요약 형태로 변환 (간략화)
function summarizeOldRounds(messages: Message[], config: DebateConfig): string {
  const roundGroups = new Map<number, Message[]>();
  for (const msg of messages) {
    if (!roundGroups.has(msg.round)) {
      roundGroups.set(msg.round, []);
    }
    roundGroups.get(msg.round)!.push(msg);
  }

  const summaries: string[] = [];
  for (const [round, msgs] of roundGroups) {
    const parts = msgs.map((m) => {
      if (m.role === 'moderator') {
        return `사회자: ${m.content.slice(0, 100)}...`;
      }
      const panelist = config.panelists.find((p) => p.id === m.panelistId);
      const name = panelist?.name ?? 'Unknown';
      return `${name}: ${m.content.slice(0, 100)}...`;
    });
    summaries.push(`[Round ${round} 요약]\n${parts.join('\n')}`);
  }

  return summaries.join('\n\n');
}

// 전체 컨텍스트 빌드
export function buildContext(
  config: DebateConfig,
  messages: Message[],
  currentTurnIndex: number,
  currentRound: number,
): BuildContextResult {
  const panelist = getCurrentPanelist(config, currentTurnIndex);
  if (!panelist) {
    throw new Error('현재 턴에 해당하는 패널리스트를 찾을 수 없습니다.');
  }

  // 토큰 제한에 따른 대략적 글자 수 (한국어 기준 1토큰 ≈ 0.75자)
  const maxLength = Math.floor(config.maxTokensPerTurn * 0.75);

  // Layer 1~3: 시스템 프롬프트 빌드
  const systemPrompt = buildSystemPrompt(config.mode, {
    topic: config.topic,
    panelists: config.panelists.map((p) => p.name).join(', '),
    currentPanelistName: panelist.name,
    currentRound,
    totalRounds: config.rounds,
    maxLength,
  });

  // Layer 4: 턴 컨텍스트
  const chatMessages: ChatMessage[] = [];

  // 이전 라운드 기록 처리
  const currentRoundMessages = messages.filter((m) => m.round === currentRound);
  const previousRoundMessages = messages.filter((m) => m.round < currentRound);

  if (previousRoundMessages.length > 0) {
    // 오래된 라운드는 요약, 최근 라운드는 전문
    const recentRoundStart = Math.max(1, currentRound - MAX_FULL_ROUNDS);
    const oldMessages = previousRoundMessages.filter((m) => m.round < recentRoundStart);
    const recentMessages = previousRoundMessages.filter((m) => m.round >= recentRoundStart);

    if (oldMessages.length > 0) {
      chatMessages.push({
        role: 'user',
        content: `[이전 라운드 요약]\n${summarizeOldRounds(oldMessages, config)}`,
      });
      chatMessages.push({
        role: 'assistant',
        content: '이전 라운드의 내용을 확인했습니다.',
      });
    }

    // 최근 라운드 전문
    chatMessages.push(...messagesToChatHistory(recentMessages, config));
  }

  // 현재 라운드 메시지
  if (currentRoundMessages.length > 0) {
    // 현재 라운드에 이미 발언된 내용이 있으면 (후속 발언자)
    const prevMsgs = currentRoundMessages.map((m) => {
      const p = config.panelists.find((x) => x.id === m.panelistId);
      return {
        panelistName: m.role === 'moderator' ? '사회자' : (p?.name ?? 'Unknown'),
        round: m.round,
        content: m.content,
      };
    });

    // 마지막 사회자 메시지 추출
    const lastModeratorMsg = [...messages]
      .reverse()
      .find((m) => m.role === 'moderator');

    const turnPrompt = getFollowUpPrompt(
      prevMsgs,
      config.mode,
      lastModeratorMsg?.content,
    );

    chatMessages.push({ role: 'user', content: turnPrompt });
  } else {
    // 라운드 첫 번째 발언자
    const lastModeratorMsg = [...messages]
      .reverse()
      .find((m) => m.role === 'moderator');

    chatMessages.push({
      role: 'user',
      content: getFirstSpeakerPrompt(config.topic, lastModeratorMsg?.content),
    });
  }

  // 최종 라운드면 마무리 지시 추가
  if (config.rounds !== 0 && currentRound >= config.rounds) {
    const lastMsg = chatMessages[chatMessages.length - 1];
    if (lastMsg) {
      lastMsg.content += '\n\n' + getFinalRoundPrompt();
    }
  }

  return { systemPrompt, chatMessages };
}
