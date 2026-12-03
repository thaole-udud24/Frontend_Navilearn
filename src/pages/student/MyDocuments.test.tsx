import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { useSubjectStore } from '@/hooks/useSubjectStore';
import { listStudentDocuments } from '@/services/student-document';
import { listAllStudentSubjects } from '@/services/student-subject/student-subject.api';
import type { StudentSubject } from '@/services/student-subject/types';
import MyDocuments from './MyDocuments';

vi.mock('@/layouts/AppShell', () => ({ AppShell: ({ children }: PropsWithChildren) => <>{children}</> }));
vi.mock('@/services/student-document', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/services/student-document')>(),
  listStudentDocuments: vi.fn(),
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

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

    await waitFor(() => expect(vi.mocked(listStudentDocuments)).toHaveBeenCalledWith(expect.objectContaining({ studentSubject: 'personal-course' })));
  });
});
