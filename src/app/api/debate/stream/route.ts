import { NextRequest } from 'next/server';
import type { StreamRequest } from '@/types/debate';
import { orchestrateDebateTurn } from '@/lib/orchestrator';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body: StreamRequest = await request.json();

    // 기본 검증
    if (!body.config || !body.currentTurnPanelistId) {
      return new Response(
        JSON.stringify({ error: '잘못된 요청입니다.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of orchestrateDebateTurn(body)) {
            const sseData = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;
            controller.enqueue(encoder.encode(sseData));
          }
        } catch (error) {
          const errorData = `event: error\ndata: ${JSON.stringify({
            message: error instanceof Error ? error.message : '서버 오류가 발생했습니다.',
          })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : '서버 오류' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
}
