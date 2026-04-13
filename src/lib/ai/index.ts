import type { AIClient } from './types';
import type { AIProvider } from '@/types/debate';
import { AnthropicClient } from './anthropic';
import { OpenAIClient } from './openai';
import { GoogleClient } from './google';

// 싱글톤 클라이언트 인스턴스 (서버사이드에서만 사용)
let anthropicClient: AnthropicClient | null = null;
let openaiClient: OpenAIClient | null = null;
let googleClient: GoogleClient | null = null;

export function getAIClient(provider: AIProvider): AIClient {
  switch (provider) {
    case 'anthropic':
      if (!anthropicClient) anthropicClient = new AnthropicClient();
      return anthropicClient;
    case 'openai':
      if (!openaiClient) openaiClient = new OpenAIClient();
      return openaiClient;
    case 'google':
      if (!googleClient) googleClient = new GoogleClient();
      return googleClient;
    default:
      throw new Error(`지원하지 않는 AI 제공사: ${provider}`);
  }
}

export type { AIClient, StreamChatParams, ChatMessage } from './types';
