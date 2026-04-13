'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useDebateStore } from '@/store/debate-store';
import type { DebateMode } from '@/types/debate';

const modeLabels: Record<DebateMode, string> = {
  debate: '⚔️ 논쟁',
  collaborative: '🤝 상호보완',
  'cross-validation': '🔍 교차검증',
  free: '💭 자유토론',
};

export default function SummaryPage() {
  const router = useRouter();
  const { config, messages, reset } = useDebateStore();

  useEffect(() => {
    if (!config) {
      router.push('/');
    }
  }, [config, router]);

  // 패널리스트별 마지막 발언 추출
  const lastPositions = useMemo(() => {
    if (!config) return [];
    return config.panelists.map((p) => {
      const lastMsg = [...messages]
        .reverse()
        .find((m) => m.panelistId === p.id);
      return {
        panelist: p,
        content: lastMsg?.content ?? '(발언 없음)',
        round: lastMsg?.round ?? 0,
      };
    });
  }, [config, messages]);

  // 통계
  const stats = useMemo(() => {
    if (!config) return null;
    const totalMessages = messages.length;
    const totalTokens = messages.reduce((sum, m) => sum + (m.tokenCount ?? 0), 0);
    const totalRounds = messages.length > 0 ? Math.max(...messages.map((m) => m.round)) : 0;
    const moderatorMessages = messages.filter((m) => m.role === 'moderator').length;
    return { totalMessages, totalTokens, totalRounds, moderatorMessages };
  }, [config, messages]);

  // Markdown 내보내기
  const exportMarkdown = () => {
    if (!config) return;
    let md = `# 토론 요약: ${config.topic}\n\n`;
    md += `- 모드: ${modeLabels[config.mode]}\n`;
    md += `- 참가자: ${config.panelists.map((p) => p.name).join(', ')}\n`;
    md += `- 날짜: ${new Date().toLocaleDateString('ko-KR')}\n\n---\n\n`;

    let currentRound = 0;
    for (const msg of messages) {
      if (msg.round !== currentRound) {
        currentRound = msg.round;
        md += `## Round ${currentRound}\n\n`;
      }
      if (msg.role === 'moderator') {
        md += `### 👤 사회자\n${msg.content}\n\n`;
      } else {
        const p = config.panelists.find((x) => x.id === msg.panelistId);
        md += `### ${p?.avatar ?? '🤖'} ${p?.name ?? 'Unknown'}\n${msg.content}\n\n`;
      }
    }

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `debate-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // JSON 내보내기
  const exportJSON = () => {
    if (!config) return;
    const data = { config, messages, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `debate-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleNewDebate = () => {
    reset();
    router.push('/');
  };

  if (!config) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground">토론 데이터를 불러오는 중...</p>
      </main>
    );
  }

  return (
    <main className="flex-1 bg-gradient-to-br from-slate-50 to-gray-50">
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
        {/* 헤더 */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">📋 토론 요약</h1>
          <p className="text-base text-muted-foreground">
            {config.topic}
          </p>
          <div className="flex items-center justify-center gap-2">
            <Badge variant="outline">{modeLabels[config.mode]}</Badge>
            <Badge variant="secondary">{stats?.totalRounds}라운드</Badge>
            <Badge variant="secondary">{new Date().toLocaleDateString('ko-KR')}</Badge>
          </div>
        </div>

        {/* 통계 카드 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '총 발언', value: stats?.totalMessages ?? 0, icon: '💬' },
            { label: '총 라운드', value: stats?.totalRounds ?? 0, icon: '🔄' },
            { label: '사회자 발언', value: stats?.moderatorMessages ?? 0, icon: '👤' },
            { label: '총 토큰', value: stats?.totalTokens ?? 0, icon: '📊' },
          ].map(({ label, value, icon }) => (
            <Card key={label} className="text-center">
              <CardContent className="pt-4 pb-3">
                <div className="text-2xl">{icon}</div>
                <div className="text-xl font-bold">{value.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 각 참가자 최종 입장 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              🎯 각 참가자 최종 발언
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {lastPositions.map(({ panelist, content, round }) => (
              <div
                key={panelist.id}
                className="p-4 rounded-lg border-2"
                style={{ borderColor: panelist.color, backgroundColor: `${panelist.color}08` }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span>{panelist.avatar}</span>
                  <span className="font-semibold text-sm" style={{ color: panelist.color }}>
                    {panelist.name}
                  </span>
                  <Badge variant="outline" className="text-xs">Round {round}</Badge>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {content.length > 500 ? content.slice(0, 500) + '...' : content}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Separator />

        {/* 액션 버튼 */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" onClick={exportMarkdown}>
            📥 Markdown 내보내기
          </Button>
          <Button variant="outline" onClick={exportJSON}>
            📥 JSON 내보내기
          </Button>
          <Button variant="outline" onClick={() => router.push('/debate')}>
            🔙 토론 전문 보기
          </Button>
          <Button onClick={handleNewDebate}>
            🏟️ 새 토론 시작
          </Button>
        </div>
      </div>
    </main>
  );
}
