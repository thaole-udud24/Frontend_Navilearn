import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { BusinessRuleDialog } from './BusinessRuleDialog';
import type { BusinessRule } from '@/services/business-rule/types';

const { createBusinessRule, updateBusinessRule } = vi.hoisted(() => ({
  createBusinessRule: vi.fn(),
  updateBusinessRule: vi.fn(),
}));

vi.mock('@/services/business-rule', () => ({ createBusinessRule, updateBusinessRule }));

const rule: BusinessRule = {
  _id: 'rule-1',
  ruleCode: 'BR-TEST',
  name: 'Quy tắc thử',
  category: 'PLANNING',
  value: { limit: 5 },
  defaultValue: { limit: 3 },
  unit: 'lần',
  description: 'Mô tả thử',
  isActive: true,
  history: [],
  createdAt: '',
  updatedAt: '',
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('keeps the same record fields and standardized actions in every mode', async () => {
  const labels = [
    'Mã quy tắc',
    'Tên quy tắc',
    'Danh mục',
    'Đơn vị',
    'Giá trị',
    'Giá trị mặc định',
    'Mô tả',
    'Trạng thái',
    'Lý do thay đổi',
  ];
  for (const mode of ['view', 'create', 'edit'] as const) {
    const { unmount } = render(
      <BusinessRuleDialog
        mode={mode}
        rule={mode === 'create' ? null : rule}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    for (const label of labels) expect(screen.getAllByText(new RegExp(label)).length).toBeGreaterThan(0);
    const orderedLabels = Array.from(screen.getByRole('dialog').querySelectorAll('label > span')).map(
      (element) => element.textContent?.replace(/^\*\s*/, '').trim(),
    );
    expect(orderedLabels).toEqual(labels);
    expect(
      screen.getByRole('heading', { name:
        `${mode === 'view' ? 'Xem chi tiết' : mode === 'create' ? 'Thêm mới' : 'Chỉnh sửa'} Quy tắc nghiệp vụ`,
      }),
    ).toBeTruthy();
    expect(screen.getAllByRole('button', { name: mode === 'view' ? 'Đóng' : 'Hủy' }).length).toBeGreaterThan(
      0,
    );
    if (mode !== 'view')
      expect(screen.getByRole('button', { name: mode === 'create' ? 'Thêm mới' : 'Lưu lại' })).toBeTruthy();
    unmount();
  }
});

it('loads the selected rule and saves editable fields without changing its immutable identity', async () => {
  updateBusinessRule.mockResolvedValue(rule);
  render(<BusinessRuleDialog mode="edit" rule={rule} onClose={vi.fn()} onSaved={vi.fn()} />);
  const code = screen.getByDisplayValue('BR-TEST') as HTMLInputElement;
  const name = screen.getByDisplayValue('Quy tắc thử') as HTMLInputElement;
  expect(code.disabled).toBe(true);
  expect(name.disabled).toBe(false);
  fireEvent.change(name, { target: { value: 'Quy tắc mới' } });
  fireEvent.change(screen.getByLabelText(/Lý do thay đổi/), { target: { value: 'Điều chỉnh' } });
  fireEvent.click(screen.getByRole('button', { name: 'Lưu lại' }));
  await waitFor(() =>
    expect(updateBusinessRule).toHaveBeenCalledWith(
      'rule-1',
      expect.objectContaining({
        name: 'Quy tắc mới',
        value: { limit: 5 },
        reason: 'Điều chỉnh',
      }),
    ),
  );
});

it('creates a rule with the entered value as its initial default', async () => {
  createBusinessRule.mockResolvedValue(rule);
  render(<BusinessRuleDialog mode="create" rule={null} onClose={vi.fn()} onSaved={vi.fn()} />);
  fireEvent.change(screen.getByLabelText(/Mã quy tắc/), { target: { value: 'br-new' } });
  fireEvent.change(screen.getByLabelText(/Tên quy tắc/), { target: { value: 'Quy tắc mới' } });
  fireEvent.change(screen.getByLabelText(/^\* Giá trị$/), { target: { value: '{"limit":7}' } });
  fireEvent.click(screen.getByRole('button', { name: 'Thêm mới' }));
  await waitFor(() => expect(createBusinessRule).toHaveBeenCalledWith(expect.objectContaining({
    ruleCode: 'BR-NEW', name: 'Quy tắc mới', value: { limit: 7 }, defaultValue: { limit: 7 },
  })));
});

it('renders view mode as read only', async () => {
  render(<BusinessRuleDialog mode="view" rule={rule} onClose={vi.fn()} onSaved={vi.fn()} />);
  await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
  expect((screen.getByDisplayValue('Quy tắc thử') as HTMLInputElement).disabled).toBe(true);
  expect((screen.getByDisplayValue('BR-TEST') as HTMLInputElement).disabled).toBe(true);
  expect(screen.queryByRole('button', { name: 'Lưu lại' })).toBeNull();
});
