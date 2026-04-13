'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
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
  const isRunningRef = useRef(false);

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

  // SSE 이벤트 블록 파싱 (핵심 수정)
  function parseSSEEvents(raw: string): { type: string; data: string }[] {
    const events: { type: string; data: string }[] = [];
    // 이벤트 블록은 빈 줄(\n\n)로 구분
    const blocks = raw.split('\n\n');
    for (const block of blocks) {
      if (!block.trim()) continue;
      let eventType = '';
      let eventData = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('event: ')) {
          eventType = line.slice(7).trim();
        } else if (line.startsWith('data: ')) {
          eventData = line.slice(6);
        }
      }
      if (eventType && eventData) {
        events.push({ type: eventType, data: eventData });
      }
    }
    return events;
  }

  // AI 턴 실행
  const runAITurn = useCallback(async (panelistId: string) => {
    if (!config || isPaused || isRunningRef.current) return;
    isRunningRef.current = true;

    setStreaming(true);
    const msgId = `msg-${Date.now()}`;
    setStreamingMessageId(msgId);

    // 빈 메시지 추가 (스트리밍으로 채워짐)
    const newMessage: Message = {
      id: msgId,
      round: currentRound,
      role: 'panelist',
      panelistId,
      content: '',
      timestamp: Date.now(),
    };
    addMessage(newMessage);

    // API에 보낼 메시지 (현재 빈 메시지 제외)
    const messagesForAPI = messages.filter((m) => m.content.length > 0);

    try {
      const body: StreamRequest = {
        config,
        messages: messagesForAPI,
        currentTurnPanelistId: panelistId,
      };

      const response = await fetch('/api/debate/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '알 수 없는 오류');
        throw new Error(`API 오류 (${response.status}): ${errorText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('스트림을 읽을 수 없습니다');

      const decoder = new TextDecoder();
      let buffer = '';
      let receivedContent = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // 완전한 이벤트 블록만 처리 (마지막 불완전 블록은 buffer에 유지)
        const lastDoubleNewline = buffer.lastIndexOf('\n\n');
        if (lastDoubleNewline === -1) continue;

        const completePart = buffer.slice(0, lastDoubleNewline + 2);
        buffer = buffer.slice(lastDoubleNewline + 2);

        const events = parseSSEEvents(completePart);

        for (const event of events) {
          try {
            const data = JSON.parse(event.data);

            switch (event.type) {
              case 'token':
                updateLastMessage(data.content);
                receivedContent = true;
                break;

              case 'turn_end':
                setLastMessageTokenCount(data.tokenCount);
                break;

              case 'round_end':
                if (data.nextAction === 'moderator_turn') {
                  setIsModeratorTurn(true);
                } else if (data.nextAction === 'debate_end') {
                  setStatus('finished');
                  router.push('/summary');
                  return;
                }
                break;

              case 'error':
                updateLastMessage(`\n\n⚠️ 오류: ${data.message}`);
                break;
            }
          } catch (parseErr) {
            console.error('SSE 데이터 파싱 실패:', event.data, parseErr);
          }
        }
      }

      // 남은 buffer 처리
      if (buffer.trim()) {
        const events = parseSSEEvents(buffer);
        for (const event of events) {
          try {
            const data = JSON.parse(event.data);
            switch (event.type) {
              case 'token':
                updateLastMessage(data.content);
                receivedContent = true;
                break;
              case 'turn_end':
                setLastMessageTokenCount(data.tokenCount);
                break;
              case 'round_end':
                if (data.nextAction === 'moderator_turn') {
                  setIsModeratorTurn(true);
                } else if (data.nextAction === 'debate_end') {
                  setStatus('finished');
                  router.push('/summary');
                  return;
                }
                break;
              case 'error':
                updateLastMessage(`\n\n⚠️ 오류: ${data.message}`);
                break;
            }
          } catch {
            // 불완전한 마지막 청크 무시
          }
        }
      }

      if (!receivedContent) {
        updateLastMessage('⚠️ AI로부터 응답을 받지 못했습니다. API 키를 확인해주세요.');
      }
    } catch (error) {
      console.error('AI 턴 실패:', error);
      const errorMsg = error instanceof Error ? error.message : '알 수 없는 오류';
      updateLastMessage(`⚠️ 오류 발생: ${errorMsg}`);
    } finally {
      setStreaming(false);
      setStreamingMessageId(null);
      isRunningRef.current = false;

      // 턴 진행: round_end가 안 왔으면 다음 턴으로 (서버 에러 시 복구)
      if (!isModeratorTurn && status !== 'finished') {
        const nextTurnIndex = currentTurnIndex + 1;
        if (nextTurnIndex < (config?.turnOrder.length ?? 0)) {
          advanceTurn();
        } else {
          // 모든 AI 발언 완료 → 사회자 턴
          setIsModeratorTurn(true);
        }
      }
    }
  }, [config, currentRound, currentTurnIndex, messages, isPaused, isModeratorTurn, status, addMessage, updateLastMessage, setLastMessageTokenCount, setStreaming, advanceTurn, setStatus, router]);

  // 토론 시작 / 다음 턴 자동 실행
  useEffect(() => {
    if (!config || isStreaming || isModeratorTurn || isPaused || status === 'finished') return;
    if (isRunningRef.current) return;

    if (status === 'idle') {
      setStatus('running');
    }

    if (status === 'running' || status === 'idle') {
      const panelistId = config.turnOrder[currentTurnIndex];
      if (panelistId) {
        const timer = setTimeout(() => runAITurn(panelistId), 800);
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
    if (isPaused) {
      setIsPaused(false);
      setStatus('running');
    } else {
      setIsPaused(true);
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
      <main className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">설정 정보를 불러오는 중...</p>
      </main>
    );
  }

  return (
    <main className="flex flex-col h-screen">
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
