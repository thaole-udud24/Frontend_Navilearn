import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Concept } from '@/services/knowledge/types';
import { ConceptRecordDialog, type ConceptDialogTarget } from './ConceptRecordDialog';

const api = vi.hoisted(() => ({ getConcept: vi.fn(), createConcept: vi.fn(), updateConcept: vi.fn() }));
vi.mock('@/services/knowledge', () => api);
vi.mock('@/components/ConceptSelect', () => ({
  ConceptSelect: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <input value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}));

const record: Concept = {
  _id: 'concept-1', owner: 'admin-1', name: 'Giới hạn', description: 'Dữ liệu đã lưu', order: 7,
  status: 'archived', parentConcept: { _id: 'parent-1', name: 'Giải tích' },
  prerequisites: [{ _id: 'prerequisite-1', name: 'Số thực' }],
  related: [{ _id: 'related-1', name: 'Liên tục' }],
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-02T00:00:00Z',
};

const labels = ['Tên kiến thức', 'Mô tả', 'Kiến thức cha', 'Kiến thức tiên quyết', 'Kiến thức liên quan', 'Thứ tự', 'Trạng thái', 'Tạo lúc'];

function open(target: ConceptDialogTarget) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ConceptRecordDialog target={target} onClose={vi.fn()} onSaved={vi.fn()} />
    </QueryClientProvider>,
  );
}

function checkFieldOrder(dialog: ReturnType<typeof within>) {
  const elements = labels.map((label) => dialog.getByText(label, { exact: true }));
  elements.slice(1).forEach((element, index) => {
    expect(elements[index].compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
}

afterEach(() => { cleanup(); vi.resetAllMocks(); });

it('uses the same field order and record data with the correct controls in each mode', async () => {
  api.getConcept.mockResolvedValue(record);
  api.createConcept.mockResolvedValue(record);
  api.updateConcept.mockResolvedValue(record);

  const inspected = open({ mode: 'view', conceptId: record._id });
  const view = within(screen.getByRole('dialog', { name: 'Xem chi tiết kiến thức' }));
  expect(await view.findByText('Dữ liệu đã lưu')).toBeTruthy();
  expect(view.getByText('Số thực')).toBeTruthy();
  expect(view.getByText('Liên tục')).toBeTruthy();
  expect(view.queryAllByRole('textbox')).toHaveLength(0);
  expect(view.getAllByRole('button').map((button) => button.textContent)).toEqual(['Đóng', 'Đóng']);
  checkFieldOrder(view);
  inspected.unmount();

  const modified = open({ mode: 'edit', conceptId: record._id });
  const edit = within(screen.getByRole('dialog', { name: 'Chỉnh sửa kiến thức' }));
  const description = await edit.findByRole('textbox', { name: 'Mô tả' }) as HTMLInputElement;
  expect(description.value).toBe(record.description);
  checkFieldOrder(edit);
  expect(edit.getByRole('button', { name: 'Hủy' })).toBeTruthy();
  fireEvent.change(description, { target: { value: 'Nội dung mới' } });
  fireEvent.click(edit.getByRole('button', { name: 'Lưu lại' }));
  await waitFor(() => expect(api.updateConcept).toHaveBeenCalledWith(record._id, {
    name: 'Giới hạn', description: 'Nội dung mới', parentConcept: 'parent-1',
    prerequisites: ['prerequisite-1'], related: ['related-1'],
  }));
  modified.unmount();

  open({ mode: 'create', parent: record });
  const create = within(screen.getByRole('dialog', { name: 'Thêm mới kiến thức' }));
  checkFieldOrder(create);
  expect(create.getByRole('button', { name: 'Hủy' })).toBeTruthy();
  fireEvent.change(create.getByRole('textbox', { name: /Tên kiến thức/ }), { target: { value: 'Chương con' } });
  fireEvent.click(create.getByRole('button', { name: 'Thêm mới' }));
  await waitFor(() => expect(api.createConcept).toHaveBeenCalledWith({
    name: 'Chương con', description: undefined, parentConcept: record._id, prerequisites: [], related: [],
  }));
  expect(api.getConcept.mock.calls).toEqual([[record._id], [record._id]]);
});
