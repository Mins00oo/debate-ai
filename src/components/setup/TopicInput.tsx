'use client';

import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface TopicInputProps {
  value: string;
  onChange: (value: string) => void;
}

const placeholders = [
  '현재 시대는 주니어 개발자에게 good인가 bad인가?',
  'AI가 인간의 창의성을 대체할 수 있는가?',
  '원격 근무 vs 사무실 근무, 어느 쪽이 생산성이 높은가?',
  '오픈소스가 소프트웨어 산업에 긍정적인가?',
];

export function TopicInput({ value, onChange }: TopicInputProps) {
  const randomPlaceholder = placeholders[Math.floor(Date.now() / 60000) % placeholders.length];

  return (
    <div className="space-y-3">
      <Label className="text-base font-semibold flex items-center gap-2">
        <span className="text-xl">💬</span>
        토론 주제
      </Label>
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={randomPlaceholder}
        className="min-h-[100px] text-base resize-none"
      />
      <p className="text-xs text-muted-foreground">
        AI들이 토론할 주제를 자유롭게 입력하세요. 찬반이 명확한 주제일수록 논쟁 모드에서 재밌어요!
      </p>
    </div>
  );
}
