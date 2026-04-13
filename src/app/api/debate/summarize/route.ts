import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { SummaryRequest } from '@/types/debate';

// Vercel 함수 타임아웃 60초로 확장 (Opus 응답이 느릴 수 있음)
export const maxDuration = 60;

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body: SummaryRequest = await request.json();
    const { config, messages } = body;

    if (!config || !messages.length) {
      return NextResponse.json({ error: '토론 데이터가 없습니다.' }, { status: 400 });
    }

    // 토론 기록을 텍스트로 변환
    let transcript = '';
    let currentRound = 0;
    for (const msg of messages) {
      if (msg.round !== currentRound) {
        currentRound = msg.round;
        transcript += `\n=== Round ${currentRound} ===\n\n`;
      }
      if (msg.role === 'moderator') {
        transcript += `[사회자]: ${msg.content}\n\n`;
      } else {
        const panelist = config.panelists.find((p) => p.id === msg.panelistId);
        transcript += `[${panelist?.name ?? 'Unknown'}]: ${msg.content}\n\n`;
      }
    }

    const panelistNames = config.panelists.map((p) => p.name);
    const modeLabels: Record<string, string> = {
      debate: '논쟁',
      collaborative: '상호보완',
      'cross-validation': '교차검증',
      free: '자유토론',
    };

    const prompt = `다음은 "${config.topic}" 주제로 진행된 AI 토론의 전체 기록입니다.
토론 모드: ${modeLabels[config.mode] ?? config.mode}
참가자: ${panelistNames.join(', ')}
라운드 수: ${currentRound}

[토론 전체 기록]
${transcript}

위 토론을 제3자 분석가의 시선으로 깊이 있게 요약해주세요.
반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 포함하지 마세요.

{
  "summary": "전체 토론 흐름을 3~5문장으로 서술. 어떤 논점이 오갔고 어떻게 전개되었는지.",
  "positions": [
    ${panelistNames.map((n) => `{"name": "${n}", "stance": "이 참가자의 최종 입장을 2~3문장으로 정리"}`).join(',\n    ')}
  ],
  "agreements": ["합의점 1", "합의점 2"],
  "disagreements": ["쟁점 1", "쟁점 2"],
  "insights": ["토론에서 도출된 주목할 인사이트 1", "인사이트 2"],
  "verdict": "분석가로서 이 토론의 결론을 내린다면 어떤 입장이 더 설득력 있었는지, 왜 그런지를 3~4문장으로 서술"
}`;

    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('');

    // JSON 파싱
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: '요약 생성 실패', raw: text }, { status: 500 });
    }

    const summary = JSON.parse(jsonMatch[0]);

    return NextResponse.json(summary);
  } catch (error) {
    const msg = error instanceof Error ? error.message : '요약 생성 중 오류';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
