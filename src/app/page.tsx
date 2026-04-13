'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { TopicInput } from '@/components/setup/TopicInput';
import { ModeSelector } from '@/components/setup/ModeSelector';
import { ModelSelector, createPanelist } from '@/components/setup/ModelSelector';
import { TurnSettings } from '@/components/setup/TurnSettings';
import { TURN_LENGTH_PRESETS } from '@/lib/models';
import { useDebateStore } from '@/store/debate-store';
import type { DebateMode, Panelist, TurnLengthPreset } from '@/types/debate';

export default function SetupPage() {
  const router = useRouter();
  const setConfig = useDebateStore((s) => s.setConfig);

  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState<DebateMode>('debate');
  const [panelists, setPanelists] = useState<Panelist[]>([
    createPanelist('claude-sonnet-4-6-20250514', 0),
    createPanelist('gpt-5.2', 1),
  ]);
  const [rounds, setRounds] = useState(5);
  const [turnLength, setTurnLength] = useState<TurnLengthPreset>('medium');

  const canStart = topic.trim().length > 0 && panelists.length >= 2;

  const handleStart = () => {
    const config = {
      topic: topic.trim(),
      mode,
      panelists,
      rounds,
      maxTokensPerTurn: TURN_LENGTH_PRESETS[turnLength].maxTokens,
      turnOrder: panelists.map((p) => p.id),
    };
    setConfig(config);
    router.push('/debate');
  };

  // 모드별 배경 그라데이션
  const modeBg: Record<DebateMode, string> = {
    debate: 'from-red-50 to-orange-50',
    collaborative: 'from-emerald-50 to-teal-50',
    'cross-validation': 'from-blue-50 to-indigo-50',
    free: 'from-amber-50 to-yellow-50',
  };

  return (
    <main className={`min-h-screen bg-gradient-to-br ${modeBg[mode]} transition-colors duration-500`}>
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-5">
        {/* 헤더 */}
        <div className="text-center space-y-2 py-4">
          <h1 className="text-5xl font-bold tracking-tight">
            🏟️ Debate Arena
          </h1>
          <p className="text-lg text-muted-foreground">
            AI들의 토론에 사회자로 참여하세요
          </p>
        </div>

        {/* 주제 입력 */}
        <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border">
          <TopicInput value={topic} onChange={setTopic} />
        </div>

        {/* 모드 선택 */}
        <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border">
          <ModeSelector value={mode} onChange={setMode} />
        </div>

        {/* 모델 선택 */}
        <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border">
          <ModelSelector panelists={panelists} onChange={setPanelists} />
        </div>

        {/* 턴 설정 */}
        <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border">
          <TurnSettings
            rounds={rounds}
            turnLength={turnLength}
            onRoundsChange={setRounds}
            onTurnLengthChange={setTurnLength}
          />
        </div>

        <Separator />

        {/* 시작 버튼 */}
        <div className="text-center pb-8">
          <Button
            size="lg"
            onClick={handleStart}
            disabled={!canStart}
            className="text-lg px-12 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02] disabled:opacity-50"
          >
            🎙️ 토론 시작
          </Button>
          {!canStart && (
            <p className="text-sm text-muted-foreground mt-3">
              주제를 입력하고 최소 2명의 패널리스트를 선택하세요
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
