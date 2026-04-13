'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface ModeratorInputProps {
  disabled: boolean;
  isModeratorTurn: boolean;
  onSubmit: (message: string) => void;
  onPass: () => void;
  onPause: () => void;
  onEnd: () => void;
  isPaused: boolean;
}

export function ModeratorInput({
  disabled,
  isModeratorTurn,
  onSubmit,
  onPass,
  onPause,
  onEnd,
  isPaused,
}: ModeratorInputProps) {
  const [input, setInput] = useState('');

  const handleSubmit = () => {
    if (!input.trim()) return;
    onSubmit(input.trim());
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t p-4 space-y-3">
      {/* 입력 영역 */}
      <div className="flex gap-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isModeratorTurn
              ? '사회자 발언을 입력하세요... (Shift+Enter로 줄바꿈)'
              : 'AI 발언이 끝나면 입력할 수 있습니다'
          }
          disabled={disabled || !isModeratorTurn}
          className="min-h-[44px] max-h-[120px] resize-none text-sm"
          rows={1}
        />
        <Button
          onClick={handleSubmit}
          disabled={disabled || !isModeratorTurn || !input.trim()}
          className="shrink-0"
        >
          발언
        </Button>
      </div>

      {/* 컨트롤 버튼 */}
      <div className="flex items-center gap-2">
        {isModeratorTurn && (
          <Button variant="ghost" size="sm" onClick={onPass}>
            ⏭️ 패스
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onPause}>
          {isPaused ? '▶️ 재개' : '⏸️ 일시정지'}
        </Button>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={onEnd} className="text-destructive hover:text-destructive">
          ⏹️ 토론 종료
        </Button>
      </div>
    </div>
  );
}
