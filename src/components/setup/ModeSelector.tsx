'use client';

import type { DebateMode } from '@/types/debate';

interface ModeSelectorProps {
  value: DebateMode;
  onChange: (mode: DebateMode) => void;
}

const modes: { id: DebateMode; icon: string; label: string; description: string; color: string; bgColor: string }[] = [
  {
    id: 'debate',
    icon: '⚔️',
    label: '논쟁',
    description: '치열한 공방! 상대 주장을 비판하고 자신의 입장을 강하게 방어합니다.',
    color: 'border-red-400 ring-red-400',
    bgColor: 'bg-red-50',
  },
  {
    id: 'collaborative',
    icon: '🤝',
    label: '상호보완',
    description: '서로의 의견을 다듬고 보충하며 더 나은 결론을 만들어갑니다.',
    color: 'border-emerald-400 ring-emerald-400',
    bgColor: 'bg-emerald-50',
  },
  {
    id: 'cross-validation',
    icon: '🔍',
    label: '교차검증',
    description: '사실관계와 논리적 타당성을 꼼꼼히 검증합니다. 팩트체크!',
    color: 'border-blue-400 ring-blue-400',
    bgColor: 'bg-blue-50',
  },
  {
    id: 'free',
    icon: '💭',
    label: '자유토론',
    description: '형식 없이 자유롭게! 동의도 반박도 브레인스토밍도 OK.',
    color: 'border-amber-400 ring-amber-400',
    bgColor: 'bg-amber-50',
  },
];

export function ModeSelector({ value, onChange }: ModeSelectorProps) {
  return (
    <div className="space-y-3">
      <label className="text-base font-semibold flex items-center gap-2">
        <span className="text-xl">🎯</span>
        토론 모드
      </label>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {modes.map((mode) => {
          const isSelected = value === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChange(mode.id)}
              className={`
                relative flex flex-col items-center gap-2 rounded-xl border-2 p-4
                transition-all duration-200 cursor-pointer
                ${isSelected
                  ? `${mode.color} ${mode.bgColor} ring-2 shadow-md scale-[1.02]`
                  : 'border-border hover:border-muted-foreground/30 hover:shadow-sm'
                }
              `}
            >
              <span className="text-3xl">{mode.icon}</span>
              <span className="font-semibold text-sm">{mode.label}</span>
              {isSelected && (
                <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground p-3 rounded-lg bg-muted/50">
        {modes.find((m) => m.id === value)?.description}
      </p>
    </div>
  );
}
