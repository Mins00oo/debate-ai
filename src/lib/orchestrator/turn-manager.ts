import type { DebateConfig, Panelist } from '@/types/debate';

// 현재 턴의 패널리스트 반환
export function getCurrentPanelist(
  config: DebateConfig,
  turnIndex: number,
): Panelist | null {
  const panelistId = config.turnOrder[turnIndex];
  if (!panelistId) return null;
  return config.panelists.find((p) => p.id === panelistId) ?? null;
}

// 현재 라운드의 AI 발언이 모두 끝났는지
export function isRoundComplete(
  config: DebateConfig,
  turnIndex: number,
): boolean {
  return turnIndex >= config.turnOrder.length;
}

// 토론이 끝났는지 (무제한이면 항상 false)
export function isDebateComplete(
  config: DebateConfig,
  currentRound: number,
): boolean {
  if (config.rounds === 0) return false; // 무제한
  return currentRound > config.rounds;
}

// 다음 행동 결정
export type NextAction = 'next_turn' | 'moderator_turn' | 'next_round' | 'debate_end';

export function getNextAction(
  config: DebateConfig,
  currentRound: number,
  turnIndex: number,
): NextAction {
  // 아직 이번 라운드에서 발언할 AI가 남았으면
  if (turnIndex < config.turnOrder.length - 1) {
    return 'next_turn';
  }

  // 이번 라운드 AI 발언 모두 끝남 → 사회자 턴
  if (turnIndex === config.turnOrder.length - 1) {
    return 'moderator_turn';
  }

  // 사회자 턴도 끝났으면
  if (config.rounds !== 0 && currentRound >= config.rounds) {
    return 'debate_end';
  }

  return 'next_round';
}

// 발언 순서 생성 (기본: panelists 순서대로)
export function createTurnOrder(panelists: Panelist[], shuffle = false): string[] {
  const ids = panelists.map((p) => p.id);
  if (shuffle) {
    // Fisher-Yates 셔플
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }
  return ids;
}
