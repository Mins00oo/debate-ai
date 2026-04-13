'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { MessageBubble } from './MessageBubble';
import { RoundDivider } from './RoundDivider';
import type { Message, Panelist } from '@/types/debate';

interface MessageListProps {
  messages: Message[];
  panelists: Panelist[];
  currentRound: number;
  streamingMessageId?: string;
}

export function MessageList({ messages, panelists, currentRound, streamingMessageId }: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  // 사용자가 스크롤했는지 감지
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    // 하단에서 100px 이내면 "맨 아래"로 간주
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    setUserScrolledUp(!isAtBottom);
  }, []);

  // 자동 스크롤: 사용자가 위로 스크롤하지 않았을 때만
  useEffect(() => {
    if (!userScrolledUp) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, messages[messages.length - 1]?.content, userScrolledUp]);

  // 라운드별 그루핑
  const rounds = new Map<number, Message[]>();
  for (const msg of messages) {
    if (!rounds.has(msg.round)) {
      rounds.set(msg.round, []);
    }
    rounds.get(msg.round)!.push(msg);
  }

  const panelistMap = new Map(panelists.map((p) => [p.id, p]));

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto overscroll-contain"
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      <div className="space-y-3 p-4">
        {messages.length === 0 && (
          <div className="text-center py-20 space-y-3">
            <span className="text-5xl">🎙️</span>
            <p className="text-muted-foreground">토론이 시작되면 여기에 발언이 표시됩니다</p>
          </div>
        )}

        {Array.from(rounds.entries()).map(([round, roundMessages]) => (
          <div key={round} data-round={round}>
            <RoundDivider round={round} isCurrent={round === currentRound} />
            <div className="space-y-3">
              {roundMessages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  panelist={msg.panelistId ? panelistMap.get(msg.panelistId) : undefined}
                  isStreaming={msg.id === streamingMessageId}
                />
              ))}
            </div>
          </div>
        ))}

        <div ref={endRef} />
      </div>

      {/* 스크롤 위로 올렸을 때 "맨 아래로" 버튼 */}
      {userScrolledUp && streamingMessageId && (
        <button
          type="button"
          onClick={() => {
            endRef.current?.scrollIntoView({ behavior: 'smooth' });
            setUserScrolledUp(false);
          }}
          className="fixed bottom-24 right-6 z-20 bg-primary text-primary-foreground px-3 py-2 rounded-full shadow-lg text-xs hover:scale-105 transition-transform"
        >
          ↓ 최신 발언으로
        </button>
      )}
    </div>
  );
}
