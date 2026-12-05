import { beforeEach, expect, it } from 'vitest';

import { useAiChatStore } from './useAiChatStore';
import type { AiAssistLog } from '@/services/ai-assist';

const log: AiAssistLog = {
  _id: 'log-1', concept: null, kind: 'qa', prompt: 'Câu hỏi?', response: 'Câu trả lời', createdAt: '2026-12-04T00:00:00Z',
};

beforeEach(() => useAiChatStore.getState().reset());

it('removes both messages linked to a deleted history entry', () => {
  const store = useAiChatStore.getState();
  store.hydrateFromLogs([log]);
  store.pushMessage({ id: 'practice-card', role: 'ai-practice', text: 'Câu hỏi luyện tập', options: [], logId: log._id });
  expect(useAiChatStore.getState().messages).toHaveLength(3);

  store.removeLogMessages(log._id);
  expect(useAiChatStore.getState().messages).toHaveLength(0);
});

it('does not restore deleted messages from an older query result', () => {
  const store = useAiChatStore.getState();
  store.hydrateFromLogs([log]);
  store.clearMessages();
  store.hydrateFromLogs([log]);

  expect(useAiChatStore.getState().messages).toHaveLength(0);
});

it('resets chat state for a new signed-in user', () => {
  const store = useAiChatStore.getState();
  store.hydrateFromLogs([log]);
  store.reset();

  expect(useAiChatStore.getState()).toMatchObject({ messages: [], hydratedFromLogs: false });
});
