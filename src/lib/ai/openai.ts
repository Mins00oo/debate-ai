import OpenAI from 'openai';
import type { AIClient, StreamChatParams } from './types';

export class OpenAIClient implements AIClient {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async *streamChat(params: StreamChatParams): AsyncIterable<string> {
    const stream = await this.client.chat.completions.create({
      model: params.model,
      max_completion_tokens: params.maxTokens,
      stream: true,
      messages: [
        { role: 'system' as const, content: params.systemPrompt },
        ...params.messages.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
      ],
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  }
}
