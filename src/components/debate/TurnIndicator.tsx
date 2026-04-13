'use client';

import type { DebateMode, Panelist } from '@/types/debate';
import { Badge } from '@/components/ui/badge';

interface TurnIndicatorProps {
  topic: string;
  mode: DebateMode;
  currentRound: number;
  totalRounds: number;
  currentPanelist: Panelist | null;
  isStreaming: boolean;
  isModeratorTurn: boolean;
}

const modeLabels: Record<DebateMode, { icon: string; label: string }> = {
  debate: { icon: '⚔️', label: '논쟁' },
  collaborative: { icon: '🤝', label: '상호보완' },
  'cross-validation': { icon: '🔍', label: '교차검증' },
  free: { icon: '💭', label: '자유토론' },
};

export function TurnIndicator({
  topic,
  mode,
  currentRound,
  totalRounds,
  currentPanelist,
  isStreaming,
  isModeratorTurn,
}: TurnIndicatorProps) {
  const modeInfo = modeLabels[mode];
  const roundsText = totalRounds === 0 ? `${currentRound}` : `${currentRound}/${totalRounds}`;

  return (
    <div className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b px-4 py-3 space-y-1">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold truncate max-w-md">
          📌 {topic}
        </h2>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            {modeInfo.icon} {modeInfo.label}
          </Badge>
          <Badge variant="secondary">
            라운드 {roundsText}
          </Badge>
        </div>
      </div>

      {/* 현재 발언자 표시 */}
      <div className="text-xs text-muted-foreground">
        {isStreaming && currentPanelist && (
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <span style={{ color: currentPanelist.color }}>
              {currentPanelist.avatar} {currentPanelist.name}
            </span>
            발언 중...
          </span>
        )}
        {isModeratorTurn && !isStreaming && (
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
            👤 사회자 턴 — 발언하거나 패스하세요
          </span>
        )}
        {!isStreaming && !isModeratorTurn && !currentPanelist && (
          <span>토론 대기 중...</span>
        )}
      </div>
    </div>
  );
}
