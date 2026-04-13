import type { DebateMode, Message } from '@/types/debate';

// 모드별 행동 동사
function getModeAction(mode: DebateMode): string {
  switch (mode) {
    case 'debate': return '반박';
    case 'collaborative': return '보완';
    case 'cross-validation': return '검증';
    case 'free': return '자유롭게 의견 교환';
  }
}

// Layer 4-1: 첫 번째 발언자 프롬프트
export function getFirstSpeakerPrompt(
  topic: string,
  moderatorMessage?: string,
): string {
  let prompt = `[토론 시작]
주제: "${topic}"

당신이 이 라운드의 첫 번째 발언자입니다.
주제에 대한 당신의 입장을 밝혀주세요.`;

  if (moderatorMessage) {
    prompt += `\n\n사회자 메시지: "${moderatorMessage}"\n이 메시지를 고려하여 발언하세요.`;
  }

  return prompt;
}

// Layer 4-2: 후속 발언자 프롬프트
export function getFollowUpPrompt(
  previousMessages: { panelistName: string; round: number; content: string }[],
  mode: DebateMode,
  moderatorMessage?: string,
): string {
  let prompt = '[이전 발언 기록]\n';

  for (const msg of previousMessages) {
    prompt += `---\n[${msg.panelistName} - Round ${msg.round}]\n${msg.content}\n---\n\n`;
  }

  if (moderatorMessage) {
    prompt += `[사회자 코멘트]\n${moderatorMessage}\n\n`;
  }

  if (mode === 'free') {
    prompt += `위 발언들은 참고만 하세요. 이전 발언에 반응하거나 반박할 필요 없습니다.\n`;
    prompt += `당신만의 독립적인 관점에서 자유롭게 의견을 말하세요.`;
  } else {
    prompt += `위 발언들을 참고하여 당신의 차례에 발언하세요.\n`;
    prompt += `이전 발언자들의 주장에 대해 ${getModeAction(mode)}하세요.`;
  }

  return prompt;
}

// Layer 4-3: 최종 라운드 마무리 프롬프트
export function getFinalRoundPrompt(): string {
  return `이것이 마지막 라운드입니다.
지금까지의 토론을 종합하여 최종 입장을 정리해주세요.

다음을 포함하세요:
1. 당신의 최종 입장 (한 줄 요약)
2. 토론을 통해 수정/강화된 부분
3. 여전히 견해가 다른 핵심 쟁점`;
}

// 토론 요약 생성 프롬프트
export function getSummaryPrompt(
  topic: string,
  fullTranscript: string,
  panelistNames: string[],
): string {
  const namesList = panelistNames.map((n) => `- ${n}: (1~2문장)`).join('\n');

  return `다음은 "${topic}" 주제로 진행된 AI 토론의 전체 기록입니다.

[토론 기록]
${fullTranscript}

위 토론을 다음 형식으로 요약해주세요:

## 토론 요약

### 각 참가자 최종 입장
${namesList}

### 합의점
- (모든 참가자가 동의한 내용)

### 주요 쟁점
- (견해가 갈린 핵심 포인트)

### 핵심 인사이트
- (토론을 통해 도출된 주목할 만한 관점이나 발견)`;
}

// 이전 라운드 요약용 프롬프트 (컨텍스트 윈도우 관리)
export function getRoundSummaryPrompt(messages: Message[]): string {
  const transcript = messages
    .map((m) => `[${m.panelistId || '사회자'}] ${m.content}`)
    .join('\n\n');

  return `다음 토론 라운드의 내용을 3~4문장으로 요약하세요. 각 참가자의 핵심 주장을 포함하세요.

${transcript}`;
}
