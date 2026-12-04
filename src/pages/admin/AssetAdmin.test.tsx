import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

import type { RowAction } from '@/components/DataTablePage/types';
import type { Asset } from '@/services/asset/types';
import AssetAdmin from './AssetAdmin';

const { updateAsset } = vi.hoisted(() => ({ updateAsset: vi.fn() }));
vi.mock('@/services/asset', () => ({
  listAssets: vi.fn(), updateAsset, uploadAsset: vi.fn(), removeAsset: vi.fn(), importAssets: vi.fn(),
}));
vi.mock('@/layouts/AppShell', () => ({ AppShell: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('@/components/ConceptSelect', () => ({ ConceptSelect: ({ value }: { value: string }) => <input value={value} readOnly /> }));
vi.mock('@/components/DataTablePage', () => ({
  ClampLine: () => null,
  DataTablePage: ({ rowActions }: { rowActions: RowAction<Asset>[] }) => (
    <div>{[asset('A'), asset('B')].map((row) => (
      <div key={row._id}>{rowActions.filter(({ key }) => key === 'view' || key === 'edit').map((action) => (
        <button key={action.key} type="button" onClick={() => action.onSelect(row)}>{action.label} {row._id}</button>
      ))}</div>
    ))}</div>
  ),
}));

function asset(id: string): Asset {
  return {
    _id: id, title: `Tài liệu ${id}`, concept: { _id: 'math', name: 'Giải tích' }, assetType: 'document',
    documentRole: 'SYLLABUS', fileUrl: `/uploads/${id}.pdf`, originalName: `${id}.pdf`,
    mimeType: 'application/pdf', sizeBytes: 256, description: `Mô tả ${id}`, tags: ['ôn thi'], important: true,
    studentVisible: false, processingStatus: 'processed', status: 'active',
    createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  };
}

function fields(dialog: HTMLElement) {
  return Array.from(dialog.querySelectorAll('form label > span:first-child')).map((label) =>
    label.textContent?.replace(/^\*\s*/, '').trim(),
  );
}

afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

it('keeps the same ordered fields in all three modes and initializes edit from the chosen asset', async () => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  updateAsset.mockResolvedValue(asset('B'));
  render(<MemoryRouter><QueryClientProvider client={new QueryClient()}><AssetAdmin /></QueryClientProvider></MemoryRouter>);

  fireEvent.click(screen.getByRole('button', { name: 'Tải lên' }));
  const create = await screen.findByRole('dialog', { name: 'Thêm mới tài liệu nguồn' });
  const createFields = fields(create);
  expect(createFields).toEqual([
    'Tệp tài liệu', 'Tên tài liệu', 'Loại tài liệu', 'Môn học', 'Tài liệu quan trọng', 'Xuất bản cho sinh viên', 'Mô tả', 'Thẻ',
    'Dung lượng', 'Trạng thái xử lý', 'Ngày tải lên', 'Cập nhật lần cuối',
  ]);
  fireEvent.click(within(create).getByRole('button', { name: 'Hủy' }));

  fireEvent.click(screen.getByRole('button', { name: 'Xem chi tiết A' }));
  const view = await screen.findByRole('dialog', { name: 'Xem chi tiết tài liệu nguồn' });
  expect(fields(view)).toEqual(createFields);
  expect(within(view).getByText('A.pdf')).toBeTruthy();
  expect(within(view).getByText('Giải tích')).toBeTruthy();
  expect(within(view).getByText('Đã xử lý')).toBeTruthy();
  expect(within(view).getAllByRole('button').map((button) => button.textContent)).toEqual(['Đóng', 'Đóng']);
  fireEvent.click(within(view).getAllByRole('button', { name: 'Đóng' })[0]);

  fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa A' }));
  const firstEdit = await screen.findByRole('dialog', { name: 'Chỉnh sửa tài liệu nguồn' });
  expect(fields(firstEdit)).toEqual(createFields);
  expect((within(firstEdit).getByRole('textbox', { name: /Tên tài liệu/ }) as HTMLInputElement).value).toBe('Tài liệu A');
  fireEvent.change(within(firstEdit).getByRole('textbox', { name: /Tên tài liệu/ }), { target: { value: 'Thay đổi chưa lưu' } });
  fireEvent.click(within(firstEdit).getByRole('button', { name: 'Hủy' }));

  fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa B' }));
  const secondEdit = await screen.findByRole('dialog', { name: 'Chỉnh sửa tài liệu nguồn' });
  expect((within(secondEdit).getByRole('textbox', { name: /Tên tài liệu/ }) as HTMLInputElement).value).toBe('Tài liệu B');
  expect(within(secondEdit).getByText('B.pdf')).toBeTruthy();
  fireEvent.click(within(secondEdit).getByRole('button', { name: 'Lưu lại' }));

  await waitFor(() => expect(updateAsset).toHaveBeenCalledWith('B', {
    title: 'Tài liệu B', concept: 'math', documentRole: 'SYLLABUS', description: 'Mô tả B',
    tags: ['ôn thi'], important: true, studentVisible: false,
  }));
});
