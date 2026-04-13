// === 토론 모드 ===
export type DebateMode = 'debate' | 'collaborative' | 'cross-validation' | 'free';

// === AI 제공사 ===
export type AIProvider = 'anthropic' | 'openai' | 'google';

// === 패널리스트 (토론 참가 AI) ===
export interface Panelist {
  id: string;
  name: string;
  provider: AIProvider;
  model: string;       // 모델 ID (예: "claude-sonnet-4-6-20250514")
  color: string;       // UI 메인 컬러 (예: "#8B5CF6")
  avatar: string;      // 이모지 아이콘 (예: "🟣")
}

// === 발언 길이 프리셋 ===
export type TurnLengthPreset = 'short' | 'medium' | 'long' | 'very-long';

// === 토론 설정 ===
export interface DebateConfig {
  topic: string;                   // 토론 주제
  mode: DebateMode;                // 토론 모드
  panelists: Panelist[];           // 참가 AI 목록 (최소 2명, 최대 3명)
  rounds: number;                  // 총 라운드 수 (0 = 무제한)
  maxTokensPerTurn: number;        // 발언당 최대 토큰
  turnOrder: string[];             // 발언 순서 (panelist ID 배열)
}

// === 토론 상태 ===
export type DebateStatus = 'idle' | 'running' | 'paused' | 'finished';

// === 인용 참조 ===
export interface Reference {
  messageId: string;               // 인용 대상 메시지 ID
  excerpt: string;                 // 인용 부분
}

// === 출처 ===
export interface Source {
  title: string;
  url?: string;
}

// === 메시지 (발언 1건) ===
export interface Message {
  id: string;
  round: number;
  role: 'panelist' | 'moderator';
  panelistId?: string;             // AI 발언 시 패널리스트 ID
  content: string;
  references?: Reference[];        // 인용한 이전 발언
  sources?: Source[];              // 출처
  timestamp: number;
  tokenCount?: number;
}

// === 토론 전체 상태 ===
export interface DebateState {
  config: DebateConfig | null;
  status: DebateStatus;
  currentRound: number;
  currentTurnIndex: number;        // turnOrder 내 인덱스
  messages: Message[];
  isStreaming: boolean;
}

// === SSE 이벤트 타입 ===
export type SSEEventType = 'turn_start' | 'token' | 'turn_end' | 'round_end' | 'error';

export interface TurnStartEvent {
  panelistId: string;
  round: number;
}

export interface TokenEvent {
  content: string;
}

export interface TurnEndEvent {
  panelistId: string;
  tokenCount: number;
  sources?: Source[];
}

export interface RoundEndEvent {
  round: number;
  nextAction: 'next_round' | 'moderator_turn' | 'debate_end';
}

// === API 요청/응답 ===
export interface StreamRequest {
  config: DebateConfig;
  messages: Message[];
  currentTurnPanelistId: string;
}

export interface SummaryRequest {
  config: DebateConfig;
  messages: Message[];
}

export interface SummaryResponse {
  summary: string;
  positions: { panelistId: string; finalPosition: string }[];
  agreements: string[];
  disagreements: string[];
}
