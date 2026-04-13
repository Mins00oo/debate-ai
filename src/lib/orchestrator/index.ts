import type { StreamRequest, SSEEventType, Panelist } from '@/types/debate';
import { getAIClient } from '@/lib/ai';
import { buildContext } from './context-builder';
import { getCurrentPanelist, getNextAction } from './turn-manager';

interface SSEEvent {
  type: SSEEventType;
  data: unknown;
}

// 메인 오케스트레이터: 한 턴의 AI 발언을 SSE 이벤트 스트림으로 생성
export async function* orchestrateDebateTurn(
  request: StreamRequest,
): AsyncGenerator<SSEEvent> {
  const { config, messages, currentTurnPanelistId } = request;

  // 현재 턴 패널리스트 조회
  const turnIndex = config.turnOrder.indexOf(currentTurnPanelistId);
  if (turnIndex === -1) {
    yield { type: 'error', data: { message: `패널리스트를 찾을 수 없습니다: ${currentTurnPanelistId}` } };
    return;
  }

  const panelist: Panelist | null = getCurrentPanelist(config, turnIndex);
  if (!panelist) {
    yield { type: 'error', data: { message: '패널리스트 정보 조회 실패' } };
    return;
  }

  // 현재 라운드 계산 (메시지 기록에서 추론)
  const currentRound = messages.length > 0
    ? Math.max(...messages.map((m) => m.round))
    : 1;

  // turn_start 이벤트
  yield {
    type: 'turn_start',
    data: { panelistId: panelist.id, round: currentRound },
  };

  try {
    // 컨텍스트 빌드 (시스템 프롬프트 + 대화 기록)
    const { systemPrompt, chatMessages } = buildContext(
      config,
      messages,
      turnIndex,
      currentRound,
    );

    // AI 클라이언트 호출
    const client = getAIClient(panelist.provider);
    let tokenCount = 0;

    for await (const token of client.streamChat({
      model: panelist.model,
      systemPrompt,
      messages: chatMessages,
      maxTokens: config.maxTokensPerTurn,
    })) {
      tokenCount++;
      yield { type: 'token', data: { content: token } };
    }

    // turn_end 이벤트
    yield {
      type: 'turn_end',
      data: { panelistId: panelist.id, tokenCount },
    };

    // 다음 행동 결정
    const nextAction = getNextAction(config, currentRound, turnIndex);
    if (nextAction === 'moderator_turn' || nextAction === 'debate_end') {
      yield {
        type: 'round_end',
        data: {
          round: currentRound,
          nextAction: nextAction === 'debate_end' ? 'debate_end' : 'moderator_turn',
        },
      };
    }
  } catch (error) {
    yield {
      type: 'error',
      data: {
        message: error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.',
      },
    };
  }
}
