import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView = () => {};
Element.prototype.hasPointerCapture = () => false;
Element.prototype.releasePointerCapture = () => {};

const api = vi.hoisted(() => ({
  getAssessment: vi.fn(),
  getAssessmentConfig: vi.fn(),
  getQuestion: vi.fn(),
  askAi: vi.fn(),
  submitAssessment: vi.fn(),
}));

vi.mock('@/services/assessment', () => ({
  getAssessment: api.getAssessment,
  saveAssessmentDraft: vi.fn(),
  setAssessmentFlag: vi.fn(),
  submitAssessment: api.submitAssessment,
}));
vi.mock('@/services/assessment-config', () => ({
  getAssessmentConfig: api.getAssessmentConfig,
  listRubrics: vi.fn(),
}));
vi.mock('@/services/question-bank', () => ({ getQuestion: api.getQuestion }));
vi.mock('@/services/ai-assist', () => ({ askAi: api.askAi }));
vi.mock('./ReportQuestionIssueButton', () => ({ ReportQuestionIssueButton: () => null }));

import { AssessmentDialog } from './AssessmentDialog';

const attempt = (id: string, status: 'in_progress' | 'submitted') => ({
  _id: id,
  assessmentConfig: 'cfg1',
  concept: 'c1',
  questionsOverride: ['q1'],
  answers: [],
  status,
  score: 80,
  passed: true,
  independentCheck: id === 'a2',
});

function renderDialog() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AssessmentDialog assessmentId="a1" open onClose={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AssessmentDialog AI help and verification', () => {
  beforeEach(() => {
    api.getAssessment.mockImplementation((id: string) => Promise.resolve(attempt(id, 'in_progress')));
    api.getAssessmentConfig.mockResolvedValue({ kind: 'practice', questions: ['q1'] });
    api.getQuestion.mockResolvedValue({
      _id: 'q1',
      type: 'mcq',
      text: 'Câu hỏi thử',
      options: [{ text: 'A' }, { text: 'B' }],
    });
    api.askAi.mockResolvedValue({ answer: 'Gợi ý' });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('sends both the assessment and question IDs when asking for AI help', async () => {
    renderDialog();
    fireEvent.click(await screen.findByRole('button', { name: 'Hỏi AI' }));

    await waitFor(() =>
      expect(api.askAi).toHaveBeenCalledWith(
        expect.objectContaining({ assessmentItemId: 'a1', questionId: 'q1' }),
      ),
    );
  });

  it('shows AI loading only on the question being asked', async () => {
    api.getAssessment.mockResolvedValue({ ...attempt('a1', 'in_progress'), questionsOverride: ['q1', 'q2'] });
    api.getQuestion.mockImplementation((id: string) => Promise.resolve({
      _id: id, type: 'mcq', text: `Câu hỏi ${id}`, options: [{ text: 'A' }, { text: 'B' }],
    }));
    let finish!: (value: { answer: string }) => void;
    api.askAi.mockReturnValue(new Promise((resolve) => { finish = resolve; }));

    renderDialog();
    const buttons = await screen.findAllByRole('button', { name: 'Hỏi AI' });
    fireEvent.click(buttons[0]);

    expect((await screen.findByRole('button', { name: 'Đang hỏi AI…' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByRole('button', { name: 'Hỏi AI' })).toHaveLength(1);
    expect((screen.getByRole('button', { name: 'Hỏi AI' }) as HTMLButtonElement).disabled).toBe(false);

    finish({ answer: 'Gợi ý cho q1' });
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Hỏi AI' })).toHaveLength(2));
  });

  it('formats AI help as Markdown with rendered math', async () => {
    api.askAi.mockResolvedValueOnce({ answer: '### Gợi ý\n1. Thay $x=2$ vào biểu thức.\n2. Tính kết quả.' });
    renderDialog();

    fireEvent.click(await screen.findByRole('button', { name: 'Hỏi AI' }));

    expect(await screen.findByRole('heading', { name: 'Gợi ý' })).toBeTruthy();
    expect(document.querySelectorAll('.ai-answer ol li')).toHaveLength(2);
    expect(document.querySelector('.ai-answer .katex')).toBeTruthy();
  });

  it('opens the independent verification attempt created by the backend', async () => {
    api.getAssessment.mockImplementation((id: string) =>
      Promise.resolve(
        id === 'a1'
          ? {
              ...attempt(id, 'submitted'),
              verificationRequired: true,
              verificationAttempt: 'a2',
              aiHelpRatio: 1,
            }
          : attempt(id, 'in_progress'),
      ),
    );
    renderDialog();

    fireEvent.click(await screen.findByRole('button', { name: 'Làm bài kiểm chứng' }));
    await waitFor(() => expect(api.getAssessment).toHaveBeenCalledWith('a2'));
    expect(await screen.findByText(/Câu 1\. Câu hỏi thử/)).toBeTruthy();
  });
});
