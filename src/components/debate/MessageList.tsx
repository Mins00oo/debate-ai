'use client';

import { useRef, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  const endRef = useRef<HTMLDivElement>(null);

  // 새 메시지 시 자동 스크롤
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, messages[messages.length - 1]?.content]);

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
    <ScrollArea className="flex-1">
      <div className="space-y-3 p-4">
        {messages.length === 0 && (
          <div className="text-center py-20 space-y-3">
            <span className="text-5xl">🎙️</span>
            <p className="text-muted-foreground">토론이 시작되면 여기에 발언이 표시됩니다</p>
          </div>
        )}

        {Array.from(rounds.entries()).map(([round, roundMessages]) => (
          <div key={round}>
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
    </ScrollArea>
  );
}
