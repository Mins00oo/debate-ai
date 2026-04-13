import { GoogleGenAI } from '@google/genai';
import type { AIClient, StreamChatParams } from './types';

export class GoogleClient implements AIClient {
  private client: GoogleGenAI;

  constructor() {
    this.client = new GoogleGenAI({
      apiKey: process.env.GOOGLE_AI_API_KEY!,
    });
  }

  async *streamChat(params: StreamChatParams): AsyncIterable<string> {
    const contents = params.messages.map((m) => ({
      role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: m.content }],
    }));

    const response = await this.client.models.generateContentStream({
      model: params.model,
      config: {
        maxOutputTokens: params.maxTokens,
        systemInstruction: params.systemPrompt,
      },
      contents,
    });

    for await (const chunk of response) {
      const text = chunk.text;
      if (text) {
        yield text;
      }
    }
  }
}
