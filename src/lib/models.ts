import type { AIProvider, TurnLengthPreset } from '@/types/debate';

// 지원 모델 정의
export interface ModelDefinition {
  id: string;
  name: string;
  provider: AIProvider;
  description: string;
  defaultColor: string;
  defaultAvatar: string;
}

export const SUPPORTED_MODELS: ModelDefinition[] = [
  {
    id: 'claude-sonnet-4-6',
    name: 'Claude Sonnet 4.6',
    provider: 'anthropic',
    description: '빠르고 균형잡힌 성능',
    defaultColor: '#8B5CF6',
    defaultAvatar: '🟣',
  },
  {
    id: 'claude-opus-4-6',
    name: 'Claude Opus 4.6',
    provider: 'anthropic',
    description: '가장 깊은 추론',
    defaultColor: '#7C3AED',
    defaultAvatar: '🟣',
  },
  {
    id: 'gpt-5.4',
    name: 'GPT-5.4',
    provider: 'openai',
    description: '최신 GPT 모델',
    defaultColor: '#10B981',
    defaultAvatar: '🟢',
  },
  {
    id: 'gpt-5.2',
    name: 'GPT-5.2',
    provider: 'openai',
    description: 'GPT 5세대',
    defaultColor: '#059669',
    defaultAvatar: '🟢',
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'google',
    description: '고급 추론 능력',
    defaultColor: '#3B82F6',
    defaultAvatar: '🔵',
  },
  {
    id: 'gemini-3-pro',
    name: 'Gemini 3 Pro',
    provider: 'google',
    description: '최신 Gemini 모델',
    defaultColor: '#2563EB',
    defaultAvatar: '🔵',
  },
];

// 발언 길이 프리셋
export const TURN_LENGTH_PRESETS: Record<TurnLengthPreset, { label: string; maxTokens: number }> = {
  short: { label: '짧게 (~200자)', maxTokens: 300 },
  medium: { label: '보통 (~400자)', maxTokens: 600 },
  long: { label: '길게 (~700자)', maxTokens: 1000 },
  'very-long': { label: '매우 길게 (~1000자)', maxTokens: 1500 },
};

// 헬퍼 함수
export function getModelById(modelId: string): ModelDefinition | undefined {
  return SUPPORTED_MODELS.find((m) => m.id === modelId);
}

export function getModelsByProvider(provider: AIProvider): ModelDefinition[] {
  return SUPPORTED_MODELS.filter((m) => m.provider === provider);
}

// 제공사별 그룹핑 (UI 셀렉트 드롭다운용)
export function getModelsGroupedByProvider(): Record<string, ModelDefinition[]> {
  return {
    Anthropic: getModelsByProvider('anthropic'),
    OpenAI: getModelsByProvider('openai'),
    Google: getModelsByProvider('google'),
  };
}
