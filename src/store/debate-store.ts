import { create } from 'zustand';
import type { DebateConfig, DebateStatus, Message } from '@/types/debate';

// 스토어 인터페이스
interface DebateStore {
  // 상태
  config: DebateConfig | null;
  status: DebateStatus;
  currentRound: number;
  currentTurnIndex: number;
  messages: Message[];
  isStreaming: boolean;

  // 액션
  setConfig: (config: DebateConfig) => void;
  setStatus: (status: DebateStatus) => void;
  addMessage: (message: Message) => void;
  updateLastMessage: (content: string) => void;    // 스트리밍 시 토큰 추가
  setLastMessageTokenCount: (count: number) => void;
  advanceTurn: () => void;
  advanceRound: () => void;
  setStreaming: (isStreaming: boolean) => void;
  reset: () => void;

  // 파생 상태 (getter)
  getCurrentPanelistId: () => string | null;
  isModeratorTurn: () => boolean;
  isLastRound: () => boolean;
  getRoundMessages: (round: number) => Message[];
}

export const useDebateStore = create<DebateStore>((set, get) => ({
  // 초기 상태
  config: null,
  status: 'idle',
  currentRound: 1,
  currentTurnIndex: 0,
  messages: [],
  isStreaming: false,

  // 액션
  setConfig: (config) => set({ config, status: 'idle', currentRound: 1, currentTurnIndex: 0, messages: [] }),

  setStatus: (status) => set({ status }),

  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  updateLastMessage: (content) =>
    set((state) => {
      const messages = [...state.messages];
      const last = messages[messages.length - 1];
      if (last) {
        messages[messages.length - 1] = { ...last, content: last.content + content };
      }
      return { messages };
    }),

  setLastMessageTokenCount: (count) =>
    set((state) => {
      const messages = [...state.messages];
      const last = messages[messages.length - 1];
      if (last) {
        messages[messages.length - 1] = { ...last, tokenCount: count };
      }
      return { messages };
    }),

  advanceTurn: () =>
    set((state) => {
      const totalPanelists = state.config?.turnOrder.length ?? 0;
      return {
        currentTurnIndex: (state.currentTurnIndex + 1) % totalPanelists,
      };
    }),

  advanceRound: () =>
    set((state) => ({
      currentRound: state.currentRound + 1,
      currentTurnIndex: 0,
    })),

  setStreaming: (isStreaming) => set({ isStreaming }),

  reset: () => set({
    config: null,
    status: 'idle',
    currentRound: 1,
    currentTurnIndex: 0,
    messages: [],
    isStreaming: false,
  }),

  // 파생 상태
  getCurrentPanelistId: () => {
    const { config, currentTurnIndex } = get();
    if (!config) return null;
    return config.turnOrder[currentTurnIndex] ?? null;
  },

  isModeratorTurn: () => {
    const { config, currentTurnIndex } = get();
    if (!config) return false;
    return currentTurnIndex >= config.turnOrder.length;
  },

  isLastRound: () => {
    const { config, currentRound } = get();
    if (!config || config.rounds === 0) return false; // 무제한
    return currentRound >= config.rounds;
  },

  getRoundMessages: (round) => {
    return get().messages.filter((m) => m.round === round);
  },
}));
