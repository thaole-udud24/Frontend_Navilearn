import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getCurrentAiConfig, setAiFeature, testCurrentAiConfig, updateCurrentAiConfig } from '@/services/ai-config';
import type { AiConfigTestResult, AiFeatureKey, AiServiceConfig } from '@/services/ai-config/types';
import { toApiError } from '@/services/apiError';

const FEATURE_LABELS: Record<AiFeatureKey, string> = {
  qa: 'Hỏi đáp',
  explain_wrong: 'Giải thích câu sai',
  practice_question: 'Câu hỏi luyện tập',
  essay_feedback: 'Nhận xét tự luận',
  generate_plan: 'Tạo lộ trình',
  generate_question: 'Tạo câu hỏi',
  generate_concept: 'Tạo khái niệm',
  generate_template: 'Tạo mẫu',
  knowledge_proposal: 'Đề xuất tri thức',
  doc_analysis: 'Phân tích và truy xuất tài liệu',
  grade_essay: 'Chấm tự luận',
};

function parseLimit(value: string, min: number, max: number, label: string): number | null {
  if (!value.trim()) return null;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${label} phải là số nguyên từ ${min} đến ${max}`);
  }
  return number;
}

export default function AiConfigAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const [config, setConfig] = useState<AiServiceConfig | null>(null);
  const [model, setModel] = useState('');
  const [promptLimit, setPromptLimit] = useState('');
  const [tokenLimit, setTokenLimit] = useState('');
  const [question, setQuestion] = useState('');
  const [testResult, setTestResult] = useState<AiConfigTestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const applyConfig = (next: AiServiceConfig) => {
    setConfig(next);
    setModel(next.model);
    setPromptLimit(next.limits.maxPromptChars?.toString() ?? '');
    setTokenLimit(next.limits.maxOutputTokensPerRequest?.toString() ?? '');
  };

  useEffect(() => {
    getCurrentAiConfig().then(applyConfig).catch((error) => {
      toast.error(toApiError(error).message || 'Không tải được cấu hình AI');
    }).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    if (!config || busy) return;
    try {
      const nextModel = model.trim();
      if (!/^[a-zA-Z0-9._-]{3,100}$/.test(nextModel)) throw new Error('Tên model không hợp lệ');
      const nextPrompt = parseLimit(promptLimit, 100, 100000, 'Giới hạn câu hỏi');
      const nextTokens = parseLimit(tokenLimit, 1, 8192, 'Giới hạn token');
      if (nextModel === config.model && nextPrompt === config.limits.maxPromptChars && nextTokens === config.limits.maxOutputTokensPerRequest) {
        toast.info('Không có thay đổi');
        return;
      }
      setBusy(true);
      const next = await updateCurrentAiConfig({
        model: nextModel,
        limits: { maxPromptChars: nextPrompt, maxOutputTokensPerRequest: nextTokens },
      });
      applyConfig(next);
      toast.success('Đã lưu cấu hình AI');
    } catch (error) {
      toast.error(toApiError(error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (feature: AiFeatureKey) => {
    if (!config || busy) return;
    setBusy(true);
    try {
      applyConfig(await setAiFeature(feature, !config.features[feature]));
      toast.success('Đã cập nhật tính năng AI');
    } catch (error) {
      toast.error(toApiError(error).message);
    } finally {
      setBusy(false);
    }
  };

  const runTest = async () => {
    if (busy) return;
    if (!question.trim() || question.trim().length > 2000) {
      toast.error('Nhập câu hỏi từ 1 đến 2000 ký tự');
      return;
    }
    setBusy(true);
    setTestResult(null);
    try {
      setTestResult(await testCurrentAiConfig(question.trim()));
    } catch (error) {
      toast.error(toApiError(error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell menu={adminMenu} title="Cấu hình dịch vụ AI" breadcrumb={['Trang chủ', 'Hệ thống', 'Dịch vụ AI']}
      userName={user?.fullName ?? ''} roleLabel="Quản trị viên" compactHeader area="admin"
      onLogout={() => { logout(); navigate(PATHS.login); }}>
      <h1 className="mb-1 text-xl font-bold text-foreground">Cấu hình dịch vụ AI</h1>
      {loading ? <p>Đang tải cấu hình…</p> : !config ? <p>Không tải được cấu hình. Hãy tải lại trang.</p> : <div className="flex flex-col gap-4">
        <Card>
          <h2 className="mb-3 font-semibold">Kết nối và giới hạn</h2>
          <p className="mb-3 text-sm text-muted-foreground">Nhà cung cấp: Gemini · Chế độ: {config.mode === 'live' ? 'Trực tiếp' : 'Mô phỏng'} · API key: {config.apiKeyConfigured ? 'Đã cấu hình' : 'Chưa cấu hình trên máy chủ'}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm">Model
              <Input value={model} onChange={(event) => setModel(event.target.value)} maxLength={100} />
            </label>
            <label className="flex flex-col gap-1 text-sm">Tối đa ký tự câu hỏi
              <Input type="number" min={100} max={100000} value={promptLimit} onChange={(event) => setPromptLimit(event.target.value)} placeholder="Không giới hạn" />
            </label>
            <label className="flex flex-col gap-1 text-sm">Tối đa token mỗi phản hồi
              <Input type="number" min={1} max={8192} value={tokenLimit} onChange={(event) => setTokenLimit(event.target.value)} placeholder="Không giới hạn" />
            </label>
          </div>
          <p className="my-3 text-xs text-muted-foreground">Để trống giới hạn nếu muốn dùng giá trị mặc định. Số lượt mỗi sinh viên mỗi ngày hiện chưa được máy chủ hỗ trợ cấu hình.</p>
          <Button type="button" disabled={busy} onClick={save}>Lưu cấu hình</Button>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Tính năng AI</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(FEATURE_LABELS) as AiFeatureKey[]).map((feature) => <label key={feature} className="flex items-center justify-between rounded border border-border px-3 py-2 text-sm">
              {FEATURE_LABELS[feature]}
              <input type="checkbox" checked={config.features[feature]} disabled={busy} onChange={() => toggle(feature)} aria-label={FEATURE_LABELS[feature]} />
            </label>)}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Thử hỏi đáp</h2>
          <label className="flex flex-col gap-1 text-sm">Câu hỏi thử
            <Input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={2000} placeholder="Nhập một câu hỏi để kiểm tra dịch vụ" />
          </label>
          <Button type="button" className="mt-3" disabled={busy || !config.apiKeyConfigured || !config.features.qa} onClick={runTest}>Chạy thử</Button>
          {!config.apiKeyConfigured && <p className="mt-2 text-xs text-muted-foreground">Cần cấu hình GEMINI_API_KEY trên máy chủ để chạy thử.</p>}
          {testResult && <div className="mt-3 rounded border border-border p-3 text-sm">
            <p className="whitespace-pre-wrap">{testResult.answer}</p>
            <p className="mt-2 text-xs text-muted-foreground">{testResult.model} · {testResult.latencyMs} ms</p>
          </div>}
        </Card>
      </div>}
    </AppShell>
  );
}
