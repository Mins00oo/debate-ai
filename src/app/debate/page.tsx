'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useDebateStore } from '@/store/debate-store';
import { TurnIndicator } from '@/components/debate/TurnIndicator';
import { ParticipantSidebar } from '@/components/debate/ParticipantSidebar';
import { MessageList } from '@/components/debate/MessageList';
import { ModeratorInput } from '@/components/debate/ModeratorInput';
import type { Message, StreamRequest } from '@/types/debate';

export default function DebateRoomPage() {
  const router = useRouter();
  const store = useDebateStore();
  const {
    config,
    status,
    currentRound,
    currentTurnIndex,
    messages,
    isStreaming,
    setStatus,
    addMessage,
    updateLastMessage,
    setLastMessageTokenCount,
    advanceTurn,
    advanceRound,
    setStreaming,
  } = store;

  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [isModeratorTurn, setIsModeratorTurn] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // config 없으면 메인으로
  useEffect(() => {
    if (!config) {
      router.push('/');
    }
  }, [config, router]);

  // 현재 패널리스트
  const currentPanelist = useMemo(() => {
    if (!config) return null;
    const id = config.turnOrder[currentTurnIndex];
    return config.panelists.find((p) => p.id === id) ?? null;
  }, [config, currentTurnIndex]);

  // 발언 횟수 계산
  const turnCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const msg of messages) {
      if (msg.panelistId) {
        counts[msg.panelistId] = (counts[msg.panelistId] ?? 0) + 1;
      }
    }
    return counts;
  }, [messages]);

  // AI 턴 실행
  const runAITurn = useCallback(async (panelistId: string) => {
    if (!config || isPaused) return;

    setStreaming(true);
    const msgId = `msg-${Date.now()}`;
    setStreamingMessageId(msgId);

    // 빈 메시지 추가 (스트리밍으로 채움)
    const newMessage: Message = {
      id: msgId,
      round: currentRound,
      role: 'panelist',
      panelistId,
      content: '',
      timestamp: Date.now(),
    };
    addMessage(newMessage);

    try {
      const body: StreamRequest = {
        config,
        messages: messages, // 현재까지의 메시지
        currentTurnPanelistId: panelistId,
      };

      const response = await fetch('/api/debate/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) throw new Error('API 요청 실패');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('스트림을 읽을 수 없습니다');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        let eventType = '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7);
          } else if (line.startsWith('data: ') && eventType) {
            const data = JSON.parse(line.slice(6));
            if (eventType === 'token') {
              updateLastMessage(data.content);
            } else if (eventType === 'turn_end') {
              setLastMessageTokenCount(data.tokenCount);
            } else if (eventType === 'round_end') {
              if (data.nextAction === 'moderator_turn') {
                setIsModeratorTurn(true);
              } else if (data.nextAction === 'debate_end') {
                setStatus('finished');
                router.push('/summary');
                return;
              }
            }
            eventType = '';
          }
        }
      }
    } catch (error) {
      console.error('AI 턴 실패:', error);
      updateLastMessage('\n\n[오류: AI 응답을 받지 못했습니다]');
    } finally {
      setStreaming(false);
      setStreamingMessageId(null);
    }

    // 다음 턴으로
    const nextTurnIndex = currentTurnIndex + 1;
    if (nextTurnIndex < config.turnOrder.length) {
      advanceTurn();
    } else {
      setIsModeratorTurn(true);
    }
  }, [config, currentRound, currentTurnIndex, messages, isPaused, addMessage, updateLastMessage, setLastMessageTokenCount, setStreaming, advanceTurn, setStatus, router]);

  // 토론 시작 / 다음 턴 자동 실행
  useEffect(() => {
    if (!config || isStreaming || isModeratorTurn || isPaused || status === 'finished') return;

    if (status === 'idle') {
      setStatus('running');
    }

    if (status === 'running' || status === 'idle') {
      const panelistId = config.turnOrder[currentTurnIndex];
      if (panelistId) {
        const timer = setTimeout(() => runAITurn(panelistId), 500);
        return () => clearTimeout(timer);
      }
    }
  }, [config, status, currentTurnIndex, isStreaming, isModeratorTurn, isPaused, runAITurn, setStatus]);

  // 사회자 발언
  const handleModeratorSubmit = (content: string) => {
    addMessage({
      id: `mod-${Date.now()}`,
      round: currentRound,
      role: 'moderator',
      content,
      timestamp: Date.now(),
    });
    setIsModeratorTurn(false);
    advanceRound();
  };

  // 사회자 패스
  const handlePass = () => {
    setIsModeratorTurn(false);
    advanceRound();
  };

  // 일시정지/재개
  const handlePause = () => {
    setIsPaused(!isPaused);
    if (isPaused) {
      setStatus('running');
    } else {
      setStatus('paused');
    }
  };

  // 토론 종료
  const handleEnd = () => {
    setStatus('finished');
    router.push('/summary');
  };

  // 라운드 클릭 (스크롤)
  const handleRoundClick = (round: number) => {
    const el = document.querySelector(`[data-round="${round}"]`);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  if (!config) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground">설정 정보를 불러오는 중...</p>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col h-screen">
      {/* 상단 바 */}
      <TurnIndicator
        topic={config.topic}
        mode={config.mode}
        currentRound={currentRound}
        totalRounds={config.rounds}
        currentPanelist={currentPanelist}
        isStreaming={isStreaming}
        isModeratorTurn={isModeratorTurn}
      />

      {/* 메인 영역 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 사이드바 (데스크탑) */}
        <div className="hidden lg:block p-4">
          <ParticipantSidebar
            panelists={config.panelists}
            currentPanelistId={isStreaming ? currentPanelist?.id ?? null : null}
            currentRound={currentRound}
            totalRounds={config.rounds}
            turnCounts={turnCounts}
            onRoundClick={handleRoundClick}
          />
        </div>

        {/* 메시지 리스트 */}
        <div className="flex-1 flex flex-col min-w-0">
          <MessageList
            messages={messages}
            panelists={config.panelists}
            currentRound={currentRound}
            streamingMessageId={streamingMessageId ?? undefined}
          />
        </div>
      </div>

      {/* 하단 입력 */}
      <ModeratorInput
        disabled={isStreaming}
        isModeratorTurn={isModeratorTurn}
        onSubmit={handleModeratorSubmit}
        onPass={handlePass}
        onPause={handlePause}
        onEnd={handleEnd}
        isPaused={isPaused}
      />
    </main>
  );
}
