// AI 클라이언트 공통 인터페이스

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface StreamChatParams {
  model: string;           // 모델 ID (예: "claude-sonnet-4-6-20250514")
  systemPrompt: string;    // 시스템 프롬프트 (Layer 1~3 합성)
  messages: ChatMessage[]; // 대화 기록 (이전 발언 + 턴 지시)
  maxTokens: number;       // 최대 출력 토큰
}

// 모든 AI 프로바이더가 구현해야 하는 인터페이스
export interface AIClient {
  streamChat(params: StreamChatParams): AsyncIterable<string>;
}
