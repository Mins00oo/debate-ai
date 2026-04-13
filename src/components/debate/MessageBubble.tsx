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
  // 줄 단위로 처리
  return content.split('\n').map((line, lineIdx) => {
    // 인용 블록
    if (line.startsWith('> ')) {
      return (
        <blockquote key={lineIdx} className="border-l-3 border-muted-foreground/30 pl-3 my-1.5 text-muted-foreground italic text-xs">
          {line.slice(2)}
        </blockquote>
      );
    }

    // 일반 텍스트 (bold 처리)
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={lineIdx}>
        {parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
          }
          return <span key={i}>{part}</span>;
        })}
        {lineIdx < content.split('\n').length - 1 && <br />}
      </span>
    );
  });
}

// 로딩 애니메이션 (3개 점 바운스)
function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-1.5 py-2">
      <span className="text-base">💭</span>
      <span className="text-sm text-muted-foreground">생각 중</span>
      <span className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
    </div>
  );
}

export function MessageBubble({ message, panelist, isStreaming }: MessageBubbleProps) {
  const isModerator = message.role === 'moderator';
  const hasError = message.content.includes('⚠️');
  const isEmpty = message.content.trim() === '';

  // 참가자별 스타일
  const avatar = isModerator ? '👤' : panelist?.avatar ?? '🤖';
  const name = isModerator ? '사회자 (나)' : panelist?.name ?? 'Unknown';

  // 에러 시 배경색 변경
  const bgColor = hasError
    ? 'bg-red-50'
    : isModerator
    ? 'bg-amber-50'
    : 'bg-white';

  const borderColorStyle = hasError
    ? '#EF4444'
    : isModerator
    ? '#F59E0B'
    : panelist?.color ?? '#E5E7EB';

  return (
    <div
      className={`rounded-xl border-2 ${bgColor} p-4 space-y-2 shadow-sm transition-all`}
      style={{ borderColor: borderColorStyle }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{hasError ? '⚠️' : avatar}</span>
          <span
            className="font-semibold text-sm"
            style={{ color: hasError ? '#EF4444' : (isModerator ? '#D97706' : panelist?.color) }}
          >
            {name}
          </span>
          {isStreaming && !isEmpty && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              발언 중...
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {message.tokenCount != null && message.tokenCount > 0 && (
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
      <div className="text-sm leading-relaxed">
        {isStreaming && isEmpty ? (
          <ThinkingIndicator />
        ) : (
          <>
            {formatContent(message.content)}
            {isStreaming && (
              <span className="inline-block w-0.5 h-4 bg-foreground animate-pulse ml-0.5" />
            )}
          </>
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
