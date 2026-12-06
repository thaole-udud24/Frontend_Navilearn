import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Flag, Sparkles, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { AiAnswer } from '@/components/AiAnswer';
import { PATHS } from '@/routes/paths';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  getAssessment,
  saveAssessmentDraft,
  setAssessmentFlag,
  submitAssessment,
} from '@/services/assessment';
import { assessmentKeys } from '@/services/assessment/queryKeys';
import { invalidateStudyActivity } from '@/services/account';
import type { Assessment } from '@/services/assessment/types';
import { getAssessmentConfig, listRubrics } from '@/services/assessment-config';
import { getQuestion } from '@/services/question-bank';
import type { Question } from '@/services/question-bank/types';
import { askAi, explainWrong } from '@/services/ai-assist';
import { ReportQuestionIssueButton } from './ReportQuestionIssueButton';

interface AnswerDraft {
  selectedOptionIndex?: number;
  essayText?: string;
}

export function AssessmentDialog({
  assessmentId,
  open,
  onClose,
  onContinue,
  continuing,
}: {
  assessmentId: string | null;
  open: boolean;
  onClose: () => void;
  onContinue?: () => void;
  continuing?: boolean;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState<Record<string, AnswerDraft>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<Assessment | null>(null);
  const [aiAnswers, setAiAnswers] = useState<Record<string, string>>({});
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [pendingAiQuestions, setPendingAiQuestions] = useState<Set<string>>(() => new Set());
  const [followUpId, setFollowUpId] = useState<string | null>(null);
  const currentAssessmentId = followUpId ?? assessmentId;

  useEffect(() => setFollowUpId(null), [assessmentId]);

  const { data: attempt, isLoading: loadingAttempt } = useQuery({
    queryKey: ['assessment-detail', currentAssessmentId],
    queryFn: () => getAssessment(currentAssessmentId as string),
    enabled: open && !!currentAssessmentId,
  });

  const isTaking = attempt?.status === 'in_progress';

  const { data: config } = useQuery({
    queryKey: ['assessment-config-detail', attempt?.assessmentConfig],
    queryFn: () => getAssessmentConfig(attempt!.assessmentConfig),
    enabled: open && !!attempt?.assessmentConfig,
  });

  const questionIds = useMemo(() => {
    if (attempt?.questionsOverride.length) return attempt.questionsOverride;
    if (config?.questions?.length) return config.questions;
    return attempt?.answers?.map((a) => a.question) ?? [];
  }, [attempt, config]);

  const { data: questions } = useQuery({
    queryKey: ['assessment-take-questions', questionIds],
    queryFn: () => Promise.all(questionIds.map((qId) => getQuestion(qId))),
    enabled: open && questionIds.length > 0,
  });

  const questionById = useMemo(
    () => new Map((questions ?? []).map((q) => [q._id, q])),
    [questions],
  );

  const hasEssayQuestion = useMemo(() => (questions ?? []).some((q) => q.type === 'essay'), [questions]);
  const { data: rubricsRes } = useQuery({
    queryKey: ['assessment-rubrics', attempt?.concept],
    queryFn: () => listRubrics({ concept: attempt!.concept, status: 'active', limit: 5 }),
    enabled: open && isTaking && hasEssayQuestion && !!attempt?.concept,
  });
  const activeRubric = rubricsRes?.data?.[0];

  useEffect(() => {
    if (!attempt) return;
    const seedDrafts: Record<string, AnswerDraft> = {};
    const seedFlags: Record<string, boolean> = {};
    attempt.answers.forEach((a) => {
      seedDrafts[a.question] = { selectedOptionIndex: a.selectedOptionIndex, essayText: a.essayText };
      seedFlags[a.question] = !!a.flagged;
    });
    setDrafts(seedDrafts);
    setFlags(seedFlags);
    setResult(null);
    setAiAnswers({});
    setPendingAiQuestions(new Set());
  }, [attempt]);

  const saveDraftMutation = useMutation({
    mutationFn: () =>
      saveAssessmentDraft(currentAssessmentId as string, {
        answers: Object.entries(drafts).map(([question, a]) => ({ question, ...a })),
      }),
    onSuccess: () => toast('Đã lưu nháp bài làm'),
  });

  const flagMutation = useMutation({
    mutationFn: ({ question, flagged }: { question: string; flagged: boolean }) =>
      setAssessmentFlag(currentAssessmentId as string, question, flagged),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      submitAssessment(currentAssessmentId as string, {
        answers: Object.entries(drafts).map(([question, a]) => ({ question, ...a })),
      }),
    onSuccess: (graded) => {
      setResult(graded);
      queryClient.invalidateQueries({ queryKey: assessmentKeys.all });
      void invalidateStudyActivity(queryClient);
      toast('Đã nộp bài, xem kết quả bên dưới');
    },
    onError: () => toast('Nộp bài thất bại, thử lại sau.'),
  });

  const toggleFlag = (questionId: string) => {
    const next = !flags[questionId];
    setFlags((f) => ({ ...f, [questionId]: next }));
    flagMutation.mutate({ question: questionId, flagged: next });
  };

  const view = result ?? (attempt?.status === 'submitted' ? attempt : null);

  const aiHelpMutation = useMutation({
    mutationFn: ({ questionId, text }: { questionId: string; text: string }) =>
      askAi({
        question: text,
        concept: attempt!.concept,
        assessmentItemId: attempt!._id,
        questionId,
      }),
    onSuccess: ({ answer }, { questionId }) => {
      setAiAnswers((current) => ({ ...current, [questionId]: answer }));
    },
    onError: () => toast.error('Không thể nhận hỗ trợ AI cho bài làm này'),
    onSettled: (_data, _error, { questionId }) => {
      setPendingAiQuestions((current) => {
        const next = new Set(current);
        next.delete(questionId);
        return next;
      });
    },
  });
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setFollowUpId(null);
          onClose();
        }
      }}
    >
      <DialogContent expandable size="lg" className="tw-scope flex max-h-[85vh] flex-col">
        <DialogHeader>
          <DialogTitle>{view ? 'Kết quả bài làm' : 'Làm bài đánh giá'}</DialogTitle>
        </DialogHeader>

        <DialogBody>
          {loadingAttempt && <p className="text-sm text-muted-foreground">Đang tải…</p>}

          {view && (
            <div className="flex flex-col gap-4">
              <div
                className={cn(
                  'flex items-center gap-3 rounded-card border p-4',
                  view.passed ? 'border-success/30 bg-success/5' : 'border-danger/30 bg-danger/5',
                )}
              >
                {view.passed ? (
                  <CheckCircle2 className="h-6 w-6 text-success" />
                ) : (
                  <XCircle className="h-6 w-6 text-danger" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-lg font-bold text-foreground">{view.score}%</div>
                  <div className="text-sm text-muted-foreground">{view.passed ? 'Đạt' : 'Chưa đạt'}</div>
                </div>
                {/* S12: dedicated results screen (stat breakdown theo chủ đề, Mức sẵn sàng thi…) —
                    opt-in from here so the inline summary/existing E2E assertions stay unchanged. */}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(PATHS.student.practiceResult(view._id))}
                >
                  Xem kết quả chi tiết
                </Button>
              </div>
              <div className="text-xs text-muted-foreground">
                Mức hỗ trợ AI: {view.aiHelpLevel ?? 0}/4
                {' · '}
                Số lượt hỗ trợ: {view.aiHelpCount ?? 0}
              </div>
              {view.verificationRequired && (
                <div
                  role="alert"
                  className="space-y-2 rounded-card border border-warning/40 bg-warning/10 p-4"
                >
                  <p className="font-semibold text-foreground">Cần làm bài kiểm chứng độc lập</p>
                  <p className="text-sm text-muted-foreground">
                    AI đã hỗ trợ {Math.round((view.aiHelpRatio ?? 0) * 100)}% số câu hỏi. Kết quả này chưa
                    được dùng để cập nhật mức độ thành thạo.
                  </p>
                  {view.verificationAttempt && (
                    <Button
                      type="button"
                      onClick={() => {
                        setResult(null);
                        setFollowUpId(view.verificationAttempt!);
                      }}
                    >
                      Làm bài kiểm chứng
                    </Button>
                  )}
                </div>
              )}
              {view.answers.map((a, idx) => {
                const matchedQuestion = questionById.get(a.question);
                const selectedOptionText =
                  a.selectedOptionIndex != null
                    ? matchedQuestion?.options?.[a.selectedOptionIndex]?.text
                    : undefined;
                return (
                <div key={a.question} className="rounded-card border border-border p-4">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <p className="font-medium text-foreground">
                      Câu {idx + 1}: {a.questionText || matchedQuestion?.text || 'Nội dung câu hỏi đang cập nhật'}
                    </p>
                    {a.isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-danger" />
                    )}
                  </div>
                  {selectedOptionText && (
                    <p className="text-sm text-muted-foreground">Bạn đã chọn: {selectedOptionText}</p>
                  )}
                  {a.essayText && <p className="text-sm text-muted-foreground">Bài làm: {a.essayText}</p>}
                  {a.correctAnswer && (
                    <p className="text-sm text-muted-foreground">Đáp án đúng: {a.correctAnswer}</p>
                  )}
                  {a.feedback && (
                    <p className="mt-1 text-sm italic text-muted-foreground">Nhận xét AI: {a.feedback}</p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <ReportQuestionIssueButton questionId={a.question} />
                    {!a.isCorrect && !explanations[a.question] && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={explainingId === a.question}
                        onClick={async () => {
                          setExplainingId(a.question);
                          try {
                            const res = await explainWrong({ assessmentItemId: view._id, question: a.question });
                            setExplanations((prev) => ({ ...prev, [a.question]: res.explanation }));
                          } catch {
                            toast.error('Không thể tạo giải thích từ AI');
                          } finally {
                            setExplainingId(null);
                          }
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {explainingId === a.question ? 'Đang giải thích…' : 'AI giải thích câu sai'}
                      </Button>
                    )}
                  </div>
                  {explanations[a.question] && (
                    <div className="mt-2 rounded-control border border-primary/20 bg-primary-soft/40 p-2.5 text-sm">
                      <AiAnswer text={explanations[a.question]} />
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {!view && !loadingAttempt && questions && (
            <div className="flex flex-col gap-4">
              {questions.map((q: Question, idx) => (
                <div key={q._id} className="rounded-card border border-border p-4">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <p className="font-medium text-foreground">
                      Câu {idx + 1}. {q.text}
                    </p>
                    <button
                      type="button"
                      aria-label="Đánh dấu xem lại"
                      onClick={() => toggleFlag(q._id)}
                      className={cn('shrink-0', flags[q._id] ? 'text-warning' : 'text-muted-foreground')}
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>

                  {q.type === 'mcq' || q.type === 'true_false' ? (
                    <div className="flex flex-col gap-2">
                      {q.options.map((opt, optIdx) => (
                        <label key={optIdx} className="flex items-center gap-2 text-sm text-foreground">
                          <input
                            type="radio"
                            name={`q-${q._id}`}
                            checked={drafts[q._id]?.selectedOptionIndex === optIdx}
                            onChange={() =>
                              setDrafts((d) => ({ ...d, [q._id]: { selectedOptionIndex: optIdx } }))
                            }
                          />
                          {opt.text}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <textarea
                        value={drafts[q._id]?.essayText ?? ''}
                        onChange={(e) => setDrafts((d) => ({ ...d, [q._id]: { essayText: e.target.value } }))}
                        rows={4}
                        placeholder="Nhập câu trả lời tự luận của bạn…"
                        className="w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {activeRubric && (
                        <div className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-xs">
                          <p className="mb-1 font-semibold text-primary">
                            Tiêu chí chấm điểm ({activeRubric.title} · {activeRubric.totalPoints} điểm):
                          </p>
                          <ul className="flex flex-col gap-0.5 text-muted-foreground">
                            {activeRubric.criteria.map((c, ci) => (
                              <li key={ci}>
                                • <strong className="text-foreground">{c.name}</strong> ({c.weightPct}%)
                                {c.description ? `: ${c.description}` : ''}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                  {!attempt?.independentCheck && config?.kind !== 'placement' && (
                    <div className="mt-3 space-y-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={pendingAiQuestions.has(q._id)}
                        onClick={() => {
                          setPendingAiQuestions((current) => new Set(current).add(q._id));
                          aiHelpMutation.mutate({
                            questionId: q._id,
                            text: `Hãy gợi ý cách giải câu hỏi này, không làm hộ toàn bộ bài: ${q.text}`,
                          });
                        }}
                      >
                        {pendingAiQuestions.has(q._id) ? 'Đang hỏi AI…' : 'Hỏi AI'}
                      </Button>

                      {aiAnswers[q._id] && (
                        <div className="rounded-control border border-border bg-muted/40 p-3 text-sm">
                          <AiAnswer text={aiAnswers[q._id]} />
                        </div>
                      )}
                    </div>
                  )}
                  <ReportQuestionIssueButton questionId={q._id} />
                </div>
              ))}
            </div>
          )}
        </DialogBody>

        {view && onContinue && (
          <DialogFooter>
            <Button type="button" onClick={onContinue} disabled={continuing}>
              {continuing ? 'Đang mở…' : 'Làm tiếp chủ đề sau'}
            </Button>
          </DialogFooter>
        )}
        {!view && (
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => saveDraftMutation.mutate()}
              disabled={saveDraftMutation.isPending}
            >
              Lưu nháp
            </Button>
            <Button
              type="button"
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending || !questions}
            >
              {submitMutation.isPending ? 'Đang nộp…' : 'Nộp bài'}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
