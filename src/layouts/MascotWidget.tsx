import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Maximize2, Send, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAiChatStore } from '@/hooks/useAiChatStore';
import { useSubjectStore } from '@/hooks/useSubjectStore';
import { toApiError } from '@/services/apiError';
import { PATHS } from '@/routes/paths';
import { askAi, listAiAssistLogs } from '@/services/ai-assist';
import { Mascot } from '@/components/mascot/Mascot';

const AiAnswer = lazy(() => import('@/components/AiAnswer').then(({ AiAnswer }) => ({ default: AiAnswer })));

/** Cloudy, linh vật NaviLearn (bồng bềnh tại chỗ) trên mọi trang Student trừ trang AI đầy đủ —
 * bấm vào mở một khung chat nổi kiểu Messenger desktop (không rời trang), hoặc bấm "Mở trang đầy
 * đủ" để sang trang Trợ lý AI. Cloudy đổi sang biểu cảm "đang nghĩ" trong lúc chờ AI trả lời. */
export function MascotWidget() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const subjectId = useSubjectStore((state) => state.selectedSubjectId);
  const { messages, pushMessage, setMessages, hydrateFromLogs } = useAiChatStore();

  const { data: logsData } = useQuery({
    queryKey: ['ai-assist-logs', 'chat'],
    queryFn: () => listAiAssistLogs({ page: 1, limit: 50 }),
    enabled: open && messages.length === 0,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (logsData?.data?.length) {
      hydrateFromLogs(logsData.data);
    }
  }, [logsData, hydrateFromLogs]);

  const askMutation = useMutation({
    mutationFn: ({ question }: { question: string; localMessageId: string }) =>
      askAi({ question, subjectId: subjectId ?? undefined }),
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
        logId: res.logId,
      });
      void queryClient.invalidateQueries({ queryKey: ['ai-assist-logs'] });
    },
    onError: (err) => {
      toast.error(toApiError(err).message || 'Cloudy chưa trả lời được, thử lại sau.');
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, askMutation.isPending]);

  function send() {
    const q = question.trim();
    if (!q || askMutation.isPending) return;
    const localMessageId = crypto.randomUUID();
    pushMessage({ id: localMessageId, role: 'user', text: q });
    setQuestion('');
    askMutation.mutate({ question: q, localMessageId });
  }

  if (location.pathname === PATHS.student.aiAssist) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            // Kích thước & bố cục mô phỏng khung chat Messenger bản desktop: panel đứng, góc phải
            // dưới, header đậm + avatar + trạng thái, vùng tin nhắn cuộn, thanh nhập cố định đáy.
            className="fixed bottom-6 right-6 z-40 flex h-[520px] w-[360px] max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center gap-2.5 bg-primary px-4 py-3 text-primary-foreground">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90">
                <Mascot expression={askMutation.isPending ? 'thinking' : 'happy'} anim="none" size={30} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">Cloudy</p>
                <p className="truncate text-[11px] opacity-90">Trợ lý AI · Luôn sẵn sàng</p>
              </div>
              <button
                type="button"
                aria-label="Mở trang Trợ lý AI đầy đủ"
                className="rounded-full p-1.5 hover:bg-white/15"
                onClick={() => {
                  setOpen(false);
                  navigate(PATHS.student.aiAssist);
                }}
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Đóng khung chat"
                className="rounded-full p-1.5 hover:bg-white/15"
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Vùng tin nhắn */}
            <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto bg-muted/30 px-3 py-3">
              {messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground">
                  <Mascot expression="happy" anim="floating" size={56} />
                  <p className="text-sm">Hỏi Cloudy bất cứ điều gì về bài học nhé!</p>
                </div>
              )}
              {messages.map((m) => {
                if (m.role === 'ai-essay-form') return null;
                return (
                  <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                    <div
                      className={
                        m.role === 'user'
                          ? 'max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground'
                          : 'max-w-[85%] min-w-0 rounded-2xl rounded-bl-sm bg-card px-3 py-2 text-sm text-foreground shadow-sm'
                      }
                    >
                      {m.role === 'user' ? m.text : (
                        <Suspense fallback={<span className="whitespace-pre-wrap">{m.text}</span>}>
                          <AiAnswer text={m.text} />
                        </Suspense>
                      )}
                    </div>
                  </div>
                );
              })}
              {askMutation.isPending && (
                <div className="flex justify-start">
                  <p className="rounded-2xl rounded-bl-sm bg-card px-3 py-2 text-sm text-muted-foreground shadow-sm">
                    Cloudy đang nghĩ…
                  </p>
                </div>
              )}
            </div>

            {/* Thanh nhập */}
            <div className="flex items-center gap-2 border-t border-border bg-card p-2.5">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Nhập câu hỏi…"
                onKeyDown={(e) => e.key === 'Enter' && send()}
                className="h-9"
              />
              <Button type="button" size="icon" className="h-9 w-9 shrink-0" disabled={!question.trim() || askMutation.isPending} onClick={send}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label="Cloudy — Trợ lý AI"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.9, rotate: -6 }}
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-white/90 shadow-card ring-1 ring-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        style={{ display: open ? 'none' : 'flex' }}
      >
        <Mascot expression={askMutation.isPending ? 'thinking' : 'happy'} anim="floating" size={44} />
      </motion.button>
    </>
  );
}
