import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { useSubjectStore } from '@/hooks/useSubjectStore';
import { getKnowledgeTree } from '@/services/knowledge';
import { listStudentDocuments, updateStudentDocument, uploadStudentDocument } from '@/services/student-document';
import type { StudentDocument } from '@/services/student-document/types';
import { listAllStudentSubjects } from '@/services/student-subject/student-subject.api';
import type { StudentSubject } from '@/services/student-subject/types';
import MyDocuments from './MyDocuments';

vi.mock('@/layouts/AppShell', () => ({ AppShell: ({ children }: PropsWithChildren) => <>{children}</> }));
vi.mock('@/services/student-document', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/services/student-document')>(),
  listStudentDocuments: vi.fn(),
  updateStudentDocument: vi.fn(),
  uploadStudentDocument: vi.fn(),
}));
vi.mock('@/services/knowledge', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/services/knowledge')>(),
  getKnowledgeTree: vi.fn(),
}));
vi.mock('@/services/student-subject/student-subject.api', () => ({ listAllStudentSubjects: vi.fn() }));

const course: StudentSubject = {
  _id: 'personal-course',
  owner: 'student',
  concept: { _id: 'selected-catalog-subject', name: 'Giải tích' },
  pinned: false,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<MemoryRouter><QueryClientProvider client={client}><MyDocuments /></QueryClientProvider></MemoryRouter>);
}

describe('My Documents course scope', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useSubjectStore.getState().setSelectedSubjectId('selected-catalog-subject');
    vi.mocked(listStudentDocuments).mockResolvedValue({ success: true, data: [], message: 'OK' });
  });

  afterEach(() => {
    cleanup();
    useSubjectStore.getState().reset();
  });

  it('waits for the remembered course before querying documents or offering CSV export', async () => {
    let finish!: (courses: StudentSubject[]) => void;
    vi.mocked(listAllStudentSubjects).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    renderPage();

    expect(screen.getByRole('status').textContent).toMatch(/Đang tải môn học/);
    expect(screen.queryByRole('button', { name: /Xuất dữ liệu/ })).toBeNull();
    expect(vi.mocked(listStudentDocuments)).not.toHaveBeenCalled();

    await act(async () => finish([course]));

    await waitFor(() => expect(vi.mocked(listStudentDocuments)).toHaveBeenCalledTimes(1));
    expect(vi.mocked(listStudentDocuments)).toHaveBeenCalledWith(expect.objectContaining({ studentSubject: 'personal-course' }));
  });

  it('holds the scope after a course request fails and loads documents on explicit retry', async () => {
    vi.mocked(listAllStudentSubjects).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([course]);
    renderPage();

    expect((await screen.findByRole('alert')).textContent).toMatch(/Không tải được môn học/);
    expect(vi.mocked(listAllStudentSubjects)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(listStudentDocuments)).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: 'Thử lại' })[0]);

    await waitFor(() => expect(vi.mocked(listStudentDocuments)).toHaveBeenCalledWith(expect.objectContaining({ studentSubject: 'personal-course' })));
  });

  it('uses the same ordered fields for document details, creation and editing', async () => {
    const record: StudentDocument = {
      _id: 'document-1', owner: 'student', title: 'Đề cương học kỳ', documentRole: 'SYLLABUS',
      originalName: 'de-cuong.pdf', fileUrl: '/uploads/de-cuong.pdf', mimeType: 'application/pdf', sizeBytes: 800,
      description: 'Ôn chương đầu', tags: ['ôn tập'], important: true, studentSubject: course._id, status: 'active',
      createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
    };
    vi.mocked(listAllStudentSubjects).mockResolvedValue([course]);
    vi.mocked(getKnowledgeTree).mockResolvedValue({
      subject: { id: course._id, title: 'Giải tích', conceptId: 'selected-catalog-subject' }, nodes: [],
    });
    vi.mocked(listStudentDocuments).mockResolvedValue({ success: true, data: [record], message: 'OK' });
    vi.mocked(updateStudentDocument).mockResolvedValue(record);
    vi.mocked(uploadStudentDocument).mockResolvedValue(record);
    renderPage();

    const labels = (dialog: HTMLElement) => [...dialog.querySelectorAll('form label > span:first-child')]
      .map((label) => label.textContent?.replace(/^\*\s*/, '').trim());
    const openRowAction = async (label: string) => {
      fireEvent.click(await screen.findByRole('button', { name: 'Thao tác' }));
      fireEvent.click(await screen.findByRole('button', { name: label }));
    };

    await openRowAction('Xem chi tiết');
    const view = await screen.findByRole('dialog', { name: 'Xem chi tiết tài liệu' });
    const expected = labels(view);
    expect(expected).toHaveLength(8);
    expect(within(view).getByText('Ôn chương đầu')).toBeTruthy();
    expect(within(view).queryByRole('textbox')).toBeNull();
    expect(within(view).getAllByRole('button').map((button) => button.textContent)).toEqual(['Đóng', 'Đóng']);
    fireEvent.click(within(view).getAllByRole('button', { name: 'Đóng' })[0]);

    await openRowAction('Chỉnh sửa');
    const edit = await screen.findByRole('dialog', { name: 'Chỉnh sửa tài liệu' });
    expect(labels(edit)).toEqual(expected);
    const title = within(edit).getByLabelText(/Tên tài liệu/) as HTMLInputElement;
    expect(title.value).toBe(record.title);
    fireEvent.change(title, { target: { value: 'Tên mới' } });
    const editImportant = within(edit).getByRole<HTMLInputElement>('checkbox', { name: 'Đánh dấu quan trọng' });
    expect(editImportant.checked).toBe(true);
    fireEvent.click(editImportant);
    fireEvent.click(within(edit).getByRole('button', { name: 'Lưu lại' }));
    await waitFor(() => expect(updateStudentDocument).toHaveBeenCalledWith(record._id, expect.objectContaining({
      title: 'Tên mới', studentSubject: undefined, tags: ['ôn tập'], important: false,
    })));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Tải lên' }));
    const create = await screen.findByRole('dialog', { name: 'Thêm mới tài liệu' });
    expect(labels(create)).toEqual(expected);
    const file = new File(['pdf'], 'tai-lieu-moi.pdf', { type: 'application/pdf' });
    fireEvent.change(within(create).getByLabelText(/Tệp tài liệu/), { target: { files: [file] } });
    fireEvent.click(within(create).getByRole('checkbox', { name: 'Đánh dấu quan trọng' }));
    fireEvent.click(within(create).getByRole('button', { name: 'Thêm mới' }));
    await waitFor(() => expect(uploadStudentDocument).toHaveBeenCalledWith(expect.objectContaining({
      file, title: 'tai-lieu-moi', studentSubject: course._id, important: true,
    })));
  });
});
