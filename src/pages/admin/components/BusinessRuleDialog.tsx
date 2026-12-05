import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { RecordFormDialog, type RecordDialogMode } from '@/components/RecordFormDialog';
import { FormField } from '@/components/DialogForm';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { describeApiError } from '@/services/apiError';
import { createBusinessRule, updateBusinessRule } from '@/services/business-rule';
import type { BusinessRule, RuleCategory } from '@/services/business-rule/types';
import { CATEGORY_LABEL, formatRuleValue } from './businessRuleDialogConfig';

type RuleForm = {
  ruleCode: string;
  name: string;
  category: RuleCategory;
  value: string;
  defaultValue: string;
  unit: string;
  description: string;
  isActive: boolean;
};

const blankForm = (): RuleForm => ({
  ruleCode: '',
  name: '',
  category: 'GENERAL',
  value: '',
  defaultValue: '',
  unit: '',
  description: '',
  isActive: true,
});

function parseRuleValue(raw: string): unknown {
  const value = raw.trim();
  if (value.startsWith('{') || value.startsWith('[')) return JSON.parse(value);
  if (value && !Number.isNaN(Number(value))) return Number(value);
  return raw;
}

function RuleFields({
  mode,
  form,
  setForm,
  reason,
  setReason,
}: {
  mode: RecordDialogMode;
  form: RuleForm;
  setForm: (value: RuleForm) => void;
  reason: string;
  setReason: (value: string) => void;
}) {
  const view = mode === 'view';
  const immutable = mode !== 'create';
  const update = (key: keyof RuleForm, value: string | boolean) => setForm({ ...form, [key]: value });

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField label="Mã quy tắc" required>
        <Input
          value={form.ruleCode}
          onChange={(e) => update('ruleCode', e.target.value)}
          disabled={immutable}
          maxLength={50}
          placeholder="Nhập mã quy tắc"
          className="font-mono"
        />
      </FormField>
      <FormField label="Tên quy tắc" required>
        <Input
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          disabled={view}
          maxLength={250}
          placeholder="Nhập tên quy tắc"
        />
      </FormField>
      <FormField label="Danh mục">
        <Select
          value={form.category}
          onValueChange={(value) => update('category', value)}
          disabled={immutable}
        >
          <SelectTrigger>
            <SelectValue placeholder="Chọn danh mục" />
          </SelectTrigger>
          <SelectContent className="tw-scope">
            {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <FormField label="Đơn vị">
        <Input
          value={form.unit}
          onChange={(e) => update('unit', e.target.value)}
          disabled={view}
          maxLength={20}
          placeholder="Nhập đơn vị"
        />
      </FormField>
      <FormField label="Giá trị" required className="sm:col-span-2">
        <textarea
          value={form.value}
          onChange={(e) => update('value', e.target.value)}
          disabled={view}
          rows={4}
          placeholder="Nhập giá trị"
          className="w-full resize-y rounded-control border border-input bg-card px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        />
      </FormField>
      <FormField label="Giá trị mặc định" className="sm:col-span-2">
        <textarea
          value={mode === 'create' ? form.value : form.defaultValue}
          disabled
          rows={3}
          className="w-full resize-y rounded-control border border-input bg-card px-3 py-2 font-mono text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        />
      </FormField>
      <FormField label="Mô tả" className="sm:col-span-2">
        <Input
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
          disabled={view}
          maxLength={2000}
          placeholder="Nhập mô tả"
        />
      </FormField>
      <FormField label="Trạng thái">
        <Select
          value={form.isActive ? 'active' : 'inactive'}
          onValueChange={(value) => update('isActive', value === 'active')}
          disabled={view}
        >
          <SelectTrigger>
            <SelectValue placeholder="Chọn trạng thái" />
          </SelectTrigger>
          <SelectContent className="tw-scope">
            <SelectItem value="active">Đang áp dụng</SelectItem>
            <SelectItem value="inactive">Ngừng áp dụng</SelectItem>
          </SelectContent>
        </Select>
      </FormField>
      <FormField label="Lý do thay đổi" required={mode === 'edit'}>
        <Input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={mode !== 'edit'}
          maxLength={500}
          placeholder="Nhập lý do thay đổi"
        />
      </FormField>
    </div>
  );
}

export function BusinessRuleDialog({
  mode,
  rule,
  onClose,
  onSaved,
}: {
  mode: RecordDialogMode;
  rule: BusinessRule | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<RuleForm>(blankForm);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const open = mode === 'create' || !!rule;

  useEffect(() => {
    setForm(
      rule
        ? {
            ruleCode: rule.ruleCode,
            name: rule.name,
            category: rule.category,
            value: formatRuleValue(rule.value),
            defaultValue: formatRuleValue(rule.defaultValue),
            unit: rule.unit ?? '',
            description: rule.description ?? '',
            isActive: rule.isActive,
          }
        : blankForm(),
    );
    setReason(mode === 'view' && rule?.history?.length ? rule.history[rule.history.length - 1].reason : '');
  }, [rule, mode]);

  const valid = form.ruleCode.trim().length >= 2 && !!form.name.trim() && !!form.value.trim()
    && (mode !== 'edit' || !!reason.trim());

  const submit = async () => {
    if (mode === 'create' && form.ruleCode.trim().length < 2) {
      toast.error('Mã quy tắc phải có ít nhất 2 ký tự');
      return;
    }
    if (!form.ruleCode.trim() || !form.name.trim() || !form.value.trim()) {
      toast.error('Cần nhập mã quy tắc, tên và giá trị');
      return;
    }
    if (mode === 'edit' && !reason.trim()) {
      toast.error('Vui lòng nhập lý do thay đổi quy tắc');
      return;
    }
    let value: unknown;
    try {
      value = parseRuleValue(form.value);
    } catch {
      toast.error('Giá trị nhập vào không đúng định dạng JSON/Số');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'create') {
        await createBusinessRule({
          ruleCode: form.ruleCode.trim().toUpperCase(),
          name: form.name.trim(),
          category: form.category,
          value,
          defaultValue: value,
          unit: form.unit.trim(),
          description: form.description.trim(),
          isActive: form.isActive,
        });
        toast.success('Thêm quy tắc thành công');
      } else if (rule) {
        await updateBusinessRule(rule._id, {
          name: form.name.trim(),
          value,
          unit: form.unit.trim(),
          description: form.description.trim(),
          reason: reason.trim(),
          isActive: form.isActive,
        });
        toast.success('Cập nhật quy tắc thành công');
      }
      onSaved();
      onClose();
    } catch (error) {
      toast.error(describeApiError(error, 'Lưu quy tắc thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <RecordFormDialog
      onClose={onClose}
      mode={mode}
      entityName="Quy tắc nghiệp vụ"
      onSubmit={submit}
      submitting={submitting}
      disabled={!valid}
    >
      <RuleFields mode={mode} form={form} setForm={setForm} reason={reason} setReason={setReason} />
    </RecordFormDialog>
  );
}
