'use client';

interface RoundDividerProps {
  round: number;
  isCurrent?: boolean;
}

export function RoundDivider({ round, isCurrent }: RoundDividerProps) {
  return (
    <div className="flex items-center gap-3 py-4">
      <div className="flex-1 h-px bg-border" />
      <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
        isCurrent
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground'
      }`}>
        Round {round}
      </span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}
