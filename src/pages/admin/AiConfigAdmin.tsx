import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Bot, CheckCircle2, KeyRound, Send, Sparkles } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/DialogForm';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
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
      if (!/^[a-zA-Z0-9._-]{3,100}$/.test(nextModel))
        throw new Error('Tên model chỉ gồm chữ, số, dấu chấm, gạch dưới, gạch ngang và dài 3 đến 100 ký tự');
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
      toast.success('Cập nhật cấu hình AI thành công');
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
      const nextEnabled = !config.features[feature];
      applyConfig(await setAiFeature(feature, nextEnabled));
      toast.success(`Đã ${nextEnabled ? 'bật' : 'tắt'} tính năng ${FEATURE_LABELS[feature]}`);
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

  const enabledFeatureCount = config
    ? (Object.keys(FEATURE_LABELS) as AiFeatureKey[]).filter((k) => config.features[k]).length
    : 0;

  return (
    <AppShell
      menu={adminMenu}
      title="Cấu hình dịch vụ AI"
      breadcrumb={['Trang chủ', 'Hệ thống', 'Cấu hình hệ thống', 'Dịch vụ AI']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-foreground">Cấu hình dịch vụ AI</h1>
        <p className="text-sm text-muted-foreground">
          Quản lý mô hình Gemini, giới hạn token/câu hỏi, bật tắt từng tính năng AI và kiểm tra kết nối trực tiếp.
        </p>
      </div>

      {loading ? (
        <Card className="p-6 text-sm text-muted-foreground">Đang tải cấu hình…</Card>
      ) : !config ? (
        <Card className="p-6 text-sm text-danger">Không tải được cấu hình. Hãy tải lại trang.</Card>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              icon={Sparkles}
              label="Tính năng đang bật"
              value={enabledFeatureCount}
              suffix={`/${Object.keys(FEATURE_LABELS).length}`}
              tone="blue"
            />
            <StatCard
              icon={Bot}
              label="Giới hạn ký tự câu hỏi"
              value={config.limits.maxPromptChars ?? 0}
              suffix={config.limits.maxPromptChars ? ' ký tự' : ' (Mặc định)'}
              tone="mint"
            />
            <StatCard
              icon={KeyRound}
              label="Giới hạn token phản hồi"
              value={config.limits.maxOutputTokensPerRequest ?? 0}
              suffix={config.limits.maxOutputTokensPerRequest ? ' token' : ' (Mặc định)'}
              tone="amber"
            />
          </div>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">Kết nối và giới hạn</h2>
                <p className="text-xs text-muted-foreground">Nhà cung cấp: Gemini</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant={config.mode === 'live' ? 'success' : 'neutral'}>
                  Chế độ: {config.mode === 'live' ? 'Trực tiếp' : 'Mô phỏng'}
                </StatusBadge>
                <StatusBadge variant={config.apiKeyConfigured ? 'success' : 'warning'}>
                  API key: {config.apiKeyConfigured ? 'Đã cấu hình' : 'Chưa cấu hình'}
                </StatusBadge>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Model">
                <Input value={model} onChange={(event) => setModel(event.target.value)} maxLength={100} />
              </FormField>
              <FormField label="Tối đa ký tự câu hỏi">
                <Input
                  type="number"
                  min={100}
                  max={100000}
                  value={promptLimit}
                  onChange={(event) => setPromptLimit(event.target.value)}
                  placeholder="Không giới hạn"
                />
              </FormField>
              <FormField label="Tối đa token mỗi phản hồi">
                <Input
                  type="number"
                  min={1}
                  max={8192}
                  value={tokenLimit}
                  onChange={(event) => setTokenLimit(event.target.value)}
                  placeholder="Không giới hạn"
                />
              </FormField>
            </div>
            <p className="my-3 text-xs text-muted-foreground">
              Để trống giới hạn nếu muốn dùng giá trị mặc định. Số lượt mỗi sinh viên mỗi ngày hiện chưa được máy chủ hỗ trợ cấu hình.
            </p>
            <Button type="button" disabled={busy} onClick={save}>
              <CheckCircle2 className="h-4 w-4" /> Lưu cấu hình
            </Button>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold text-foreground">Tính năng AI</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(FEATURE_LABELS) as AiFeatureKey[]).map((feature) => {
                const enabled = config.features[feature];
                return (
                  <label
                    key={feature}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-control border border-border bg-muted/20 px-3.5 py-2.5 text-sm transition-colors hover:bg-muted/40"
                  >
                    <span className="font-medium text-foreground">{FEATURE_LABELS[feature]}</span>
                    <Checkbox
                      checked={enabled}
                      disabled={busy}
                      onCheckedChange={() => toggle(feature)}
                      aria-label={FEATURE_LABELS[feature]}
                    />
                  </label>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold text-foreground">Thử hỏi đáp</h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <FormField label="Câu hỏi thử" className="flex-1">
                <Input
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  maxLength={2000}
                  placeholder="Nhập một câu hỏi để kiểm tra dịch vụ"
                />
              </FormField>
              <Button
                type="button"
                disabled={busy || !config.apiKeyConfigured || !config.features.qa}
                onClick={runTest}
              >
                <Send className="h-4 w-4" /> Chạy thử
              </Button>
            </div>
            {!config.apiKeyConfigured && (
              <p className="mt-2 text-xs text-muted-foreground">
                Cần cấu hình GEMINI_API_KEY trên máy chủ để chạy thử.
              </p>
            )}
            {testResult && (
              <div className="mt-4 rounded-control border border-border bg-muted/30 p-3.5 text-sm">
                <p className="whitespace-pre-wrap text-foreground">{testResult.answer}</p>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <StatusBadge variant="info">{testResult.model}</StatusBadge>
                  <span>{testResult.latencyMs} ms</span>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </AppShell>
  );
}
