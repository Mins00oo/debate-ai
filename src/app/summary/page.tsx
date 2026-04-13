'use client';

import { useEffect, useMemo, useState } from 'react';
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

interface AISummary {
  summary: string;
  positions: { name: string; stance: string }[];
  agreements: string[];
  disagreements: string[];
  insights: string[];
  verdict: string;
}

export default function SummaryPage() {
  const router = useRouter();
  const { config, messages, reset } = useDebateStore();
  const [aiSummary, setAiSummary] = useState<AISummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    if (!config) {
      router.push('/');
    }
  }, [config, router]);

  // Opus 요약 수동 트리거
  const requestSummary = async () => {
    if (!config || !messages.length) return;
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await fetch('/api/debate/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, messages }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: '요약 생성 실패' }));
        throw new Error(err.error);
      }
      const data: AISummary = await res.json();
      setAiSummary(data);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : '요약 생성 실패');
    } finally {
      setSummaryLoading(false);
    }
  };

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
    md += `- 날짜: ${new Date().toLocaleDateString('ko-KR')}\n\n`;

    if (aiSummary) {
      md += `## Opus 분석 요약\n\n${aiSummary.summary}\n\n`;
      md += `### 각 참가자 입장\n`;
      for (const p of aiSummary.positions) {
        md += `- **${p.name}**: ${p.stance}\n`;
      }
      md += `\n### 합의점\n${aiSummary.agreements.map((a) => `- ${a}`).join('\n')}\n`;
      md += `\n### 주요 쟁점\n${aiSummary.disagreements.map((d) => `- ${d}`).join('\n')}\n`;
      md += `\n### 핵심 인사이트\n${aiSummary.insights.map((i) => `- ${i}`).join('\n')}\n`;
      md += `\n### 분석가 판정\n${aiSummary.verdict}\n`;
    }

    md += `\n---\n\n## 토론 전문\n\n`;
    let currentRound = 0;
    for (const msg of messages) {
      if (msg.round !== currentRound) {
        currentRound = msg.round;
        md += `### Round ${currentRound}\n\n`;
      }
      if (msg.role === 'moderator') {
        md += `**👤 사회자**: ${msg.content}\n\n`;
      } else {
        const p = config.panelists.find((x) => x.id === msg.panelistId);
        md += `**${p?.avatar ?? '🤖'} ${p?.name ?? 'Unknown'}**: ${msg.content}\n\n`;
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
    const data = { config, messages, aiSummary, exportedAt: new Date().toISOString() };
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
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">토론 데이터를 불러오는 중...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-50">
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
        {/* 헤더 */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">📋 토론 요약</h1>
          <p className="text-base text-muted-foreground">{config.topic}</p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <Badge variant="outline">{modeLabels[config.mode]}</Badge>
            <Badge variant="secondary">{stats?.totalRounds}라운드</Badge>
            <Badge variant="secondary">{new Date().toLocaleDateString('ko-KR')}</Badge>
            {aiSummary && (
              <Badge className="bg-violet-100 text-violet-700 border-violet-300">
                🟣 Opus 4.6 분석 완료
              </Badge>
            )}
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

        {/* Opus 요약 - 요청 전 */}
        {!aiSummary && !summaryLoading && !summaryError && (
          <Card className="border-2 border-dashed border-violet-300 bg-gradient-to-br from-violet-50 to-purple-50">
            <CardContent className="py-8">
              <div className="flex flex-col items-center gap-4 text-center">
                <span className="text-5xl">🧠</span>
                <div>
                  <h3 className="font-bold text-lg text-violet-800">AI 분석가에게 요약을 맡겨볼까요?</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Claude Opus 4.6이 토론 전체를 읽고<br />
                    합의점, 쟁점, 핵심 인사이트를 정리해드립니다
                  </p>
                </div>
                <Button
                  onClick={requestSummary}
                  className="bg-violet-600 hover:bg-violet-700 text-white px-6 py-5 rounded-xl text-base shadow-md hover:shadow-lg transition-all hover:scale-[1.02]"
                >
                  🟣 Opus에게 분석 요청하기
                </Button>
                <p className="text-xs text-muted-foreground">약 $0.02~0.05 비용이 발생합니다</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Opus 요약 - 로딩 */}
        {summaryLoading && (
          <Card className="border-2 border-violet-300 bg-violet-50/50">
            <CardContent className="py-8">
              <div className="flex flex-col items-center gap-3">
                <span className="text-4xl animate-pulse">🧠</span>
                <div className="text-center">
                  <p className="font-semibold text-violet-700">Opus가 토론을 분석하고 있어요...</p>
                  <p className="text-xs text-muted-foreground mt-1">전체 발언을 꼼꼼히 읽는 중</p>
                </div>
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-2 h-2 bg-violet-400 rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Opus 요약 - 에러 */}
        {summaryError && (
          <Card className="border-2 border-red-300 bg-red-50">
            <CardContent className="py-6 text-center">
              <span className="text-3xl">😵</span>
              <p className="text-sm text-red-700 mt-2">요약 생성에 실패했어요: {summaryError}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => { setSummaryError(null); requestSummary(); }}
              >
                🔄 다시 시도
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Opus 요약 - 결과 */}
        {aiSummary && (
          <>
            {/* 전체 요약 */}
            <Card className="border-2 border-violet-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  🟣 Opus 분석 요약
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{aiSummary.summary}</p>
              </CardContent>
            </Card>

            {/* 각 참가자 입장 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  🎯 각 참가자 최종 입장
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {aiSummary.positions.map((pos) => {
                  const panelist = config.panelists.find((p) => p.name === pos.name);
                  return (
                    <div
                      key={pos.name}
                      className="p-3 rounded-lg border-2"
                      style={{
                        borderColor: panelist?.color ?? '#E5E7EB',
                        backgroundColor: `${panelist?.color ?? '#E5E7EB'}08`,
                      }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span>{panelist?.avatar ?? '🤖'}</span>
                        <span className="font-semibold text-sm" style={{ color: panelist?.color }}>
                          {pos.name}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed">{pos.stance}</p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* 합의점 + 쟁점 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">✅ 합의점</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5">
                    {aiSummary.agreements.map((a, i) => (
                      <li key={i} className="text-sm flex gap-2">
                        <span className="text-emerald-500 shrink-0">•</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">⚡ 주요 쟁점</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5">
                    {aiSummary.disagreements.map((d, i) => (
                      <li key={i} className="text-sm flex gap-2">
                        <span className="text-red-500 shrink-0">•</span>
                        {d}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* 인사이트 */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">💡 핵심 인사이트</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5">
                  {aiSummary.insights.map((ins, i) => (
                    <li key={i} className="text-sm flex gap-2">
                      <span className="text-amber-500 shrink-0">•</span>
                      {ins}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* 분석가 판정 */}
            <Card className="border-2 border-violet-200 bg-violet-50/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">🏆 분석가 판정</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed font-medium">{aiSummary.verdict}</p>
              </CardContent>
            </Card>
          </>
        )}

        <Separator />

        {/* 액션 버튼 */}
        <div className="flex flex-wrap items-center justify-center gap-3 pb-8">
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
