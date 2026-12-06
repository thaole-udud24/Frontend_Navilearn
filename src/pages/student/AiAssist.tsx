import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bot,
  Download,
  Flag,
  Plus,
  Quote,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { AiAnswer } from '@/components/AiAnswer';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PromptDialog } from '@/components/PromptDialog';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { useAuthStore } from '@/hooks/useAuth';
import { cleanLogPrompt, getLogTitle, useAiChatStore } from '@/hooks/useAiChatStore';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { getSubjectId, getSubjectLabel } from '@/lib/subjectUtils';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/apiError';
import {
  askAi,
  essayFeedback,
  listAiAssistLogs,
  practiceQuestion,
  rateAiAssistLog,
  removeAiAssistLog,
  removeAllAiAssistLogs,
  reportAiAssistLog,
} from '@/services/ai-assist';
import type { AiAssistLog, AskInput, EssayFeedbackInput } from '@/services/ai-assist/types';

type ChatMode = 'explain' | 'practice' | 'essay';

// Chỉ giữ 2 gợi ý — "Tạo câu hỏi trắc nghiệm" đã có tab riêng (Tabs ở trên), thêm vào đây dư thừa
// và làm khung chat rối.
const QUICK_PROMPTS = ['Tóm tắt trọng tâm chương đang học', 'Giải thích khái niệm cốt lõi kèm ví dụ'];

function validKnowledgeId(value: string) {
  if (!value || /^[a-f\d]{24}$/i.test(value)) return true;
  toast.error('Mã kiến thức phải có đúng 24 ký tự (0–9, A–F).');
  return false;
}

function showAiRequestError(error: unknown, fallback: string) {
  const apiError = toApiError(error);
  toast.error(apiError.message || fallback);
}

export default function AiAssistPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { selectedSubjectId, catalogSubjects } = useSelectedSubject();

  const [mode, setMode] = useState<ChatMode>('explain');
  const { messages, pushMessage, setMessages, clearMessages, removeLogMessages, hydrateFromLogs } = useAiChatStore();
  const [concept, setConcept] = useState('');
  const [composer, setComposer] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [activeLogId, setActiveLogId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);

  const selectedSubject = useMemo(
    () => catalogSubjects.find((s) => getSubjectId(s) === selectedSubjectId) ?? null,
    [catalogSubjects, selectedSubjectId],
  );
  const subjectLabel = selectedSubject ? getSubjectLabel(selectedSubject) : 'Tất cả môn học';
  const conceptId = concept.trim();
  const effectiveConcept = conceptId || selectedSubjectId;

  const {
    data: logsRes,
    isFetching: logsFetching,
    refetch: refetchLogs,
  } = useQuery({
    queryKey: ['ai-assist-logs', 'chat'],
    queryFn: () => listAiAssistLogs({ page: 1, limit: 50 }),
  });

  const logs = useMemo(() => logsRes?.data ?? [], [logsRes]);

  useEffect(() => {
    if (logs.length) {
      hydrateFromLogs(logs);
    }
  }, [logs, hydrateFromLogs]);
  const filteredLogs = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (l.prompt ?? '').toLowerCase().includes(q) ||
        (l.response ?? '').toLowerCase().includes(q),
    );
  }, [logs, historySearch]);

  const askMutation = useMutation({
    mutationFn: ({ request }: { request: AskInput; subjectLabel: string; localMessageId: string }) => askAi(request),
    onSuccess: (res, input) => {
      if (res.logId) setMessages((current) => current.map((message) =>
        message.id === input.localMessageId && message.role === 'user'
          ? { ...message, logId: res.logId }
          : message));
      pushMessage({
        id: crypto.randomUUID(),
        role: 'ai',
        text: res.answer,
        sources: res.sources,
        subjectLabel: input.subjectLabel,
        logId: res.logId,
      });
      void queryClient.invalidateQueries({ queryKey: ['ai-assist-logs'] });
    },
    onError: (error) => showAiRequestError(error, 'AI chưa trả lời được, thử lại sau.'),
  });

  const practiceMutation = useMutation({
    mutationFn: (id: string) => practiceQuestion({ concept: id }),
    onSuccess: (res) => {
      if (!res.valid) toast('AI sinh câu hỏi chưa đúng định dạng, thử lại.');
      pushMessage({ id: crypto.randomUUID(), role: 'ai-practice', text: res.text, options: res.options, logId: res.aiAssistLogId });
      refetchLogs();
    },
    onError: () => toast('Không sinh được câu hỏi luyện tập, thử lại sau.'),
  });

  const essayMutation = useMutation({
    mutationFn: ({ request }: { request: EssayFeedbackInput; subjectLabel: string }) => essayFeedback(request),
    onSuccess: (res, input) => {
      pushMessage({ id: crypto.randomUUID(), role: 'ai', text: res.feedback, subjectLabel: input.subjectLabel, logId: res.logId });
      void queryClient.invalidateQueries({ queryKey: ['ai-assist-logs'] });
    },
    onError: (error) => showAiRequestError(error, 'AI chưa nhận xét được, thử lại sau.'),
  });

  const startPractice = () => {
    if (practiceMutation.isPending) return;
    if (!effectiveConcept) {
      toast.error('Chọn môn học hoặc nhập mã kiến thức để tạo câu hỏi luyện tập.');
      return;
    }
    if (!validKnowledgeId(effectiveConcept)) return;
    setMode('practice');
    practiceMutation.mutate(effectiveConcept);
  };

  const sendEssayFeedback = (questionText: string, answerText: string) => {
    if (!validKnowledgeId(conceptId)) return;
    essayMutation.mutate({
      request: { questionText, answerText, conceptId: conceptId || undefined, subjectId: selectedSubjectId ?? undefined },
      subjectLabel,
    });
  };

  const sendQuestion = (textOverride?: string) => {
    const q = (textOverride ?? composer).trim();
    if (!q || askMutation.isPending || !validKnowledgeId(conceptId)) return;
    setMode('explain');
    const localMessageId = crypto.randomUUID();
    pushMessage({ id: localMessageId, role: 'user', text: q });
    askMutation.mutate({
      request: {
        question: q,
        concept: conceptId || undefined,
        subjectId: selectedSubjectId ?? undefined,
      },
      subjectLabel,
      localMessageId,
    });
    if (!textOverride) setComposer('');
  };

  const handleOpenEssayForm = () => {
    setMode('essay');
    pushMessage({
      id: crypto.randomUUID(),
      role: 'ai-essay-form',
      questionText: '',
      answerText: '',
    });
  };

  const handleNewChat = () => {
    clearMessages();
    setActiveLogId(null);
    setMode('explain');
  };

  const handleSelectHistory = (log: AiAssistLog) => {
    setActiveLogId(log._id);
    setMessages([
      { id: `${log._id}-u`, role: 'user', text: cleanLogPrompt(log.prompt), logId: log._id },
      {
        id: `${log._id}-a`,
        role: 'ai',
        text: log.response,
        sources: log.sources,
        subjectLabel,
        logId: log._id,
      },
    ]);
  };

  const handleDeleteLog = async (log: AiAssistLog) => {
    await removeAiAssistLog(log._id);
    removeLogMessages(log._id);
    if (activeLogId === log._id) {
      setActiveLogId(null);
    }
    toast('Đã xoá khỏi lịch sử');
    void queryClient.invalidateQueries({ queryKey: ['ai-assist-logs', 'chat'] });
  };

  const handleDeleteAllLogs = async () => {
    setDeletingAll(true);
    try {
      await removeAllAiAssistLogs();
      clearMessages();
      setActiveLogId(null);
      toast.success('Đã xoá toàn bộ lịch sử trò chuyện');
      await queryClient.invalidateQueries({ queryKey: ['ai-assist-logs', 'chat'] });
    } catch (err) {
      showAiRequestError(err, 'Xoá lịch sử thất bại, thử lại sau.');
    } finally {
      setDeletingAll(false);
    }
  };

  const handleExportLogs = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lich-su-ai-tro-ly.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      menu={studentMenu}
      title="AI Trợ lý học tập"
      breadcrumb={['Trang chủ', 'AI Trợ lý học tập']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      {/* Header row with compact subject filter & concept code input */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">AI Trợ lý học tập</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Đặt câu hỏi, tạo câu hỏi luyện tập hoặc nhờ nhận xét bài tự luận theo môn học.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SubjectFilterPill />
          <Input
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="Mã kiến thức…"
            className="h-9 w-36 rounded-card bg-card text-xs"
          />
        </div>
      </div>

      {/* Main 2-column workspace — both columns are a fixed size; only their own content
          scrolls (overflow-y-auto below), so neither box resizes as messages/history grow. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: Chat workspace */}
        <section className="flex h-[580px] min-w-0 flex-col overflow-hidden rounded-card border border-border bg-card shadow-card">
          {/* Mode bar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Tabs
              value={mode}
              activationMode="manual"
              onValueChange={(v) => {
                if (v === 'practice') {
                  startPractice();
                } else if (v === 'essay') {
                  handleOpenEssayForm();
                } else {
                  setMode('explain');
                }
              }}
            >
              <TabsList>
                <TabsTrigger value="explain">Giải thích khái niệm</TabsTrigger>
                <TabsTrigger value="practice" disabled={practiceMutation.isPending}>
                  {practiceMutation.isPending ? 'Đang tạo…' : 'Tạo câu hỏi luyện tập'}
                </TabsTrigger>
                <TabsTrigger value="essay">Nhận xét bài tự luận</TabsTrigger>
              </TabsList>
            </Tabs>
            <button
              type="button"
              onClick={handleNewChat}
              className="ml-auto inline-flex items-center gap-1 rounded-control border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Plus className="h-3.5 w-3.5" /> Cuộc trò chuyện mới
            </button>
          </div>

          {/* Chat messages */}
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden p-4">
            {messages.length === 0 && (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Sparkles className="h-6 w-6" />
                </span>
                <p className="text-sm font-semibold text-foreground">
                  Chào {user?.fullName ?? 'bạn'}! Mình có thể hỗ trợ gì cho môn {subjectLabel}?
                </p>
                <p className="mt-1 max-w-md text-xs text-muted-foreground">
                  Nhập câu hỏi ở bên dưới, chọn một gợi ý nhanh, hoặc nhấn vào một cuộc trò chuyện ở cột Lịch sử bên phải.
                </p>
              </div>
            )}

            {messages.map((m) => {
              if (m.role === 'user') {
                return (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground shadow-sm">
                      {m.text}
                    </div>
                  </div>
                );
              }

              if (m.role === 'ai') {
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-border bg-muted/20 p-4 text-sm text-foreground"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-soft text-primary">
                          <Sparkles className="h-3.5 w-3.5" />
                        </span>
                        AI Trợ lý học tập
                      </span>
                      <span className="text-xs text-muted-foreground">{m.subjectLabel ?? subjectLabel}</span>
                    </div>

                    <AiAnswer text={m.text} className="text-foreground" />

                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
                        <Quote className="h-3 w-3 shrink-0 text-muted-foreground" />
                        {m.sources.map((s, i) => (
                          <span
                            key={s.documentId ? `${s.documentId}:${s.ordinal}` : s.concept ?? i}
                            className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-medium text-primary"
                          >
                            {s.citationIndex ? `[${s.citationIndex}] ` : ''}{s.label}
                            {s.ordinal ? ` · đoạn ${s.ordinal}` : ''}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5">
                      <button
                        type="button"
                        onClick={startPractice}
                        className="rounded-control border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        Tạo câu hỏi trắc nghiệm
                      </button>
                      <button
                        type="button"
                        onClick={() => sendQuestion(`Giải thích sâu hơn về: ${m.text.slice(0, 80)}`)}
                        className="rounded-control border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        Giải thích sâu hơn
                      </button>
                    </div>
                  </div>
                );
              }

              if (m.role === 'ai-practice') {
                return <PracticeCard key={m.id} text={m.text} options={m.options} />;
              }

              return (
                <EssayForm
                  key={m.id}
                  pending={essayMutation.isPending}
                  onSubmit={sendEssayFeedback}
                />
              );
            })}
          </div>

          {/* Quick suggestions + Composer */}
          <div className="border-t border-border bg-muted/15 p-4">
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Gợi ý nhanh:</span>
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/40"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={composer}
                onChange={(e) => setComposer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendQuestion();
                  }
                }}
                placeholder="Nhập câu hỏi, yêu cầu tạo đề hoặc dán đoạn bài tự luận cần nhận xét…"
                className="flex-1 bg-card"
              />
              <Button type="button" disabled={!composer.trim() || askMutation.isPending} onClick={() => sendQuestion()}>
                <Send className="h-4 w-4" /> {askMutation.isPending ? 'Đang gửi…' : 'Giải đáp ngay'}
              </Button>
            </div>
          </div>
        </section>

        {/* Right: Interaction History */}
        <aside className="flex h-[580px] w-[340px] min-w-0 shrink-0 flex-col overflow-hidden rounded-card border border-border bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-bold text-foreground">Lịch sử tương tác</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExportLogs}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Download className="h-3.5 w-3.5" /> Xuất dữ liệu
              </button>
              <button
                type="button"
                disabled={logs.length === 0}
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-danger hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xoá tất cả
              </button>
            </div>
          </div>

          <div className="border-b border-border p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Tìm trong lịch sử…"
                className="h-8 w-full rounded-control border border-input bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>

          <div className="flex flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden p-3">
            {filteredLogs.length === 0 && (
              <p className="py-10 text-center text-xs text-muted-foreground">
                Chưa có tương tác nào phù hợp.
              </p>
            )}
            {filteredLogs.map((log) => {
              const active = activeLogId === log._id;
              return (
                <div
                  key={log._id}
                  className={cn(
                    'group rounded-xl border p-3 transition-colors',
                    active
                      ? 'border-primary bg-primary-soft/25'
                      : 'border-border bg-card hover:bg-muted/30',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectHistory(log)}
                    className="w-full text-left"
                  >
                    <p className="line-clamp-1 text-xs font-semibold text-foreground">{getLogTitle(log)}</p>
                    <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                      {new Date(log.createdAt).toLocaleDateString('vi-VN')}
                      {log.rating ? ` · ${log.rating}/5 ★` : ''}
                    </p>
                  </button>
                  <div className="mt-2 flex items-center gap-1.5 opacity-75 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          title={`Đánh giá ${star} sao`}
                          onClick={async () => {
                            await rateAiAssistLog(log._id, star);
                            toast(`Đã đánh giá ${star} sao`);
                            refetchLogs();
                          }}
                          className={cn(
                            'p-0.5 transition-colors hover:text-warning',
                            (log.rating ?? 0) >= star ? 'text-warning' : 'text-muted-foreground',
                          )}
                        >
                          <Star className="h-3 w-3" />
                        </button>
                      ))}
                    </span>
                    <button
                      type="button"
                      title="Báo cáo"
                      onClick={() => setReportTarget(log._id)}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      <Flag className="h-3 w-3" /> Báo cáo
                    </button>
                    <button
                      type="button"
                      title="Xoá"
                      onClick={() => handleDeleteLog(log)}
                      className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-danger"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            <span>{filteredLogs.length} cuộc trò chuyện gần đây</span>
            <button
              type="button"
              onClick={() => refetchLogs()}
              className="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary"
            >
              <RefreshCw className={cn('h-3 w-3', logsFetching && 'animate-spin')} /> Làm mới
            </button>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClearAll}
        onOpenChange={setConfirmClearAll}
        title="Xoá toàn bộ lịch sử trò chuyện?"
        description="Toàn bộ lịch sử tương tác AI sẽ bị xoá khỏi danh sách và không thể khôi phục."
        confirmLabel={deletingAll ? 'Đang xoá…' : 'Xoá tất cả'}
        onConfirm={handleDeleteAllLogs}
      />

      <PromptDialog
        open={Boolean(reportTarget)}
        onOpenChange={(v) => {
          if (!v) setReportTarget(null);
        }}
        title="Báo cáo câu trả lời AI"
        label="Lý do báo cáo"
        placeholder="VD: Nội dung chưa chính xác hoặc không phù hợp"
        confirmLabel="Gửi báo cáo"
        onConfirm={async (reason) => {
          if (!reportTarget) return;
          await reportAiAssistLog(reportTarget, reason.trim() || 'Nội dung không phù hợp hoặc không chính xác');
          toast.success('Đã gửi báo cáo');
          setReportTarget(null);
          refetchLogs();
        }}
      />
    </AppShell>
  );
}

function PracticeCard({ text, options }: { text: string; options: { text: string; isCorrect?: boolean }[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const selectedIsCorrect = selected !== null ? Boolean(options[selected]?.isCorrect) : false;

  return (
    <div className="flex items-start gap-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Bot className="h-4 w-4" />
      </span>
      <div className="w-full max-w-md rounded-2xl border border-border bg-muted/20 p-3.5">
        <AiAnswer text={text} className="mb-2 text-sm font-medium text-foreground" />
        <div className="flex flex-col gap-1.5">
          {options.map((o, i) => (
            <label
              key={i}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-control border px-3 py-1.5 text-sm',
                checked && o.isCorrect
                  ? 'border-success bg-success-soft'
                  : checked && selected === i && !o.isCorrect
                    ? 'border-danger bg-danger-soft'
                    : selected === i
                      ? 'border-primary bg-primary-soft'
                      : 'border-border bg-card',
              )}
            >
              <input
                type="radio"
                name="practice-option"
                checked={selected === i}
                onChange={() => {
                  setSelected(i);
                  setChecked(false);
                }}
              />
              <AiAnswer text={o.text} className="text-sm" />
            </label>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          className="mt-2"
          disabled={selected === null}
          onClick={() => setChecked(true)}
        >
          Kiểm tra kết quả
        </Button>
        {checked && (
          <p className={cn('mt-2 text-xs font-medium', selectedIsCorrect ? 'text-success' : 'text-danger')}>
            {selectedIsCorrect ? 'Chính xác! Bạn đã chọn đúng đáp án.' : 'Chưa đúng — đáp án đúng đã được tô xanh.'}
          </p>
        )}
      </div>
    </div>
  );
}

function EssayForm({ pending, onSubmit }: { pending: boolean; onSubmit: (q: string, a: string) => void }) {
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  return (
    <div className="flex items-start gap-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Bot className="h-4 w-4" />
      </span>
      <div className="w-full max-w-md rounded-2xl border border-border bg-muted/20 p-3.5">
        <p className="mb-2 text-sm font-medium text-foreground">
          Dán đề bài và bài làm tự luận để mình nhận xét nhé:
        </p>
        <textarea
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Đề bài tự luận…"
          rows={2}
          className="mb-2 w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <textarea
          value={a}
          onChange={(e) => setA(e.target.value)}
          placeholder="Bài làm của bạn…"
          rows={3}
          className="w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button
          type="button"
          size="sm"
          className="mt-2"
          disabled={!q || !a || pending}
          onClick={() => onSubmit(q, a)}
        >
          {pending ? 'Đang nhận xét…' : 'Gửi cho AI nhận xét'}
        </Button>
      </div>
    </div>
  );
}
