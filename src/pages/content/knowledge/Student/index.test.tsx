import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import type { KnowledgeNode } from '@/services/knowledge/types';

// Radix components expect a few browser APIs jsdom lacks.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView = () => {};
Element.prototype.hasPointerCapture = () => false;
Element.prototype.releasePointerCapture = () => {};

const node = (id: string, name: string, extra: Partial<KnowledgeNode> = {}): KnowledgeNode => ({
  id,
  subject: 'course-1',
  parentNode: null,
  level: 'concept',
  name,
  description: '',
  order: 0,
  status: 'active',
  examFocus: false,
  prerequisites: [],
  source: 'manual',
  noteCount: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...extra,
});

const NODES: KnowledgeNode[] = [
  node('c1', 'Giới hạn', { level: 'chapter' }),
  node('t1', 'Giới hạn hàm số', { level: 'topic', parentNode: 'c1' }),
  node('k1', 'Giới hạn một phía', { parentNode: 't1' }),
  node('k2', 'Liên tục', { parentNode: 't1', prerequisites: ['k1'], examFocus: true }),
];

const api = vi.hoisted(() => ({
  getKnowledgeTree: vi.fn(),
  searchKnowledgeNodes: vi.fn(),
  createKnowledgeNode: vi.fn(),
  updateKnowledgeNode: vi.fn(),
  applyKnowledgeTemplate: vi.fn(),
  listConceptNotes: vi.fn(),
  createConceptNote: vi.fn(),
  updateConceptNote: vi.fn(),
  listStudentSubjects: vi.fn(),
}));

vi.mock('@/services/student-subject', () => ({ listStudentSubjects: api.listStudentSubjects }));
vi.mock('@/services/knowledge', async () => {
  const actual = await vi.importActual<typeof import('@/services/knowledge')>('@/services/knowledge');
  return {
    ...actual,
    getKnowledgeTree: api.getKnowledgeTree,
    searchKnowledgeNodes: api.searchKnowledgeNodes,
    createKnowledgeNode: api.createKnowledgeNode,
    updateKnowledgeNode: api.updateKnowledgeNode,
    applyKnowledgeTemplate: api.applyKnowledgeTemplate,
    listConceptNotes: api.listConceptNotes,
    createConceptNote: api.createConceptNote,
    updateConceptNote: api.updateConceptNote,
  };
});

import StudentKnowledgeStructurePage from './index';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <StudentKnowledgeStructurePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('StudentKnowledgeStructurePage', () => {
  beforeEach(() => {
    api.listStudentSubjects.mockResolvedValue({
      data: [{ _id: 'course-1', customTitle: 'Giải tích 1', concept: null, pinned: false, displayOrder: 0 }],
    });
    api.getKnowledgeTree.mockResolvedValue({
      subject: { id: 'course-1', title: 'Giải tích 1', conceptId: null },
      nodes: NODES,
    });
    api.listConceptNotes.mockResolvedValue([]);
    api.searchKnowledgeNodes.mockResolvedValue([]);
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows the course structure as a tree', async () => {
    renderPage();
    const tree = await screen.findByRole('tree', { name: 'Cấu trúc kiến thức' });
    expect(within(tree).getByText('Giới hạn')).toBeTruthy();
    expect(within(tree).getByText('Giới hạn hàm số')).toBeTruthy();
    expect(within(tree).getByText('Liên tục')).toBeTruthy();
    expect(api.getKnowledgeTree).toHaveBeenCalledWith('course-1', expect.anything());
  });

  it('shows details, prerequisites and the notes box when a concept is selected', async () => {
    renderPage();
    const tree = await screen.findByRole('tree');
    fireEvent.click(within(tree).getByText('Liên tục'));

    const details = await screen.findByLabelText('Chi tiết');
    expect(within(details).getByRole('heading', { name: 'Liên tục' })).toBeTruthy();
    expect(within(details).getByText('Quan hệ tiên quyết')).toBeTruthy();
    // "Giới hạn một phía" is listed as something to learn first.
    expect(within(details).getByRole('button', { name: 'Giới hạn một phía' })).toBeTruthy();
    expect(within(details).getByText(/Ghi chú của tôi/)).toBeTruthy();
    await waitFor(() => expect(api.listConceptNotes).toHaveBeenCalledWith('k2'));
  });

  it('collapses a branch when its arrow is clicked', async () => {
    renderPage();
    const tree = await screen.findByRole('tree');
    expect(within(tree).getByText('Giới hạn một phía')).toBeTruthy();
    fireEvent.click(within(tree).getAllByRole('button', { name: 'Thu gọn' })[0]);
    expect(within(tree).queryByText('Giới hạn một phía')).toBeNull();
  });

  it('sends the exam-focus and archived filters when searching for nodes', async () => {
    renderPage();
    await screen.findByRole('tree');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Chỉ trọng tâm kỳ thi' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hiện nút đã ngừng' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm khái niệm' }), { target: { value: 'Giới hạn' } });

    await waitFor(() => expect(api.searchKnowledgeNodes).toHaveBeenCalledWith('course-1', 'Giới hạn', {
      examFocus: true,
      includeArchived: true,
    }));
  });

  it('waits for the selected course before letting the student apply a template', async () => {
    const firstTree = { subject: { id: 'course-1', title: 'Giải tích 1', conceptId: 'subject-1' }, nodes: NODES };
    const nextTree = { subject: { id: 'course-2', title: 'Giải tích 2', conceptId: 'subject-2' }, nodes: [] };
    let finishLoading: (tree: typeof nextTree) => void = () => {};
    const pendingCourse = new Promise<typeof nextTree>((resolve) => { finishLoading = resolve; });
    api.listStudentSubjects.mockResolvedValue({ data: [
      { _id: 'course-1', customTitle: 'Giải tích 1', concept: 'subject-1' },
      { _id: 'course-2', customTitle: 'Giải tích 2', concept: 'subject-2' },
    ] });
    api.getKnowledgeTree.mockImplementation((id: string) => id === 'course-1' ? Promise.resolve(firstTree) : pendingCourse);
    api.applyKnowledgeTemplate.mockResolvedValue({ created: 1, reused: 0, skipped: 0 });
    renderPage();
    await screen.findByRole('tree');
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Chọn môn học' }), { key: 'ArrowDown' });
    fireEvent.keyDown(await screen.findByRole('option', { name: 'Giải tích 2' }), { key: 'Enter' });
    await waitFor(() => expect(api.getKnowledgeTree).toHaveBeenCalledWith('course-2', expect.anything()));

    const trigger = screen.getByRole('button', { name: 'Áp dụng cấu trúc mẫu' }) as HTMLButtonElement;
    expect(trigger.disabled).toBe(true);
    fireEvent.click(trigger);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.applyKnowledgeTemplate).not.toHaveBeenCalled();

    finishLoading(nextTree);
    await waitFor(() => expect(trigger.disabled).toBe(false));
    fireEvent.click(trigger);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Giải tích 2')).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(api.applyKnowledgeTemplate).toHaveBeenCalledWith('course-2', undefined));
  });

  it('lets the student remove archived prerequisites before saving a new one', async () => {
    const archived = { ...NODES[2], status: 'archived' as const };
    const candidate = node('k3', 'Đạo hàm', { parentNode: 't1' });
    api.getKnowledgeTree.mockResolvedValue({
      subject: { id: 'course-1', title: 'Giải tích 1', conceptId: null },
      nodes: [...NODES.slice(0, 2), archived, NODES[3], candidate],
    });
    api.updateKnowledgeNode.mockResolvedValue({ ...NODES[3], prerequisites: ['k3'] });
    renderPage();
    fireEvent.click(within(await screen.findByRole('tree')).getByText('Liên tục'));
    fireEvent.click(within(await screen.findByLabelText('Chi tiết')).getByRole('button', { name: 'Thiết lập' }));

    const dialog = within(await screen.findByRole('dialog'));
    expect((dialog.getByRole('button', { name: 'Lưu (1)' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(dialog.getByRole('button', { name: 'Bỏ tiên quyết Giới hạn một phía' }));
    fireEvent.click(dialog.getByRole('checkbox', { name: /Đạo hàm/ }));
    fireEvent.click(dialog.getByRole('button', { name: 'Lưu (1)' }));

    await waitFor(() => expect(api.updateKnowledgeNode).toHaveBeenCalledWith('k2', { prerequisites: ['k3'] }));
  });

  it('creates a new chapter from the "Thêm chương" dialog', async () => {
    api.createKnowledgeNode.mockResolvedValue(node('c2', 'Đạo hàm', { level: 'chapter' }));
    renderPage();
    await screen.findByRole('tree');

    fireEvent.click(screen.getByRole('button', { name: /Thêm chương/ }));
    const dialog = await screen.findByRole('dialog');
    const name = within(dialog).getByRole('textbox', { name: /Tên chương/ });
    fireEvent.change(name, { target: { value: 'Đạo hàm' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Thêm mới' }));

    await waitFor(() =>
      expect(api.createKnowledgeNode).toHaveBeenCalledWith('course-1', {
        name: 'Đạo hàm',
        description: '',
        examFocus: false,
        parentNode: null,
      }),
    );
  });

  it('views and edits the same knowledge node without changing its prerequisite', async () => {
    api.updateKnowledgeNode.mockResolvedValue(NODES[3]);
    renderPage();
    fireEvent.click(within(await screen.findByRole('tree')).getByText('Liên tục'));
    const details = within(await screen.findByLabelText('Chi tiết'));
    fireEvent.click(details.getByRole('button', { name: 'Xem chi tiết' }));
    const view = within(screen.getByRole('dialog', { name: 'Xem chi tiết khái niệm' }));
    expect(view.getByText('Liên tục')).toBeTruthy();
    expect(view.getByText('Giới hạn một phía')).toBeTruthy();
    expect(view.getAllByRole('button').map((button) => button.textContent)).toEqual(['Đóng', 'Đóng']);
    fireEvent.click(view.getAllByRole('button', { name: 'Đóng' })[0]);

    fireEvent.click(details.getByRole('button', { name: 'Chỉnh sửa' }));
    const edit = within(screen.getByRole('dialog', { name: 'Chỉnh sửa khái niệm' }));
    const name = edit.getByRole('textbox', { name: /Tên khái niệm/ }) as HTMLInputElement;
    expect(name.value).toBe('Liên tục');
    expect(edit.getByText('Giới hạn một phía')).toBeTruthy();
    expect(edit.getByRole('button', { name: 'Hủy' })).toBeTruthy();
    fireEvent.change(name, { target: { value: 'Hàm liên tục' } });
    fireEvent.click(edit.getByRole('button', { name: 'Lưu lại' }));
    await waitFor(() => expect(api.updateKnowledgeNode).toHaveBeenCalledWith('k2', {
      name: 'Hàm liên tục', description: '', examFocus: true,
    }));
  });

  it('shows note content in all modes and saves only the selected note', async () => {
    const note = { id: 'note-1', content: 'Nội dung đã lưu', updatedAt: '2026-01-01T00:00:00Z' };
    api.listConceptNotes.mockResolvedValue([note]);
    api.createConceptNote.mockResolvedValue(note);
    api.updateConceptNote.mockResolvedValue(note);
    renderPage();
    fireEvent.click(within(await screen.findByRole('tree')).getByText('Liên tục'));
    fireEvent.click(await screen.findByRole('button', { name: 'Xem chi tiết ghi chú' }));
    const view = within(screen.getByRole('dialog', { name: 'Xem chi tiết ghi chú' }));
    expect(view.getByText(note.content)).toBeTruthy();
    expect(view.getByText('Cập nhật lúc')).toBeTruthy();
    fireEvent.click(view.getAllByRole('button', { name: 'Đóng' })[0]);

    fireEvent.click(screen.getByRole('button', { name: 'Sửa ghi chú' }));
    const edit = within(screen.getByRole('dialog', { name: 'Chỉnh sửa ghi chú' }));
    const savedContent = edit.getByRole('textbox', { name: /Nội dung ghi chú/ }) as HTMLTextAreaElement;
    expect(savedContent.value).toBe(note.content);
    expect(edit.getByText('Cập nhật lúc')).toBeTruthy();
    fireEvent.change(savedContent, { target: { value: 'Ghi chú đã sửa' } });
    fireEvent.click(edit.getByRole('button', { name: 'Lưu lại' }));
    await waitFor(() => expect(api.updateConceptNote).toHaveBeenCalledWith('note-1', 'Ghi chú đã sửa'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Thêm ghi chú' }));
    const create = within(screen.getByRole('dialog', { name: 'Thêm mới ghi chú' }));
    expect(create.getByText('Cập nhật lúc')).toBeTruthy();
    fireEvent.change(create.getByRole('textbox', { name: /Nội dung ghi chú/ }), { target: { value: 'Ghi chú mới' } });
    fireEvent.click(create.getByRole('button', { name: 'Thêm mới' }));
    await waitFor(() => expect(api.createConceptNote).toHaveBeenCalledWith('k2', 'Ghi chú mới'));
  });

  it('asks the student to add a course first when there are none', async () => {
    api.listStudentSubjects.mockResolvedValue({ data: [] });
    renderPage();
    expect(await screen.findByText(/chưa có môn học nào/i)).toBeTruthy();
  });
});
