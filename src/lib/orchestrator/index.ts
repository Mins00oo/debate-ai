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
      maxTokens: Math.max(config.maxTokensPerTurn * 2, 800),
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
    // 실제 에러 상세 로깅 (디버깅용)
    const rawError = error as Record<string, unknown>;
    console.error(`[Debate] ${panelist.name} 에러:`, {
      status: rawError?.status,
      code: rawError?.code,
      type: rawError?.type,
      message: error instanceof Error ? error.message.substring(0, 300) : String(error),
    });

    let errorMsg = '알 수 없는 오류가 발생했습니다.';
    if (error instanceof Error) {
      const msg = error.message;
      const status = (rawError?.status as number) ?? 0;

      if (status === 429 || msg.includes('429') || msg.includes('Too Many Requests') || msg.includes('Rate limit')) {
        errorMsg = `${panelist.name} API 호출 한도를 초과했습니다. 잠시 후 다시 시도해주세요. (429)`;
      } else if (status === 401 || msg.includes('Incorrect API key') || msg.includes('invalid_api_key')) {
        errorMsg = `${panelist.name} API 키가 유효하지 않습니다. (401)`;
      } else if (status === 403 || msg.includes('Missing scopes') || msg.includes('insufficient permissions')) {
        errorMsg = `${panelist.name} API 권한이 부족합니다. OpenAI 계정 인증(Verification)이 필요할 수 있습니다. (403)`;
      } else if (status === 404 || msg.includes('not_found')) {
        errorMsg = `${panelist.name} 모델을 찾을 수 없습니다. (404)`;
      } else if (status === 400 || msg.includes('Unsupported parameter')) {
        errorMsg = `${panelist.name} 요청 파라미터 오류입니다. (400: ${msg.substring(0, 80)})`;
      } else if (msg.includes('timeout') || msg.includes('ETIMEDOUT')) {
        errorMsg = `${panelist.name} 응답 시간이 초과되었습니다.`;
      } else {
        errorMsg = `${panelist.name}: ${msg.length > 120 ? msg.substring(0, 120) + '...' : msg} (${status || 'unknown'})`;
      }
    }
    yield {
      type: 'error',
      data: { message: errorMsg },
    };
  }
}
