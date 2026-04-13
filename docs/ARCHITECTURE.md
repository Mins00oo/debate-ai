# Debate Arena - 기술 설계서 (Architecture)

> **버전**: v1.0  
> **작성일**: 2026-04-13  
> **상태**: 초안

---

## 1. 기술 스택

| 분야 | 기술 | 버전 | 선정 이유 |
|------|------|------|-----------|
| **Framework** | Next.js (App Router) | 15.x | SSR + API Routes 통합, 빠른 개발 |
| **Language** | TypeScript | 5.x | 타입 안정성, AI 응답 구조 정의 |
| **UI Library** | Tailwind CSS | 4.x | 유틸리티 기반, 빠른 스타일링 |
| **UI Components** | shadcn/ui | latest | 커스터마이징 가능한 컴포넌트 |
| **State** | Zustand | 5.x | 경량 상태관리, 토론 상태 추적 |
| **AI - Anthropic** | @anthropic-ai/sdk | latest | Claude API 공식 SDK |
| **AI - OpenAI** | openai | latest | GPT API 공식 SDK |
| **AI - Google** | @google/genai | latest | Gemini API 공식 SDK |
| **Streaming** | Server-Sent Events | - | 실시간 토큰 스트리밍 |
| **Storage** | LocalStorage + JSON export | - | 개인용이므로 DB 불필요 |

---

## 2. 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────┐
│                      Client (Browser)                    │
│                                                          │
│  ┌──────────┐   ┌──────────────┐   ┌────────────────┐  │
│  │ SetupPage │──▶│ DebateRoom   │──▶│ SummaryPage    │  │
│  │           │   │              │   │                │  │
│  │ - 주제    │   │ - MessageList│   │ - 최종입장     │  │
│  │ - 모드    │   │ - TurnStatus │   │ - 합의점/차이  │  │
│  │ - 모델    │   │ - ModeratorUI│   │ - Export       │  │
│  │ - 턴설정  │   │ - RoundInfo  │   │                │  │
│  └──────────┘   └──────┬───────┘   └────────────────┘  │
│                         │ SSE Stream                     │
│                         │                                │
├─────────────────────────┼────────────────────────────────┤
│                  Next.js API Routes                      │
│                         │                                │
│  ┌──────────────────────▼─────────────────────────────┐ │
│  │              /api/debate/stream                      │ │
│  │                                                      │ │
│  │  ┌──────────────────────────────────────────────┐   │ │
│  │  │           DebateOrchestrator                  │   │ │
│  │  │                                               │   │ │
│  │  │  - 턴 순서 관리                               │   │ │
│  │  │  - 컨텍스트 빌더 (이전 발언 주입)             │   │ │
│  │  │  - 모드별 시스템 프롬프트 주입                 │   │ │
│  │  │  - 토큰 제한 관리                             │   │ │
│  │  │  - 스트리밍 응답 릴레이                       │   │ │
│  │  └────┬──────────────┬──────────────┬────────────┘   │ │
│  │       │              │              │                 │ │
│  │  ┌────▼────┐   ┌────▼────┐   ┌────▼────┐           │ │
│  │  │Anthropic│   │ OpenAI  │   │ Google  │           │ │
│  │  │ Client  │   │ Client  │   │GenAI Cl.│           │ │
│  │  └─────────┘   └─────────┘   └─────────┘           │ │
│  └──────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

---

## 3. 디렉토리 구조

```
debate-arena/
├── docs/                          # 설계 문서
│
├── src/
│   ├── app/                       # Next.js App Router
│   │   ├── layout.tsx             # 루트 레이아웃
│   │   ├── page.tsx               # 메인 (설정 화면)
│   │   ├── debate/
│   │   │   └── page.tsx           # 토론 화면
│   │   ├── summary/
│   │   │   └── page.tsx           # 토론 요약 화면
│   │   └── api/
│   │       └── debate/
│   │           └── stream/
│   │               └── route.ts   # SSE 스트리밍 엔드포인트
│   │
│   ├── components/                # UI 컴포넌트
│   │   ├── setup/                 # 설정 화면 컴포넌트
│   │   │   ├── TopicInput.tsx
│   │   │   ├── ModeSelector.tsx
│   │   │   ├── ModelSelector.tsx
│   │   │   └── TurnSettings.tsx
│   │   │
│   │   ├── debate/                # 토론 화면 컴포넌트
│   │   │   ├── MessageBubble.tsx
│   │   │   ├── MessageList.tsx
│   │   │   ├── RoundDivider.tsx
│   │   │   ├── TurnIndicator.tsx
│   │   │   ├── ModeratorInput.tsx
│   │   │   ├── ParticipantSidebar.tsx
│   │   │   └── StreamingText.tsx
│   │   │
│   │   ├── summary/               # 요약 화면 컴포넌트
│   │   │   ├── FinalPositions.tsx
│   │   │   └── DebateSummary.tsx
│   │   │
│   │   └── ui/                    # shadcn/ui 공통 컴포넌트
│   │
│   ├── lib/                       # 핵심 로직
│   │   ├── orchestrator/          # 토론 오케스트레이터
│   │   │   ├── index.ts           # 메인 오케스트레이터
│   │   │   ├── context-builder.ts # 컨텍스트 조립
│   │   │   └── turn-manager.ts    # 턴/라운드 관리
│   │   │
│   │   ├── ai/                    # AI 클라이언트
│   │   │   ├── types.ts           # 공통 인터페이스
│   │   │   ├── anthropic.ts       # Claude 클라이언트
│   │   │   ├── openai.ts          # GPT 클라이언트
│   │   │   └── google.ts          # Gemini 클라이언트
│   │   │
│   │   ├── prompts/               # 프롬프트 관리
│   │   │   ├── system.ts          # 모드별 시스템 프롬프트
│   │   │   └── templates.ts       # 턴별 프롬프트 템플릿
│   │   │
│   │   └── models.ts              # 지원 모델 정의
│   │
│   ├── store/                     # Zustand 스토어
│   │   └── debate-store.ts        # 토론 상태 관리
│   │
│   └── types/                     # 타입 정의
│       └── debate.ts              # 토론 관련 타입
│
├── public/                        # 정적 파일
├── .env.local                     # API 키 (gitignore 대상)
├── CLAUDE.md                      # Claude Code 가이드
├── package.json
├── tsconfig.json
└── tailwind.config.ts
```

---

## 4. 데이터 모델

### 4.1 토론 설정 (DebateConfig)

```typescript
interface DebateConfig {
  topic: string;                    // 토론 주제
  mode: DebateMode;                 // 토론 모드
  panelists: Panelist[];            // 참가 AI 목록 (최소 2명, 최대 3명)
  rounds: number;                   // 총 라운드 수 (1~무제한)
  maxTokensPerTurn: number;         // 발언당 최대 토큰
  turnOrder: string[];              // 발언 순서 (panelistId[])
}

type DebateMode = 'debate' | 'collaborative' | 'cross-validation' | 'free';

interface Panelist {
  id: string;                       // 고유 ID
  name: string;                     // 표시 이름 (예: "Claude")
  provider: 'anthropic' | 'openai' | 'google';
  model: string;                    // 모델 ID
  color: string;                    // UI 컬러 코드
  avatar: string;                   // 이모지 또는 아이콘
}
```

### 4.2 토론 상태 (DebateState)

```typescript
interface DebateState {
  config: DebateConfig;
  status: 'idle' | 'running' | 'paused' | 'finished';
  currentRound: number;
  currentTurnIndex: number;         // turnOrder 내 인덱스
  messages: Message[];
  isStreaming: boolean;
}

interface Message {
  id: string;
  round: number;
  role: 'panelist' | 'moderator';
  panelistId?: string;              // AI 발언 시
  content: string;
  references?: Reference[];         // 인용한 이전 발언
  sources?: Source[];               // 출처
  timestamp: number;
  tokenCount?: number;
}

interface Reference {
  messageId: string;                // 인용 대상 메시지 ID
  excerpt: string;                  // 인용 부분
}

interface Source {
  title: string;
  url?: string;
}
```

---

## 5. API 설계

### 5.1 토론 스트리밍 엔드포인트

```
POST /api/debate/stream
```

**Request Body:**
```typescript
{
  config: DebateConfig;
  messages: Message[];              // 지금까지의 대화 기록
  currentTurnPanelistId: string;    // 이번 턴의 발언자
}
```

**Response:** Server-Sent Events 스트림

```
event: turn_start
data: {"panelistId": "claude-1", "round": 1}

event: token
data: {"content": "결론부터"}

event: token
data: {"content": " 말씀드리면"}

event: turn_end
data: {"panelistId": "claude-1", "tokenCount": 245, "sources": [...]}

event: round_end
data: {"round": 1, "nextAction": "moderator_turn"}
```

### 5.2 요약 생성 엔드포인트

```
POST /api/debate/summarize
```

**Request Body:**
```typescript
{
  config: DebateConfig;
  messages: Message[];
}
```

**Response:**
```typescript
{
  summary: string;                  // 전체 요약
  positions: {                      // 모델별 최종 입장
    panelistId: string;
    finalPosition: string;
  }[];
  agreements: string[];             // 합의점
  disagreements: string[];          // 차이점
}
```

---

## 6. AI 클라이언트 공통 인터페이스

```typescript
interface AIClient {
  streamChat(params: {
    systemPrompt: string;
    messages: ChatMessage[];
    maxTokens: number;
  }): AsyncIterable<string>;        // 토큰 단위 스트림
}

// 각 프로바이더별 구현
// - AnthropicClient implements AIClient
// - OpenAIClient implements AIClient  
// - GoogleClient implements AIClient
```

모든 AI 클라이언트는 동일한 인터페이스를 구현하여 오케스트레이터가 프로바이더를 의식하지 않고 사용.

---

## 7. 컨텍스트 빌더 전략

### 7.1 프롬프트 조립 순서

```
1. [System] 모드별 시스템 프롬프트
2. [System] 응답 포맷 지침 (결론→근거→출처)
3. [System] 토론 규칙 (턴 제한, 인용 방법 등)
4. [User]   토론 주제
5. [Msgs]   이전 라운드 전체 기록 (요약 가능)
6. [User]   현재 라운드 이전 발언들
7. [User]   "당신의 차례입니다. 위 내용을 참고하여 발언하세요."
```

### 7.2 컨텍스트 윈도우 관리

- 라운드가 쌓이면 컨텍스트가 커지므로:
  - **최근 2라운드**: 전문 유지
  - **이전 라운드**: 요약본으로 대체
  - 요약은 별도 AI 호출 또는 룰 기반 축약

---

## 8. 환경 변수

```env
# .env.local
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
GOOGLE_AI_API_KEY=AI...
```

---

## 9. 배포 전략

| 환경 | 방식 | 비고 |
|------|------|------|
| **로컬** | `npm run dev` | 개발 및 개인 사용 |
| **프로덕션** | Vercel 배포 | 필요 시 어디서든 접근 |

- API 키는 Vercel 환경변수로 관리
- 별도 DB 불필요 (상태는 클라이언트 메모리)
