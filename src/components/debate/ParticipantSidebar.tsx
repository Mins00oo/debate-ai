'use client';

import type { Panelist } from '@/types/debate';
import { Separator } from '@/components/ui/separator';

interface ParticipantSidebarProps {
  panelists: Panelist[];
  currentPanelistId: string | null;
  currentRound: number;
  totalRounds: number;
  turnCounts: Record<string, number>;
  onRoundClick: (round: number) => void;
}

export function ParticipantSidebar({
  panelists,
  currentPanelistId,
  currentRound,
  totalRounds,
  turnCounts,
  onRoundClick,
}: ParticipantSidebarProps) {
  const totalTurns = totalRounds === 0 ? currentRound + 2 : totalRounds;
  const rounds = Array.from({ length: Math.max(totalTurns, currentRound) }, (_, i) => i + 1);

  return (
    <div className="w-48 flex-shrink-0 space-y-4 p-4 bg-muted/30 rounded-xl border">
      {/* 참가자 목록 */}
      <div className="space-y-1">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">참가자</h3>
        {panelists.map((p) => {
          const isActive = p.id === currentPanelistId;
          const count = turnCounts[p.id] ?? 0;
          return (
            <div
              key={p.id}
              className={`flex items-center gap-2 p-2 rounded-lg transition-all ${
                isActive ? 'bg-white shadow-sm ring-2' : ''
              }`}
              style={isActive ? { '--tw-ring-color': p.color } as React.CSSProperties : undefined}
            >
              <span className="text-base">{p.avatar}</span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate" style={{ color: p.color }}>
                  {p.name}
                </div>
                <div className="flex gap-0.5">
                  {Array.from({ length: Math.max(totalTurns, count) }).map((_, i) => (
                    <div
                      key={i}
                      className="h-1.5 w-3 rounded-full"
                      style={{
                        backgroundColor: i < count ? p.color : '#e5e7eb',
                      }}
                    />
                  ))}
                </div>
              </div>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </div>
          );
        })}

        {/* 사회자 */}
        <div className="flex items-center gap-2 p-2 rounded-lg">
          <span className="text-base">👤</span>
          <div className="text-xs font-medium text-amber-600">나 (사회자)</div>
        </div>
      </div>

      <Separator />

      {/* 라운드 네비게이션 */}
      <div className="space-y-1">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">라운드</h3>
        {rounds.map((r) => {
          const status = r < currentRound ? 'done' : r === currentRound ? 'active' : 'pending';
          const icon = status === 'done' ? '✅' : status === 'active' ? '🔄' : '⏳';
          return (
            <button
              key={r}
              type="button"
              onClick={() => onRoundClick(r)}
              className={`flex items-center gap-2 w-full text-left px-2 py-1 rounded text-xs transition-colors ${
                status === 'active'
                  ? 'bg-primary/10 font-semibold text-primary'
                  : 'hover:bg-muted'
              }`}
            >
              <span>{icon}</span>
              <span>R{r}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
