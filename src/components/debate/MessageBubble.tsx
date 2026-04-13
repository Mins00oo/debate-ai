'use client';

import type { Message, Panelist } from '@/types/debate';
import { Badge } from '@/components/ui/badge';

interface MessageBubbleProps {
  message: Message;
  panelist?: Panelist;
  isStreaming?: boolean;
}

// 마크다운의 **bold**를 간단히 처리
function formatContent(content: string) {
  const parts = content.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    // 인용 블록 처리
    if (part.startsWith('> ')) {
      return (
        <blockquote key={i} className="border-l-2 border-muted-foreground/30 pl-3 my-1 text-muted-foreground italic">
          {part.slice(2)}
        </blockquote>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function MessageBubble({ message, panelist, isStreaming }: MessageBubbleProps) {
  const isModerator = message.role === 'moderator';

  // 참가자별 스타일
  const borderColor = isModerator ? 'border-amber-300' : `border-[${panelist?.color}]`;
  const bgColor = isModerator ? 'bg-amber-50' : 'bg-white';
  const avatar = isModerator ? '👤' : panelist?.avatar ?? '🤖';
  const name = isModerator ? '사회자 (나)' : panelist?.name ?? 'Unknown';

  return (
    <div className={`rounded-xl border-2 ${borderColor} ${bgColor} p-4 space-y-2 shadow-sm`}
      style={!isModerator && panelist ? { borderColor: panelist.color } : undefined}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{avatar}</span>
          <span className="font-semibold text-sm" style={!isModerator && panelist ? { color: panelist.color } : undefined}>
            {name}
          </span>
          {isStreaming && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              발언 중...
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {message.tokenCount && (
            <Badge variant="secondary" className="text-xs">
              {message.tokenCount} tokens
            </Badge>
          )}
          <Badge variant="outline" className="text-xs">
            R{message.round}
          </Badge>
        </div>
      </div>

      {/* 본문 */}
      <div className="text-sm leading-relaxed whitespace-pre-wrap">
        {formatContent(message.content)}
        {isStreaming && (
          <span className="inline-block w-0.5 h-4 bg-foreground animate-pulse ml-0.5" />
        )}
      </div>

      {/* 출처 */}
      {message.sources && message.sources.length > 0 && (
        <div className="text-xs text-muted-foreground pt-1 border-t">
          📎 {message.sources.map((s) => s.title).join(', ')}
        </div>
      )}
    </div>
  );
}
