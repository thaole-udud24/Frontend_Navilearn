import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { motion, useReducedMotion } from 'framer-motion';
import type { ColumnDef } from '@tanstack/react-table';
import { describeApiError } from '@/services/apiError';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Pencil,
  PlayCircle,
  RotateCw,
  Trash2,
} from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { Button } from '@/components/ui/button';
import { AddButton } from '@/components/ui/add-button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { DetailFieldValue, FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ConceptSelect } from '@/components/ConceptSelect';
import { StatusBadge } from '@/components/StatusBadge';
import { StatCard } from '@/components/StatCard';
import { EmptyState } from '@/components/EmptyState';
import { ClampLine, DataTablePage } from '@/components/DataTablePage';
import { cn } from '@/lib/utils';
import {
  activateDeck,
  archiveDeck,
  createCard,
  createDeck,
  listCards,
  listDecks,
  removeCard,
  removeDeck,
  updateCard,
  updateDeck,
} from '@/services/flashcard';
import type { Flashcard, FlashcardDeck } from '@/services/flashcard/types';

const conceptName = (c: FlashcardDeck['concept']) => (typeof c === 'string' ? c : c.name);

type DeckRecord =
  | { mode: 'create'; deck?: never }
  | { mode: 'view' | 'edit'; deck: FlashcardDeck };

function DeckRecordDialog({
  record,
  onClose,
  onSaved,
  onStartStudy,
  onAddCard,
  onEditCard,
  onDeleteCard,
}: {
  record: DeckRecord;
  onClose: () => void;
  onSaved: () => void;
  onStartStudy: (deck: FlashcardDeck, cards: Flashcard[]) => void;
  onAddCard: (deck: FlashcardDeck) => void;
  onEditCard: (deck: FlashcardDeck, card: Flashcard) => void;
  onDeleteCard: (deck: FlashcardDeck, card: Flashcard) => void;
}) {
  const { mode, deck } = record;
  const readOnly = mode === 'view';
  const isNew = mode === 'create';
  const [title, setTitle] = useState(deck?.title ?? '');
  const [concept, setConcept] = useState(
    deck ? (typeof deck.concept === 'string' ? deck.concept : deck.concept._id) : '',
  );
  const [description, setDescription] = useState(deck?.description ?? '');

  const { data: cardsRes } = useQuery({
    queryKey: ['flashcard-cards', deck?._id],
    queryFn: () => listCards(deck!._id, { limit: 200 }),
    enabled: !!deck,
  });
  const cards = cardsRes?.data ?? [];

  const mutation = useMutation({
    mutationFn: () =>
      isNew
        ? createDeck({ title, concept, description: description || undefined })
        : updateDeck(deck!._id, {
            title,
            concept,
            description: description || undefined,
          }),
    onSuccess: () => {
      toast.success(isNew ? 'Thêm bộ thẻ thành công' : 'Cập nhật bộ thẻ thành công');
      onSaved();
      onClose();
    },
    onError: (err) =>
      toast.error(describeApiError(err, (isNew ? 'Tạo bộ thẻ thất bại' : 'Cập nhật bộ thẻ thất bại'))),
  });

  return (
    <RecordFormDialog
      entityName="bộ thẻ"
      mode={mode}
      size="lg"
      expandable
      onClose={onClose}
      onSubmit={() => mutation.mutate()}
      disabled={!title.trim() || !concept}
      submitting={mutation.isPending}
    >
      <FormField label="Tên bộ thẻ" required={!readOnly}>
        {readOnly ? (
          <DetailFieldValue>{title}</DetailFieldValue>
        ) : (
          <Input
            placeholder="Nhập tên bộ thẻ"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        )}
      </FormField>

      <FormField label="Môn học / kiến thức" required={!readOnly}>
        {readOnly ? (
          <DetailFieldValue>{deck ? conceptName(deck.concept) : ''}</DetailFieldValue>
        ) : (
          <ConceptSelect value={concept} onChange={setConcept} placeholder="Chọn môn học / kiến thức" />
        )}
      </FormField>

      <FormField label="Mô tả">
        {readOnly ? (
          <DetailFieldValue>{description}</DetailFieldValue>
        ) : (
          <textarea
            placeholder="Nhập mô tả"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full rounded-control border border-input bg-card px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        )}
      </FormField>

      <FormField label="Số thẻ">
        <DetailFieldValue>{deck ? cards.length || deck.cardCount : 0}</DetailFieldValue>
      </FormField>

      <FormField label="Trạng thái">
        <DetailFieldValue>
          {deck ? (
            <StatusBadge variant={deck.status === 'active' ? 'success' : 'neutral'}>
              {deck.status === 'active' ? 'Hoạt động' : 'Đã lưu trữ'}
            </StatusBadge>
          ) : (
            ''
          )}
        </DetailFieldValue>
      </FormField>

      {deck && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">
              Thẻ trong bộ ({cards.length})
            </span>
            <div className="flex gap-2">
              <AddButton variant="outline" size="sm" onClick={() => onAddCard(deck)}>
                Thêm thẻ
              </AddButton>
              <Button
                type="button"
                size="sm"
                disabled={cards.length === 0}
                onClick={() => onStartStudy(deck, cards)}
              >
                <PlayCircle className="h-4 w-4" /> Bắt đầu học
              </Button>
            </div>
          </div>

          {cards.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Bộ thẻ này chưa có thẻ nào."
              action={
                <AddButton variant="outline" size="sm" onClick={() => onAddCard(deck)}>
                  Thêm thẻ đầu tiên
                </AddButton>
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {cards.map((c) => (
                <FlashcardPreviewCard
                  key={c._id}
                  card={c}
                  onEdit={() => onEditCard(deck, c)}
                  onDelete={() => onDeleteCard(deck, c)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </RecordFormDialog>
  );
}

function CardFormDialog({
  deckId,
  editing,
  onClose,
  onSaved,
}: {
  deckId: string;
  editing: Flashcard | 'new' | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isNew = editing === 'new';
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  useEffect(() => {
    if (editing && editing !== 'new') {
      setFront(editing.front);
      setBack(editing.back);
    } else {
      setFront('');
      setBack('');
    }
  }, [editing]);

  const mutation = useMutation({
    mutationFn: () =>
      isNew
        ? createCard(deckId, { front, back })
        : updateCard(deckId, (editing as Flashcard)._id, { front, back }),
    onSuccess: () => {
      toast.success(isNew ? 'Thêm thẻ thành công' : 'Cập nhật thẻ thành công');
      onSaved();
      onClose();
    },
    onError: (err) => toast.error(describeApiError(err, 'Lưu thẻ thất bại')),
  });

  if (!editing) return null;
  return (
    <RecordFormDialog
      entityName="Thẻ ghi nhớ"
      mode={isNew ? 'create' : 'edit'}
      onClose={onClose}
      onSubmit={() => mutation.mutate()}
      disabled={!front || !back}
      submitting={mutation.isPending}
    >
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        <span className="text-danger">* </span>Mặt trước (câu hỏi)
        <textarea
          value={front}
          onChange={(e) => setFront(e.target.value)}
          placeholder="Nhập mặt trước"
          rows={3}
          className="w-full rounded-control border border-input bg-card px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        <span className="text-danger">* </span>Mặt sau (đáp án)
        <textarea
          value={back}
          onChange={(e) => setBack(e.target.value)}
          placeholder="Nhập mặt sau"
          rows={3}
          className="w-full rounded-control border border-input bg-card px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
    </RecordFormDialog>
  );
}



/** One flashcard preview — question prominent, answer visually subordinate underneath. */
function FlashcardPreviewCard({
  card,
  onEdit,
  onDelete,
}: {
  card: Flashcard;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col gap-2 rounded-card border border-border bg-card p-4 shadow-card transition-shadow hover:shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold leading-snug text-foreground">{card.front}</p>
        <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            aria-label="Sửa thẻ"
            onClick={onEdit}
            className="flex h-7 w-7 items-center justify-center rounded-control text-muted-foreground hover:bg-muted hover:text-primary"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Xoá thẻ"
            onClick={onDelete}
            className="flex h-7 w-7 items-center justify-center rounded-control text-muted-foreground hover:bg-muted hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="border-t border-border/70 pt-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Đáp án</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{card.back}</p>
      </div>
    </div>
  );
}

/** Flips between `front` and `back` with a real 3D rotation (section 11.3: "Lật Flashcard bằng
 * hiệu ứng 3D flip"), not an instant text swap — skips the rotation under prefers-reduced-motion. */
function FlipCard({
  flipped,
  front,
  back,
  onFlip,
}: {
  flipped: boolean;
  front: ReactNode;
  back: ReactNode;
  onFlip: () => void;
}) {
  const reduced = useReducedMotion();
  const faceClass =
    'absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-card border p-8 text-center [backface-visibility:hidden]';

  return (
    <button type="button" onClick={onFlip} className="w-full" style={{ perspective: 1000 }}>
      <motion.div
        className="relative min-h-[220px] w-full"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: reduced ? 0 : 0.5, ease: 'easeInOut' }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className={cn(faceClass, 'border-border bg-muted/40')}>{front}</div>
        <div
          className={cn(faceClass, 'border-primary/30 bg-primary/5')}
          style={{ transform: 'rotateY(180deg)' }}
        >
          {back}
        </div>
      </motion.div>
    </button>
  );
}

/** Dedicated study mode: one card centered at a time, 3D flip-to-reveal, prev/next, progress. */
function StudyModeDialog({
  deckTitle,
  cards,
  onClose,
}: {
  deckTitle: string;
  cards: Flashcard[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(new Set());

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
    setSeen(new Set());
  }, [cards]);

  const card = cards[index];
  const goTo = (next: number) => {
    setIndex(next);
    setFlipped(false);
  };

  useEffect(() => {
    if (flipped && card) setSeen((prev) => new Set(prev).add(card._id));
  }, [flipped, card]);

  if (!card) return null;

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent expandable size="lg" className="tw-scope flex flex-col gap-5 sm:max-h-[85vh]">
        <div>
          <p className="text-sm font-semibold text-foreground">{deckTitle}</p>
          <p className="text-xs text-muted-foreground">
            Thẻ {index + 1}/{cards.length} · Đã xem {seen.size}/{cards.length}
          </p>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${((index + 1) / cards.length) * 100}%` }}
          />
        </div>

        <FlipCard
          flipped={flipped}
          onFlip={() => setFlipped((f) => !f)}
          front={
            <>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Câu hỏi
              </span>
              <p className="text-xl font-semibold leading-snug text-foreground">{card.front}</p>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <RotateCw className="h-3.5 w-3.5" /> Nhấp để lật thẻ
              </span>
            </>
          }
          back={
            <>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">Đáp án</span>
              <p className="text-xl font-semibold leading-snug text-foreground">{card.back}</p>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <RotateCw className="h-3.5 w-3.5" /> Nhấp để lật lại
              </span>
            </>
          }
        />

        <div className="flex items-center justify-between">
          <Button variant="outline" disabled={index === 0} onClick={() => goTo(index - 1)}>
            <ChevronLeft className="h-4 w-4" /> Trước
          </Button>
          <Button disabled={index === cards.length - 1} onClick={() => goTo(index + 1)}>
            Tiếp <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function FlashcardAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [record, setRecord] = useState<DeckRecord | null>(null);
  const [cardDeck, setCardDeck] = useState<FlashcardDeck | null>(null);
  const [deletingDeck, setDeletingDeck] = useState<FlashcardDeck | null>(null);
  const [editingCard, setEditingCard] = useState<Flashcard | 'new' | null>(null);
  const [deletingCard, setDeletingCard] = useState<{ deck: FlashcardDeck; card: Flashcard } | null>(null);
  const [studying, setStudying] = useState<{ deckTitle: string; cards: Flashcard[] } | null>(null);

  const { data: decksRes } = useQuery({
    queryKey: ['flashcard-decks'],
    queryFn: () => listDecks({ limit: 100 }),
  });
  const decks = decksRes?.data ?? [];

  const invalidateDecks = () => queryClient.invalidateQueries({ queryKey: ['flashcard-decks'] });
  const invalidateCards = (deckId: string) =>
    queryClient.invalidateQueries({ queryKey: ['flashcard-cards', deckId] });

  const toggleArchive = async (deck: FlashcardDeck) => {
    try {
      await (deck.status === 'archived' ? activateDeck(deck._id) : archiveDeck(deck._id));
      toast.success(deck.status === 'archived' ? 'Đã khôi phục bộ thẻ' : 'Đã lưu trữ bộ thẻ');
      invalidateDecks();
    } catch (err) {
      toast.error(describeApiError(err, 'Không cập nhật được trạng thái bộ thẻ'));
    }
  };

  const handleDeleteDeck = async () => {
    if (!deletingDeck) return;
    try {
      await removeDeck(deletingDeck._id);
      toast.success('Xóa bộ thẻ thành công');
      if (record?.deck?._id === deletingDeck._id) setRecord(null);
      invalidateDecks();
    } catch (err) {
      toast.error(describeApiError(err, 'Bộ thẻ đã được sử dụng, không được phép xóa'));
    } finally {
      setDeletingDeck(null);
    }
  };

  const handleDeleteCard = async () => {
    if (!deletingCard) return;
    try {
      await removeCard(deletingCard.deck._id, deletingCard.card._id);
      toast.success('Xóa thẻ thành công');
      invalidateCards(deletingCard.deck._id);
      invalidateDecks();
    } catch (err) {
      toast.error(describeApiError(err, 'Thẻ đã được sử dụng, không được phép xóa'));
    } finally {
      setDeletingCard(null);
    }
  };

  const saveCardsSideEffect = () => {
    if (cardDeck) invalidateCards(cardDeck._id);
    invalidateDecks();
  };

  const totalCards = decks.reduce((sum, d) => sum + d.cardCount, 0);
  const activeCount = decks.filter((d) => d.status === 'active').length;
  const archivedCount = decks.filter((d) => d.status === 'archived').length;

  const deckColumns: ColumnDef<FlashcardDeck>[] = [
    {
      accessorKey: 'title',
      header: 'Bộ thẻ',
      meta: { enableColumnSearch: true },
      cell: ({ row }) => (
        <div className="flex flex-col py-1">
          <span className="font-medium text-foreground">{row.original.title}</span>
          {row.original.description && <ClampLine text={row.original.description} lines={1} />}
        </div>
      ),
    },
    { id: 'concept', header: 'Môn học', accessorFn: (d) => conceptName(d.concept) },
    { accessorKey: 'cardCount', header: 'Số thẻ' },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      meta: { filterOptions: ['active', 'archived'] },
      cell: ({ getValue }) => {
        const active = getValue<FlashcardDeck['status']>() === 'active';
        return (
          <StatusBadge variant={active ? 'success' : 'neutral'}>
            {active ? 'Hoạt động' : 'Đã lưu trữ'}
          </StatusBadge>
        );
      },
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Thẻ ghi nhớ"
      breadcrumb={['Trang chủ', 'Quản trị nội dung', 'Ngân hàng câu hỏi', 'Thẻ ghi nhớ']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">Thẻ ghi nhớ</h1>
            <p className="text-sm text-muted-foreground">
              Quản lý các bộ thẻ ghi nhớ dùng chung cho toàn hệ thống.
            </p>
          </div>
          <AddButton onClick={() => setRecord({ mode: 'create' })}>Thêm bộ thẻ</AddButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Layers} label="Tổng số bộ thẻ" value={decks.length} tone="blue" />
          <StatCard icon={BookOpen} label="Tổng số thẻ" value={totalCards} tone="amber" />
          <StatCard icon={CheckCircle2} label="Đang hoạt động" value={activeCount} tone="mint" />
          <StatCard icon={Archive} label="Đã lưu trữ" value={archivedCount} tone="blush" />
        </div>

        <DataTablePage<FlashcardDeck>
          columns={deckColumns}
          data={decks}
          getRowId={(d) => d._id}
          searchPlaceholder="Tìm theo tên bộ thẻ…"
          emptyLabel="Chưa có bộ thẻ nào. Tạo bộ thẻ đầu tiên để bắt đầu."
          rowActions={[
            {
              key: 'view',
              label: 'Xem chi tiết & thẻ',
              icon: <Eye />,
              onSelect: (d) => setRecord({ mode: 'view', deck: d }),
            },
            { key: 'edit', label: 'Chỉnh sửa', icon: <Pencil />, onSelect: (d) => setRecord({ mode: 'edit', deck: d }) },
            {
              key: 'archive',
              label: 'Lưu trữ',
              icon: <Archive />,
              hidden: (d) => d.status === 'archived',
              onSelect: toggleArchive,
            },
            {
              key: 'activate',
              label: 'Khôi phục',
              icon: <ArchiveRestore />,
              hidden: (d) => d.status === 'active',
              onSelect: toggleArchive,
            },
            {
              key: 'remove',
              label: 'Xoá bộ thẻ',
              icon: <Trash2 />,
              danger: true,
              onSelect: (d) => setDeletingDeck(d),
            },
          ]}
        />

      </div>

      {record && (
        <DeckRecordDialog
          key={`${record.mode}:${record.deck?._id ?? ''}`}
          record={record}
          onClose={() => setRecord(null)}
          onSaved={invalidateDecks}
          onStartStudy={(deck, cards) => setStudying({ deckTitle: deck.title, cards })}
          onAddCard={(deck) => {
            setCardDeck(deck);
            setEditingCard('new');
          }}
          onEditCard={(deck, card) => {
            setCardDeck(deck);
            setEditingCard(card);
          }}
          onDeleteCard={(deck, card) => setDeletingCard({ deck, card })}
        />
      )}
      {cardDeck && (
        <CardFormDialog
          deckId={cardDeck._id}
          editing={editingCard}
          onClose={() => {
            setEditingCard(null);
            setCardDeck(null);
          }}
          onSaved={saveCardsSideEffect}
        />
      )}
      {studying && (
        <StudyModeDialog deckTitle={studying.deckTitle} cards={studying.cards} onClose={() => setStudying(null)} />
      )}
      <ConfirmDialog
        open={!!deletingDeck}
        onOpenChange={(v) => !v && setDeletingDeck(null)}
        title="Xóa bộ thẻ?"
        description={`${deletingDeck?.title ?? 'Bộ thẻ này'} sẽ bị xóa khỏi hệ thống.`}
        onConfirm={handleDeleteDeck}
      />
      <ConfirmDialog
        open={!!deletingCard}
        onOpenChange={(v) => !v && setDeletingCard(null)}
        title="Xóa thẻ?"
        description="Thẻ này sẽ bị xóa khỏi hệ thống."
        onConfirm={handleDeleteCard}
      />
    </AppShell>
  );
}
