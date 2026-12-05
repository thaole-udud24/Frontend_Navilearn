import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import AiAssistPage from './AiAssist';
import { useAiChatStore } from '@/hooks/useAiChatStore';

const mocks = vi.hoisted(() => ({
  essayFeedback: vi.fn(),
  listAiAssistLogs: vi.fn(),
  practiceQuestion: vi.fn(),
  removeAiAssistLog: vi.fn(),
  removeAllAiAssistLogs: vi.fn(),
  useSelectedSubject: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@/layouts/AppShell', () => ({ AppShell: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('@/components/GlobalSubjectFilter', () => ({ SubjectFilterPill: () => null }));
vi.mock('@/hooks/useAuth', () => ({
  useAuthStore: (selector: (state: { user: null; logout: () => void }) => unknown) =>
    selector({ user: null, logout: () => {} }),
}));
vi.mock('@/hooks/useSubjectStore', () => ({ useSelectedSubject: mocks.useSelectedSubject }));
vi.mock('@/services/ai-assist', () => ({
  essayFeedback: mocks.essayFeedback,
  listAiAssistLogs: mocks.listAiAssistLogs,
  practiceQuestion: mocks.practiceQuestion,
  removeAiAssistLog: mocks.removeAiAssistLog,
  removeAllAiAssistLogs: mocks.removeAllAiAssistLogs,
}));
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { error: mocks.toastError }) }));

const subjectId = '123456789012345678901234';

function renderPage(selectedSubjectId: string | null = null) {
  mocks.useSelectedSubject.mockReturnValue({ selectedSubjectId, catalogSubjects: [] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter><AiAssistPage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  useAiChatStore.getState().reset();
  mocks.listAiAssistLogs.mockResolvedValue({ data: [] });
  mocks.essayFeedback.mockResolvedValue({ feedback: 'Bài làm rõ ràng.' });
  mocks.practiceQuestion.mockResolvedValue({ valid: true, text: 'Câu hỏi thử', options: [] });
  mocks.removeAiAssistLog.mockResolvedValue(undefined);
  mocks.removeAllAiAssistLogs.mockResolvedValue(undefined);
});

afterEach(cleanup);

it('asks for a course or knowledge ID before generating practice questions', async () => {
  renderPage();
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Tạo câu hỏi luyện tập' }), { key: 'Enter' });

  await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith(expect.stringMatching(/Chọn môn học/)));
  expect(mocks.practiceQuestion).not.toHaveBeenCalled();
});

it('uses the selected course when generating a practice question without an explicit knowledge ID', async () => {
  renderPage(subjectId);
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Tạo câu hỏi luyện tập' }), { key: 'Enter' });

  await waitFor(() => expect(mocks.practiceQuestion).toHaveBeenCalledWith({ concept: subjectId }));
});

it('sends the selected course with an essay submission', async () => {
  renderPage(subjectId);
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Nhận xét bài tự luận' }), { key: 'Enter' });
  fireEvent.change(await screen.findByPlaceholderText('Đề bài tự luận…'), { target: { value: 'Giải thích' } });
  fireEvent.change(screen.getByPlaceholderText('Bài làm của bạn…'), { target: { value: 'Câu trả lời' } });
  fireEvent.click(screen.getByRole('button', { name: 'Gửi cho AI nhận xét' }));

  await waitFor(() => expect(mocks.essayFeedback).toHaveBeenCalledWith({
    questionText: 'Giải thích', answerText: 'Câu trả lời', subjectId, conceptId: undefined,
  }));
  expect(await screen.findByText('Bài làm rõ ràng.')).toBeTruthy();
});

it('removes a selected history item from the shared Cloudy conversation', async () => {
  mocks.listAiAssistLogs.mockResolvedValue({ data: [{
    _id: 'log-1', concept: null, kind: 'qa', prompt: 'Câu hỏi?', response: 'Câu trả lời', createdAt: '2026-12-04T00:00:00Z',
  }] });
  renderPage();

  fireEvent.click(await screen.findByRole('button', { name: /Câu hỏi\?/ }));
  expect(useAiChatStore.getState().messages).toHaveLength(2);
  fireEvent.click(screen.getByTitle('Xoá'));

  await waitFor(() => expect(mocks.removeAiAssistLog).toHaveBeenCalledWith('log-1'));
  await waitFor(() => expect(useAiChatStore.getState().messages).toHaveLength(0));
});

it('clears the shared Cloudy conversation when all history is deleted', async () => {
  mocks.listAiAssistLogs.mockResolvedValueOnce({ data: [{
    _id: 'log-1', concept: null, kind: 'qa', prompt: 'Câu hỏi?', response: 'Câu trả lời', createdAt: '2026-12-04T00:00:00Z',
  }] }).mockResolvedValue({ data: [] });
  renderPage();

  await screen.findByRole('button', { name: /Câu hỏi\?/ });
  expect(useAiChatStore.getState().messages).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Xoá tất cả' }));
  const confirmButtons = screen.getAllByRole('button', { name: 'Xoá tất cả' });
  fireEvent.click(confirmButtons[confirmButtons.length - 1]);

  await waitFor(() => expect(mocks.removeAllAiAssistLogs).toHaveBeenCalledOnce());
  await waitFor(() => expect(useAiChatStore.getState().messages).toHaveLength(0));
});
