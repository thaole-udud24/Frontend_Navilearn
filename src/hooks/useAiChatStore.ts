import { create } from 'zustand';
import type { AiAssistLog, AiAssistSource } from '@/services/ai-assist';

export type AiChatMessage =
  | { id: string; role: 'user'; text: string; logId?: string }
  | { id: string; role: 'ai'; text: string; sources?: AiAssistSource[]; subjectLabel?: string; logId?: string }
  | { id: string; role: 'ai-practice'; text: string; options: { text: string }[]; logId?: string }
  | { id: string; role: 'ai-essay-form'; questionText: string; answerText: string };

export function cleanLogPrompt(prompt: string): string {
  const match = prompt.match(/(?:^|\n)Question:\s*(.+?)(?:\n|$)/);
  return match ? match[1].trim() : prompt;
}

interface AiChatState {
  messages: AiChatMessage[];
  hydratedFromLogs: boolean;
  pushMessage: (message: AiChatMessage) => void;
  setMessages: (updater: AiChatMessage[] | ((prev: AiChatMessage[]) => AiChatMessage[])) => void;
  clearMessages: () => void;
  removeLogMessages: (logId: string) => void;
  reset: () => void;
  hydrateFromLogs: (logs: AiAssistLog[]) => void;
}

export const useAiChatStore = create<AiChatState>((set) => ({
  messages: [],
  hydratedFromLogs: false,
  pushMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setMessages: (updater) =>
    set((state) => ({
      messages: typeof updater === 'function' ? updater(state.messages) : updater,
    })),
  clearMessages: () => set({ messages: [], hydratedFromLogs: true }),
  removeLogMessages: (logId) => set((state) => ({
    messages: state.messages.filter((message) =>
      !('logId' in message && message.logId === logId) && !message.id.startsWith(`${logId}-`)),
  })),
  reset: () => set({ messages: [], hydratedFromLogs: false }),
  hydrateFromLogs: (logs) =>
    set((state) => {
      if (state.hydratedFromLogs || state.messages.length > 0) return state;
      const qaLogs = logs.filter((l) => l.kind === 'qa').slice(0, 10).reverse();
      if (qaLogs.length === 0) return { hydratedFromLogs: true };
      const restored: AiChatMessage[] = [];
      for (const log of qaLogs) {
        restored.push({
          id: `${log._id}-u`,
          role: 'user',
          text: cleanLogPrompt(log.prompt),
          logId: log._id,
        });
        restored.push({
          id: `${log._id}-a`,
          role: 'ai',
          text: log.response,
          sources: log.sources,
          logId: log._id,
        });
      }
      return { messages: restored, hydratedFromLogs: true };
    }),
}));
