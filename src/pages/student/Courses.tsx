import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  GraduationCap,
  History,
  LayoutGrid,
  MoreVertical,
  Pencil,
  PlayCircle,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { GlobalSubjectFilter } from '@/components/GlobalSubjectFilter';
import { useAuthStore } from '@/hooks/useAuth';
import { useSubjectStore } from '@/hooks/useSubjectStore';
import { toConceptId } from '@/lib/subjectUtils';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AddButton } from '@/components/ui/add-button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ConceptSelect } from '@/components/ConceptSelect';
import { DataTablePage } from '@/components/DataTablePage';
import type { RowAction } from '@/components/DataTablePage/types';
import { StatusBadge } from '@/components/StatusBadge';
import { StatCard } from '@/components/StatCard';
import type { StatTone } from '@/components/StatCard';
import { Card } from '@/components/ui/card';
import {
  CARD_TONE_STYLE,
  CardArtwork,
  type ArtworkVariant,
  type CardTone,
} from '@/components/CardArtwork';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getOpenDraft, listGoals, listPlans } from '@/services/planning';
import { planningKeys } from '@/services/planning/queryKeys';
import { exportMasteryReport } from '@/services/mastery';
import {
  addStudentSubject,
  deleteStudentSubjectPermanently,
  listStudentSubjects,
  listTrashedStudentSubjects,
  restoreStudentSubject,
  studentSubjectKeys,
  updateStudentSubject,
} from '@/services/student-subject';
import type { StudentSubject } from '@/services/student-subject/types';

const conceptOf = (s: StudentSubject) => (!s.concept || typeof s.concept === 'string' ? null : s.concept);

type CourseStatus = 'active' | 'upcoming' | 'done';

const STATUS_META: Record<
  CourseStatus,
  { label: string; variant: 'info' | 'warning' | 'success'; tone: StatTone; icon: typeof BookOpen }
> = {
  active: { label: 'Đang học', variant: 'info', tone: 'blue', icon: BookOpen },
  upcoming: { label: 'Sắp học', variant: 'warning', tone: 'peach', icon: GraduationCap },
  done: { label: 'Đã hoàn thành', variant: 'success', tone: 'mint', icon: CheckCircle2 },
};

const COURSE_ARTWORKS: ArtworkVariant[] = [
  'graduation',
  'stationery',
  'books',
  'lightbulb',
  'medal',
  'checklist',
  'target',
];

const COURSE_CARD_TONE: Record<StatTone, CardTone> = {
  blue: 'overview',
  teal: 'learning',
  lavender: 'knowledge',
  mint: 'achievement',
  peach: 'progress',
  blush: 'knowledge',
  amber: 'learning',
};

// Cycle through NaviLearn's academic Blue / Ocean-Teal / Indigo-Knowledge / Sky-Progress palettes
const TONE_CYCLE: StatTone[] = ['blue', 'teal', 'lavender', 'peach'];
function toneForIndex(index: number): StatTone {
  return TONE_CYCLE[index % TONE_CYCLE.length];
}

function formatDuration(minutes: number) {
  if (minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `~${m}p`;
  return m === 0 ? `~${h}h` : `~${h}h${m}p`;
}

interface CourseCardData {
  subject: StudentSubject;
  conceptId: string;
  isCustom: boolean;
  name: string;
  description?: string;
  status: CourseStatus;
  percent: number;
  remainingLessons: number;
  remainingMinutes: number;
  goalCount: number;
  planTitle?: string;
  /** Active (status 'active') goal for this subject, if any — drives the "Mục tiêu: …" line. */
  activeGoal?: { examName?: string | null; targetScore?: number | null; daysLeft: number };
}

function CourseCard({
  data,
  tone,
  motifIndex = 0,
  onCta,
  onViewRoadmap,
  onRemove,
  onArchive,
  onEdit,
  onTogglePin,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  data: CourseCardData;
  tone: StatTone;
  motifIndex?: number;
  onCta: () => void;
  onViewRoadmap: () => void;
  onRemove: () => void;
  onArchive: () => void;
  onEdit: () => void;
  onTogglePin: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const meta = STATUS_META[data.status];
  const cardTone = COURSE_CARD_TONE[tone];
  const artworkVariant = COURSE_ARTWORKS[motifIndex % COURSE_ARTWORKS.length];
  const ctaLabel =
    data.status === 'done'
      ? 'Xem lại'
      : data.status === 'active'
        ? 'Vào học'
        : data.goalCount === 0
          ? '+ Thiết lập mục tiêu'
          : 'Tạo lộ trình';
  const CtaIcon = data.status === 'upcoming' ? Target : PlayCircle;

  return (
    <div
      style={CARD_TONE_STYLE[cardTone]}
      className="group relative flex h-full min-h-[228px] flex-col gap-3 overflow-hidden rounded-card border p-4 shadow-[0_2px_8px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(78,136,217,0.16)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.28)]"
    >
      <CardArtwork variant={artworkVariant} tone={cardTone} />

      <div className="relative flex items-start justify-between gap-2">
        <StatusBadge variant={meta.variant}>{meta.label}</StatusBadge>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={data.subject.pinned ? 'Bỏ ghim môn học' : 'Ghim môn học'}
            aria-pressed={data.subject.pinned}
            onClick={onTogglePin}
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-control hover:bg-card/70',
              data.subject.pinned ? 'text-amber-foreground' : 'text-muted-foreground',
            )}
          >
            <Star className="h-4 w-4" fill={data.subject.pinned ? 'currentColor' : 'none'} />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Thao tác môn học"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-muted-foreground hover:bg-card/70"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="tw-scope w-48" align="end">
              <DropdownMenuItem onSelect={onEdit}>
                <Pencil className="h-4 w-4" /> Đổi tên / mô tả
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!canMoveUp} onSelect={onMoveUp}>
                <ArrowUp className="h-4 w-4" /> Chuyển lên
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!canMoveDown} onSelect={onMoveDown}>
                <ArrowDown className="h-4 w-4" /> Chuyển xuống
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onArchive}>
                <Archive className="h-4 w-4" /> Lưu trữ
              </DropdownMenuItem>
              <DropdownMenuItem className="text-danger" onSelect={onRemove}>
                <Trash2 className="h-4 w-4" /> Xóa vĩnh viễn
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="relative min-w-0 flex-1">
        <h3 className="line-clamp-2 text-lg font-bold leading-snug text-foreground">{data.name}</h3>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {data.status === 'active' && data.planTitle
            ? `Lộ trình: ${data.planTitle}`
            : data.description || 'Chưa có mô tả'}
        </p>
      </div>

      {data.activeGoal && (
        <p className="relative flex items-center gap-1 text-xs font-medium text-foreground">
          <Flag className="h-3 w-3 text-primary" />
          Mục tiêu: {data.activeGoal.examName || 'Ôn thi'}
          {data.activeGoal.targetScore != null && ` · ${data.activeGoal.targetScore} điểm`}
          {` · còn ${Math.max(data.activeGoal.daysLeft, 0)} ngày`}
        </p>
      )}

      {data.status !== 'upcoming' ? (
        <div className="relative">
          <div className="h-2 w-full overflow-hidden rounded-full bg-card/70">
            <div
              className={cn(
                'h-full rounded-full transition-[width]',
                data.status === 'done' ? 'bg-success' : 'bg-primary',
              )}
              style={{ width: `${data.percent}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {data.remainingLessons > 0
                ? `Còn ${data.remainingLessons} buổi${formatDuration(data.remainingMinutes) ? ` · ${formatDuration(data.remainingMinutes)}` : ''}`
                : 'Hoàn tất toàn bộ buổi học'}
            </span>
            <span className="font-semibold text-foreground">{data.percent}%</span>
          </div>
        </div>
      ) : (
        <div className="relative flex items-center gap-2 text-xs text-muted-foreground">
          <Flag className="h-3 w-3" />
          {data.goalCount === 0 ? 'Chưa có mục tiêu ôn thi' : `${data.goalCount} mục tiêu`}
        </div>
      )}

      {data.isCustom ? (
        <p className="relative mt-auto text-xs italic text-muted-foreground">Môn cá nhân</p>
      ) : (
        <div className="relative mt-auto flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            className="self-start bg-primary text-primary-foreground hover:bg-primary-hover"
            onClick={onCta}
          >
            <CtaIcon className="h-3.5 w-3.5" /> {ctaLabel}
          </Button>
          {data.status === 'active' && (
            <Button type="button" size="sm" variant="outline" onClick={onViewRoadmap}>
              Xem lộ trình
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ST-01: "+ Thêm môn ▾ › Chọn từ danh mục chung" — pick an existing shared top-level Concept.
function CatalogSubjectDialog({
  open,
  onOpenChange,
  excludeIds,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  excludeIds: string[];
  onAdded: () => void;
}) {
  const [concept, setConcept] = useState('');

  const mutation = useMutation({
    mutationFn: () => addStudentSubject({ concept }),
    onSuccess: () => {
      toast.success('Đã thêm môn học');
      setConcept('');
      onOpenChange(false);
      onAdded();
    },
    onError: () => toast.error('Thêm môn học thất bại — có thể bạn đã thêm môn này rồi'),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="tw-scope">
        <DialogHeader>
          <DialogTitle>Chọn từ danh mục chung</DialogTitle>
        </DialogHeader>
        <ConceptSelect
          value={concept}
          onChange={setConcept}
          parentConcept={null}
          placeholder="Chọn môn học"
        />
        {excludeIds.length > 0 && (
          <p className="text-xs text-muted-foreground">Môn đã có trong danh sách sẽ không hiện lại ở đây.</p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button type="button" disabled={!concept || mutation.isPending} onClick={() => mutation.mutate()}>
            Thêm môn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const CUSTOM_COLORS: { value: string; className: string }[] = [
  { value: 'blue', className: 'bg-primary' },
  { value: 'mint', className: 'bg-mint-foreground' },
  { value: 'amber', className: 'bg-amber-foreground' },
  { value: 'blush', className: 'bg-blush-foreground' },
  { value: 'teal', className: 'bg-teal-foreground' },
  { value: 'lavender', className: 'bg-lavender-foreground' },
];

// ST-01: "+ Thêm môn ▾ › Tạo môn của riêng tôi" — a personal label, no shared Concept behind it,
// so it carries no lộ trình/Mastery (see CourseCard's `isCustom` branch).
function CustomSubjectDialog({
  open,
  onOpenChange,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdded: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(CUSTOM_COLORS[0].value);

  const reset = () => {
    setTitle('');
    setDescription('');
    setColor(CUSTOM_COLORS[0].value);
  };

  const mutation = useMutation({
    mutationFn: () =>
      addStudentSubject({
        customTitle: title.trim(),
        customDescription: description.trim(),
        customColor: color,
      }),
    onSuccess: () => {
      toast.success('Đã tạo môn học của bạn');
      reset();
      onOpenChange(false);
      onAdded();
    },
    onError: () => toast.error('Tạo môn học thất bại — có thể bạn đã có môn cùng tên'),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="tw-scope">
        <DialogHeader>
          <DialogTitle>Tạo môn của riêng tôi</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-foreground">Tên môn *</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Tự học Photoshop"
              className="h-10 rounded-control border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-foreground">Mô tả</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Mô tả ngắn (không bắt buộc)"
              className="rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <div className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-foreground">Màu</span>
            <div className="flex gap-2">
              {CUSTOM_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  aria-label={`Màu ${c.value}`}
                  onClick={() => setColor(c.value)}
                  className={cn(
                    'h-7 w-7 rounded-full ring-offset-2 ring-offset-card transition-shadow',
                    c.className,
                    color === c.value && 'ring-2 ring-primary',
                  )}
                />
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            type="button"
            disabled={!title.trim() || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            Tạo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Rename/redescribe a self-made subject's custom* label (concept-backed subjects keep the shared
// Concept's name, so this only changes anything for `isCustom` subjects — see `name` in `cards`).
function EditSubjectDialog({
  open,
  onOpenChange,
  subject,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  subject: StudentSubject | null;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (subject) {
      setTitle(subject.customTitle ?? '');
      setDescription(subject.customDescription ?? '');
    }
  }, [subject]);

  const mutation = useMutation({
    mutationFn: () =>
      updateStudentSubject(subject!._id, {
        customTitle: title.trim(),
        customDescription: description.trim(),
      }),
    onSuccess: () => {
      toast.success('Đã lưu thay đổi');
      onOpenChange(false);
      onSaved();
    },
    onError: () => toast.error('Lưu thay đổi thất bại'),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="tw-scope">
        <DialogHeader>
          <DialogTitle>Đổi tên / mô tả môn học</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-foreground">Tên môn *</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 rounded-control border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-foreground">Mô tả</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button type="button" disabled={!title.trim() || mutation.isPending} onClick={() => mutation.mutate()}>
            Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecoverSubjectsDialog({ open, onOpenChange, archived, onRestored }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  archived: boolean;
  onRestored: () => void;
}) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: [...studentSubjectKeys.all, archived ? 'archived' : 'trash'],
    queryFn: () => archived ? listStudentSubjects({ limit: 100, status: 'archived' }) : listTrashedStudentSubjects({ limit: 100 }),
    enabled: open,
  });
  const items = data?.data ?? [];

  const restoreMutation = useMutation({
    mutationFn: (id: string) => archived ? updateStudentSubject(id, { archived: false }) : restoreStudentSubject(id),
    onSuccess: () => {
      toast.success('Đã khôi phục môn học');
      void queryClient.invalidateQueries({ queryKey: studentSubjectKeys.all });
      onRestored();
    },
    onError: () => toast.error('Khôi phục thất bại'),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="tw-scope">
        <DialogHeader>
          <DialogTitle>{archived ? 'Môn học đã lưu trữ' : 'Đã xóa gần đây'}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Đang tải…</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {archived ? 'Chưa có môn học nào được lưu trữ.' : 'Chưa có môn học nào đã xóa.'}
          </p>
        ) : (
          <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
            {items.map((s) => {
              const concept = conceptOf(s);
              const name = concept?.name ?? s.customTitle ?? 'Môn học';
              return (
                <li
                  key={s._id}
                  className="flex items-center justify-between gap-3 rounded-control border border-border p-2.5 text-sm"
                >
                  <span className="truncate font-medium text-foreground">{name}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={restoreMutation.isPending}
                    onClick={() => restoreMutation.mutate(s._id)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Khôi phục
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ST-01: "+ Thêm môn ▾" opens a menu with the two real ways to add a subject — never adds one
// directly, since "Tạo môn của riêng tôi" needs its own form.
function AddSubjectMenu({
  label,
  onPickCatalog,
  onPickCustom,
}: {
  label: string;
  onPickCatalog: () => void;
  onPickCustom: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <AddButton>{label}</AddButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="tw-scope w-56" align="end">
        <DropdownMenuItem onSelect={onPickCatalog}>
          <LayoutGrid className="h-4 w-4" /> Chọn từ danh mục chung
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onPickCustom}>
          <Sparkles className="h-4 w-4" /> Tạo môn của riêng tôi
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Pages `items` 3-per-view on desktop (CSS handles 1/2/3 cols below that via `md:`/`lg:` widths),
 * sliding a flex track so each click reveals the next group — no drag, just the arrows + dots the
 * spec asks for front and center. */
function getPerView(width: number): number {
  if (width >= 1024) return 3;
  if (width >= 640) return 2;
  return 1;
}

function CourseCarousel({
  items,
  renderItem,
}: {
  items: CourseCardData[];
  renderItem: (item: CourseCardData, index: number) => ReactNode;
}) {
  const [perView, setPerView] = useState<number>(() =>
    typeof window === 'undefined' ? 3 : getPerView(window.innerWidth),
  );
  const clones = Math.min(perView, items.length);
  const needsLoop = items.length > perView;

  const [trackIndex, setTrackIndex] = useState<number>(needsLoop ? clones : 0);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      setPerView(getPerView(window.innerWidth));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reset track cleanly when list length or responsive perView changes (e.g. filter/search/resize).
  useEffect(() => {
    setIsTransitioning(false);
    setTrackIndex(items.length > perView ? Math.min(perView, items.length) : 0);
  }, [items.length, perView]);

  // Re-enable CSS transition on the frame after a silent clone-to-real snap.
  useEffect(() => {
    if (!isTransitioning) {
      const id = requestAnimationFrame(() => setIsTransitioning(true));
      return () => cancelAnimationFrame(id);
    }
  }, [isTransitioning, trackIndex]);

  const prev = useCallback(() => {
    if (!needsLoop) return;
    setIsTransitioning(true);
    setTrackIndex((idx) => Math.max(0, idx - 1));
  }, [needsLoop]);

  const next = useCallback(() => {
    if (!needsLoop) return;
    setIsTransitioning(true);
    setTrackIndex((idx) => Math.min(clones + items.length, idx + 1));
  }, [needsLoop, clones, items.length]);

  const handleTransitionEnd = useCallback(() => {
    if (!needsLoop) return;
    if (trackIndex >= clones + items.length) {
      setIsTransitioning(false);
      setTrackIndex(trackIndex - items.length);
    } else if (trackIndex < clones) {
      setIsTransitioning(false);
      setTrackIndex(trackIndex + items.length);
    }
  }, [needsLoop, trackIndex, clones, items.length]);

  if (items.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Không có môn học nào khớp với bộ lọc hiện tại.
      </p>
    );
  }

  // When items fit within a single viewport (1, 2, or <= perView), render a clean static grid without clones/arrows.
  if (!needsLoop) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <div key={item.subject._id} className="h-full">
            {renderItem(item, i)}
          </div>
        ))}
      </div>
    );
  }

  const extended = [
    ...items.slice(-clones).map((item, idx) => ({
      item,
      origIndex: items.length - clones + idx,
      key: `head-clone-${item.subject._id}-${idx}`,
    })),
    ...items.map((item, idx) => ({
      item,
      origIndex: idx,
      key: `real-${item.subject._id}`,
    })),
    ...items.slice(0, clones).map((item, idx) => ({
      item,
      origIndex: idx,
      key: `tail-clone-${item.subject._id}-${idx}`,
    })),
  ];

  const activeDot = (((trackIndex - clones) % items.length) + items.length) % items.length;

  return (
    <div
      className="relative"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > 40) {
          if (delta < 0) next();
          else prev();
        }
      }}
    >
      <button
        type="button"
        aria-label="Môn học trước"
        onClick={prev}
        className="absolute -left-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-card backdrop-blur transition-colors hover:border-[#4E88D9]/50 hover:bg-card hover:text-[#4E88D9]"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {/* -mx-2 aligns cards flush with the filter bar while giving 8px horizontal shadow room;
       * overflow-x-clip clips off-screen slides horizontally without clipping vertical shadows. */}
      <div className="-mx-2 overflow-x-clip overflow-y-visible py-1">
        <div
          className={cn('flex items-stretch', isTransitioning && 'transition-transform duration-300 ease-out')}
          style={{ transform: `translateX(-${(trackIndex * 100) / perView}%)` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {extended.map((entry) => (
            <div key={entry.key} className="shrink-0 px-2" style={{ width: `${100 / perView}%` }}>
              {renderItem(entry.item, entry.origIndex)}
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-label="Môn học tiếp theo"
        onClick={next}
        className="absolute -right-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-card backdrop-blur transition-colors hover:border-[#4E88D9]/50 hover:bg-card hover:text-[#4E88D9]"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="mt-3 flex justify-center gap-1.5">
        {items.map((item, idx) => (
          <button
            key={item.subject._id}
            type="button"
            aria-label={`Môn học ${idx + 1}: ${item.name}`}
            onClick={() => {
              setIsTransitioning(true);
              setTrackIndex(clones + idx);
            }}
            className={cn(
              'h-1.5 rounded-full transition-all',
              idx === activeDot ? 'w-5 bg-[#4E88D9]' : 'w-1.5 bg-border hover:bg-[#4E88D9]/50',
            )}
          />
        ))}
      </div>
    </div>
  );
}

const TAB_LABEL: Record<'all' | CourseStatus, string> = {
  all: 'Tất cả',
  active: 'Đang ôn',
  upcoming: 'Sắp học',
  done: 'Đã hoàn thành',
};

export default function CoursesPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [archiving, setArchiving] = useState<StudentSubject | null>(null);
  const [editing, setEditing] = useState<StudentSubject | null>(null);
  const [removing, setRemoving] = useState<StudentSubject | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'active' | 'done'>('all');
  const [sort, setSort] = useState<'newest' | 'name'>('newest');
  const [viewAll, setViewAll] = useState(false);
  const [progressRange, setProgressRange] = useState<'7' | '30' | '90'>('7');

  const { data: subjectsRes } = useQuery({
    queryKey: studentSubjectKeys.list({ limit: 50 }),
    queryFn: () => listStudentSubjects({ limit: 50 }),
  });
  const allSubjects = useMemo(() => subjectsRes?.data ?? [], [subjectsRes]);

  const { data: goalsRes } = useQuery({
    queryKey: planningKeys.goals({ limit: 100 }),
    queryFn: () => listGoals({ limit: 100 }),
  });
  const goals = useMemo(() => goalsRes?.data ?? [], [goalsRes]);

  const { data: plansRes } = useQuery({
    queryKey: planningKeys.plans({ limit: 100 }),
    queryFn: () => listPlans({ limit: 100 }),
  });
  const plans = useMemo(() => plansRes?.data ?? [], [plansRes]);

  const { data: masteryReport } = useQuery({
    queryKey: ['courses-mastery-report'],
    queryFn: () => exportMasteryReport({}),
  });

  // B2: the draft-continuation banner — an unfinished goal wizard, auto-saved with its wizardStep.
  const { data: openDraft } = useQuery({
    queryKey: ['planning-goal-draft'],
    queryFn: getOpenDraft,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: studentSubjectKeys.all });
    void useSubjectStore.getState().loadSubjects(true);
  };

  const removeMutation = useMutation({
    mutationFn: deleteStudentSubjectPermanently,
    onSuccess: () => {
      toast.success('Đã xóa vĩnh viễn môn học');
      setRemoving(null);
      invalidate();
    },
    onError: () => toast.error('Xóa môn học thất bại'),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => updateStudentSubject(id, { archived: true }),
    onSuccess: () => { toast.success('Đã lưu trữ môn học'); invalidate(); },
    onError: () => toast.error('Lưu trữ môn học thất bại'),
  });

  const askDelete = (subject: StudentSubject) => {
    setDeleteConfirm('');
    setRemoving(subject);
  };

  const pinMutation = useMutation({
    mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) => updateStudentSubject(id, { pinned }),
    onSuccess: invalidate,
    onError: () => toast.error('Thao tác thất bại'),
  });

  // Manual order (ST-01 "kéo-thả" alternative: up/down buttons) re-numbers every item's
  // displayOrder as its new array index — swapping just the two raw values would be a no-op the
  // first time (every item starts at displayOrder 0, so same-value ties break by createdAt instead).
  const moveMutation = useMutation({
    mutationFn: (reordered: StudentSubject[]) =>
      Promise.all(reordered.map((s, index) => updateStudentSubject(s._id, { displayOrder: index }))),
    onSuccess: invalidate,
    onError: () => toast.error('Sắp xếp lại thất bại'),
  });
  const moveSubject = (subject: StudentSubject, direction: -1 | 1) => {
    const index = allSubjects.findIndex((s) => s._id === subject._id);
    const target = index + direction;
    if (target < 0 || target >= allSubjects.length) return;
    const reordered = [...allSubjects];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    moveMutation.mutate(reordered);
  };

  const cards: CourseCardData[] = useMemo(
    () =>
      allSubjects.map((s) => {
        const concept = conceptOf(s);
        const conceptId = toConceptId(s.concept) ?? s._id;
        const isCustom = !s.concept;
        const goalCount = goals.filter(
          (g) => toConceptId(g.concept) === conceptId,
        ).length;
        const activePlan = plans.find(
          (p) => p.status === 'active' && p.sessions.some((sess) => sess.concept === conceptId),
        );
        const total = activePlan?.sessions.length ?? 0;
        const done = activePlan?.sessions.filter((sess) => sess.status === 'done').length ?? 0;
        const percent = total > 0 ? Math.round((done / total) * 100) : 0;
        const remainingMinutes =
          activePlan?.sessions
            .filter((sess) => sess.status !== 'done')
            .reduce((sum, sess) => sum + sess.durationMin, 0) ?? 0;
        // "Đang ôn": a goal with status 'active' AND an active (confirmed) plan in progress.
        const activeGoalForConcept = goals.find(
          (g) =>
            toConceptId(g.concept) === conceptId &&
            (g.status ?? 'active') === 'active',
        );
        const status: CourseStatus =
          !activePlan || !activeGoalForConcept ? 'upcoming' : percent >= 100 ? 'done' : 'active';
        return {
          subject: s,
          conceptId,
          isCustom,
          name: concept?.name ?? s.customTitle ?? 'Môn học',
          description: concept?.description ?? s.customDescription,
          status,
          percent,
          remainingLessons: total - done,
          remainingMinutes,
          goalCount,
          planTitle: activePlan?.title,
          activeGoal: activeGoalForConcept
            ? {
                examName: activeGoalForConcept.examName,
                targetScore: activeGoalForConcept.targetScore,
                daysLeft: Math.ceil(
                  (new Date(activeGoalForConcept.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
                ),
              }
            : undefined,
        };
      }),
    [allSubjects, goals, plans],
  );

  const selectedSubjectId = useSubjectStore((s) => s.selectedSubjectId);

  const filtered = useMemo(() => {
    let items = cards;
    if (selectedSubjectId) items = items.filter((c) => c.conceptId === selectedSubjectId);
    if (tab !== 'all') items = items.filter((c) => c.status === tab);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter((c) => c.name.toLowerCase().includes(q));
    }
    return [...items].sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name, 'vi')
        : b.subject.createdAt.localeCompare(a.subject.createdAt),
    );
  }, [cards, selectedSubjectId, tab, search, sort]);

  const activeCount = cards.filter((c) => c.status === 'active').length;
  const doneCount = cards.filter((c) => c.status === 'done').length;
  const withPlan = cards.filter((c) => !!c.planTitle);
  const avgCompletion = withPlan.length
    ? Math.round(withPlan.reduce((sum, c) => sum + c.percent, 0) / withPlan.length)
    : 0;
  const totalSessionsDone = plans
    .filter((p) => p.status === 'active')
    .reduce((sum, p) => sum + p.sessions.filter((sess) => sess.status === 'done').length, 0);

  const conceptNameById = useMemo(() => new Map(cards.map((c) => [c.conceptId, c.name])), [cards]);

  // Course-specific "việc cần làm" list — real planned sessions + real goal deadlines merged into
  // one chronological to-do, not the Dashboard's month calendar or recent-activity widgets.
  type TodoItem = { id: string; title: string; subjectName: string; due: Date; dueLabel: string };
  const todos = useMemo<TodoItem[]>(() => {
    const now = new Date();
    const sessionTodos: TodoItem[] = plans
      .filter((p) => p.status === 'active')
      .flatMap((p) =>
        p.sessions
          .filter((sess) => sess.status === 'planned' && new Date(sess.startAt) >= now)
          .map((sess) => ({
            id: sess._id,
            title: `Hoàn thành buổi học: ${sess.title ?? conceptNameById.get(sess.concept) ?? 'Môn học'}`,
            subjectName: conceptNameById.get(sess.concept) ?? 'Môn học',
            due: new Date(sess.startAt),
            dueLabel: new Date(sess.startAt).toLocaleDateString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
            }),
          })),
      );
    const goalTodos: TodoItem[] = goals.map((g) => ({
      id: g._id,
      title: `Mục tiêu: ${g.title}`,
      subjectName:
        conceptNameById.get(toConceptId(g.concept) ?? '') ?? 'Môn học',
      due: new Date(g.deadline),
      dueLabel: new Date(g.deadline).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
    }));
    return [...sessionTodos, ...goalTodos].sort((a, b) => a.due.getTime() - b.due.getTime()).slice(0, 5);
  }, [plans, goals, conceptNameById]);

  // Real overall-progress-over-time: mastery score history (real `at` timestamps from the
  // learning-history API), scoped to this student's enrolled subjects, forward-filled into evenly
  // spaced buckets and averaged across concepts — not per-course % values joined into a line.
  const enrolledConceptIds = useMemo(() => new Set(cards.map((c) => c.conceptId)), [cards]);
  const progressSeries = useMemo(() => {
    type Point = { at: number; score: number };
    const byConcept = new Map<string, Point[]>();
    (masteryReport ?? []).forEach((entry) => {
      const conceptId = toConceptId(entry.concept);
      if (!conceptId || !enrolledConceptIds.has(conceptId)) return;
      const points = entry.history
        .filter((h): h is typeof h & { at: string } => !!h.at)
        .map((h) => ({ at: new Date(h.at).getTime(), score: h.score }))
        .sort((a, b) => a.at - b.at);
      if (points.length) byConcept.set(conceptId, points);
    });

    const hasHistory = byConcept.size > 0;
    const rangeDays = Number(progressRange);
    const bucketDays = rangeDays <= 7 ? 1 : rangeDays <= 30 ? 7 : 14;
    const bucketCount = Math.round(rangeDays / bucketDays);
    const now = new Date();
    now.setHours(23, 59, 59, 999);

    const points = Array.from({ length: bucketCount }, (_, i) => {
      const bucketEnd = new Date(now);
      bucketEnd.setDate(bucketEnd.getDate() - (bucketCount - 1 - i) * bucketDays);
      const ts = bucketEnd.getTime();

      const latestScores: number[] = [];
      byConcept.forEach((pts) => {
        const upToNow = pts.filter((p) => p.at <= ts);
        if (upToNow.length) latestScores.push(upToNow[upToNow.length - 1].score);
      });
      const avg = latestScores.length
        ? Math.round(latestScores.reduce((s, v) => s + v, 0) / latestScores.length)
        : null;

      return {
        label: bucketEnd.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
        percent: avg,
      };
    });

    return { hasHistory, points };
  }, [masteryReport, enrolledConceptIds, progressRange]);

  return (
    <AppShell
      menu={studentMenu}
      title="Khoá học của tôi"
      breadcrumb={['Trang chủ', 'Khoá học của tôi']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Môn học của tôi</h1>
          <p className="text-sm text-muted-foreground">Theo dõi tiến độ và quản lý các môn học của bạn.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setTrashOpen(true)}>
            <History className="h-4 w-4" /> Đã xóa gần đây
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setArchivedOpen(true)}>
            <Archive className="h-4 w-4" /> Đã lưu trữ
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => navigate(`${PATHS.student.planner}?openGoal=1`)}>
            <Target className="h-4 w-4" /> Thiết lập mục tiêu ôn thi
          </Button>
          <AddSubjectMenu
            label="Thêm môn"
            onPickCatalog={() => setCatalogOpen(true)}
            onPickCustom={() => setCustomOpen(true)}
          />
        </div>
      </div>

      {openDraft && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-primary/30 bg-primary-soft p-3 text-sm">
          <span className="text-foreground">
            Nháp chưa hoàn tất: Mục tiêu "{openDraft.title || openDraft.examName || 'Chưa đặt tên'}" (đang
            ở bước {Math.min(openDraft.wizardStep ?? 1, 6)}/6)
          </span>
          <Button type="button" size="sm" onClick={() => navigate(`${PATHS.student.planner}?openGoal=1`)}>
            Tiếp tục thiết lập
          </Button>
        </div>
      )}

      {allSubjects.length > 0 && (
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={GraduationCap}
            label="Môn học đang theo học"
            value={allSubjects.length}
            tone="blue"
          />
          <StatCard
            icon={CheckCircle2}
            label="Tỷ lệ hoàn thành trung bình"
            value={avgCompletion}
            suffix="%"
            tone="mint"
          />
          <StatCard icon={Clock} label="Buổi học đã hoàn thành" value={totalSessionsDone} tone="amber" />
        </div>
      )}

      {allSubjects.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <GraduationCap className="h-8 w-8" />
          </span>
          <h2 className="text-lg font-bold text-foreground">Chưa có môn học nào</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Thêm một môn từ danh mục chung để bắt đầu đặt mục tiêu và xây lộ trình học tập.
          </p>
          <AddSubjectMenu
            label="Thêm môn đầu tiên"
            onPickCatalog={() => setCatalogOpen(true)}
            onPickCustom={() => setCustomOpen(true)}
          />
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Tabs className="w-full min-w-0 sm:w-auto" value={tab} onValueChange={(v) => setTab(v as 'all' | 'active' | 'done')}>
              <TabsList className="grid h-auto w-full grid-cols-3 sm:inline-flex sm:h-10 sm:w-auto">
                {(['all', 'active', 'done'] as const).map((t) => (
                  <TabsTrigger key={t} value={t} className="min-w-0 whitespace-normal px-1 text-center text-xs sm:whitespace-nowrap sm:px-3 sm:text-sm">
                    {TAB_LABEL[t]} ({t === 'all' ? cards.length : t === 'active' ? activeCount : doneCount})
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              <label className="relative w-full max-w-[200px]">
                <span className="sr-only">Tìm môn học</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm môn học..."
                  className="h-9 w-full rounded-control border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <GlobalSubjectFilter compact />
              <Select value={sort} onValueChange={(v) => setSort(v as 'newest' | 'name')}>
                <SelectTrigger className="h-9 w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Mới nhất</SelectItem>
                  <SelectItem value="name">Tên A-Z</SelectItem>
                </SelectContent>
              </Select>
              <button
                type="button"
                onClick={() => setViewAll((v) => !v)}
                className="ml-1 text-sm font-medium text-primary hover:underline"
              >
                {viewAll ? 'Thu gọn' : 'Xem tất cả'} <span aria-hidden>→</span>
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Không có môn học nào khớp với bộ lọc hiện tại.
            </p>
          ) : viewAll ? (
            <DataTablePage<CourseCardData>
              columns={[
                {
                  id: 'name',
                  accessorKey: 'name',
                  header: 'Môn học',
                  size: 260,
                  cell: ({ row }) => {
                    const c = row.original;
                    return (
                      <div>
                        <p className="font-semibold text-foreground">{c.name}</p>
                        {c.description && (
                          <p className="line-clamp-1 text-xs text-muted-foreground">{c.description}</p>
                        )}
                      </div>
                    );
                  },
                },
                {
                  id: 'status',
                  accessorKey: 'status',
                  header: 'Trạng thái',
                  size: 130,
                  cell: ({ row }) => {
                    const meta = STATUS_META[row.original.status];
                    return <StatusBadge variant={meta.variant}>{meta.label}</StatusBadge>;
                  },
                },
                {
                  id: 'percent',
                  accessorKey: 'percent',
                  header: 'Tiến độ',
                  size: 110,
                  cell: ({ row }) => <span className="font-semibold">{row.original.percent}%</span>,
                },
                {
                  id: 'remaining',
                  header: 'Còn lại',
                  accessorFn: (c) => `${c.remainingLessons} buổi`,
                  size: 130,
                  cell: ({ row }) => {
                    const dur = formatDuration(row.original.remainingMinutes);
                    return (
                      <span className="text-xs text-muted-foreground">
                        {row.original.remainingLessons} buổi{dur ? ` (${dur})` : ''}
                      </span>
                    );
                  },
                },
                {
                  id: 'goal',
                  header: 'Mục tiêu',
                  accessorFn: (c) => c.activeGoal?.examName ?? c.planTitle ?? 'Chưa có',
                  size: 180,
                  cell: ({ row }) => {
                    const g = row.original.activeGoal;
                    if (!g) return <span className="text-xs text-muted-foreground">Chưa đặt mục tiêu</span>;
                    return (
                      <span className="text-xs text-foreground">
                        {g.examName || 'Mục tiêu'} ({g.daysLeft} ngày)
                      </span>
                    );
                  },
                },
              ] satisfies ColumnDef<CourseCardData>[]}
              data={filtered}
              getRowId={(r) => r.subject._id}
              searchPlaceholder="Tìm theo tên môn học…"
              emptyLabel="Không có môn học nào."
              rowActions={[
                {
                  key: 'cta',
                  label: 'Vào học / Lộ trình',
                  icon: <PlayCircle className="h-4 w-4" />,
                  onSelect: (c) =>
                    c.goalCount === 0
                      ? navigate(`${PATHS.student.planner}?concept=${c.conceptId}`)
                      : c.status === 'active'
                        ? navigate(PATHS.student.today)
                        : navigate(PATHS.student.planner),
                },
                {
                  key: 'roadmap',
                  label: 'Xem lộ trình',
                  icon: <Target className="h-4 w-4" />,
                  onSelect: () => navigate(PATHS.student.goalRoadmap),
                },
                {
                  key: 'pin',
                  label: 'Ghim / Bỏ ghim',
                  icon: <Star className="h-4 w-4" />,
                  onSelect: (c) => pinMutation.mutate({ id: c.subject._id, pinned: !c.subject.pinned }),
                },
                {
                  key: 'edit',
                  label: 'Chỉnh sửa',
                  icon: <Pencil className="h-4 w-4" />,
                  hidden: (c) => !c.isCustom,
                  onSelect: (c) => setEditing(c.subject),
                },
                {
                  key: 'archive',
                  label: 'Lưu trữ môn học',
                  icon: <Archive className="h-4 w-4" />,
                  onSelect: (c) => setArchiving(c.subject),
                },
                {
                  key: 'remove',
                  label: 'Xóa vĩnh viễn',
                  icon: <Trash2 className="h-4 w-4" />,
                  danger: true,
                  onSelect: (c) => askDelete(c.subject),
                },
              ] satisfies RowAction<CourseCardData>[]}
            />
          ) : (
            <CourseCarousel
              items={filtered}
              renderItem={(c, i) => (
                <CourseCard
                  key={c.subject._id}
                  data={c}
                  tone={toneForIndex(i)}
                  motifIndex={i}
                  onCta={() =>
                    c.goalCount === 0
                      ? navigate(`${PATHS.student.planner}?concept=${c.conceptId}`)
                      : c.status === 'active'
                        ? navigate(PATHS.student.today)
                        : navigate(PATHS.student.planner)
                  }
                  onViewRoadmap={() => navigate(PATHS.student.goalRoadmap)}
                  onRemove={() => askDelete(c.subject)}
                  onArchive={() => setArchiving(c.subject)}
                  onEdit={() => setEditing(c.subject)}
                  onTogglePin={() => pinMutation.mutate({ id: c.subject._id, pinned: !c.subject.pinned })}
                  onMoveUp={() => moveSubject(c.subject, -1)}
                  onMoveDown={() => moveSubject(c.subject, 1)}
                  canMoveUp={allSubjects.findIndex((s) => s._id === c.subject._id) > 0}
                  canMoveDown={allSubjects.findIndex((s) => s._id === c.subject._id) < allSubjects.length - 1}
                />
              )}
            />
          )}

          <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1.35fr]">
            <Card className="flex flex-col p-5">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-foreground">Tiến độ học tập</h3>
                  <p className="text-xs text-muted-foreground">Tỷ lệ hoàn thành trung bình theo thời gian</p>
                </div>
                <Select value={progressRange} onValueChange={(v) => setProgressRange(v as '7' | '30' | '90')}>
                  <SelectTrigger className="h-8 w-[104px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="tw-scope">
                    <SelectItem value="7">7 ngày</SelectItem>
                    <SelectItem value="30">30 ngày</SelectItem>
                    <SelectItem value="90">90 ngày</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {!progressSeries.hasHistory ? (
                <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <TrendingUp className="h-4 w-4" />
                  </span>
                  <p className="max-w-xs text-xs text-muted-foreground">
                    Chưa có lịch sử tiến độ học tập nào được ghi nhận trong khoảng thời gian này.
                  </p>
                </div>
              ) : (
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={progressSeries.points}
                      margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value) => [value == null ? '—' : `${value}%`, 'Hoàn thành']}
                        labelFormatter={(label) => `Ngày ${label}`}
                        contentStyle={{
                          fontSize: 12,
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          background: 'var(--card)',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="percent"
                        name="Hoàn thành"
                        stroke="var(--primary)"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold text-foreground">Việc cần làm sắp tới</h3>
                </div>
                <span className="text-xs font-medium text-muted-foreground">{todos.length} đầu việc</span>
              </div>
              <DataTablePage<typeof todos[number]>
                columns={[
                  {
                    id: 'title',
                    accessorKey: 'title',
                    header: 'Đầu việc',
                    size: 220,
                    cell: ({ row }) => (
                      <span className="font-medium text-foreground">{row.original.title}</span>
                    ),
                  },
                  {
                    id: 'subjectName',
                    accessorKey: 'subjectName',
                    header: 'Môn học',
                    size: 160,
                    cell: ({ row }) => (
                      <span className="text-xs text-muted-foreground">{row.original.subjectName}</span>
                    ),
                  },
                  {
                    id: 'dueLabel',
                    accessorKey: 'dueLabel',
                    header: 'Hạn',
                    size: 110,
                    cell: ({ row }) => (
                      <StatusBadge variant="neutral">Hạn {row.original.dueLabel}</StatusBadge>
                    ),
                  },
                ] satisfies ColumnDef<typeof todos[number]>[]}
                data={todos}
                getRowId={(r) => r.id}
                searchPlaceholder="Tìm đầu việc sắp tới…"
                emptyLabel="Chưa có buổi học hay mục tiêu nào sắp tới."
              />
            </div>
          </div>
        </>
      )}

      <CatalogSubjectDialog
        open={catalogOpen}
        onOpenChange={setCatalogOpen}
        excludeIds={allSubjects
          .map((s) => toConceptId(s.concept))
          .filter((id): id is string => !!id)}
        onAdded={invalidate}
      />
      <CustomSubjectDialog open={customOpen} onOpenChange={setCustomOpen} onAdded={invalidate} />
      <EditSubjectDialog
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        subject={editing}
        onSaved={invalidate}
      />
      <RecoverSubjectsDialog open={trashOpen} onOpenChange={setTrashOpen} archived={false} onRestored={invalidate} />
      <RecoverSubjectsDialog open={archivedOpen} onOpenChange={setArchivedOpen} archived onRestored={invalidate} />
      <ConfirmDialog
        open={!!archiving}
        onOpenChange={(v) => !v && setArchiving(null)}
        title="Lưu trữ môn học?"
        description="Môn sẽ chuyển sang danh sách đã lưu trữ. Tiến độ, lộ trình và tài liệu vẫn được giữ để bạn có thể khôi phục."
        confirmLabel="Lưu trữ"
        destructive={false}
        onConfirm={() => archiving && archiveMutation.mutate(archiving._id)}
      />
      <Dialog open={!!removing} onOpenChange={(open) => !open && !removeMutation.isPending && setRemoving(null)}>
        <DialogContent size="sm" className="tw-scope">
          <DialogHeader><DialogTitle>Xóa vĩnh viễn môn học?</DialogTitle></DialogHeader>
          <p className="text-sm">Tài liệu, mục tiêu và tiến độ liên quan sẽ bị xóa. Hãy xuất dữ liệu cần giữ trước khi tiếp tục.</p>
          <label className="space-y-2 text-sm">
            <span>Nhập <strong>XÓA</strong> để xác nhận</span>
            <Input value={deleteConfirm} onChange={(event) => setDeleteConfirm(event.target.value)} />
          </label>
          <DialogFooter>
            <Button variant="outline" disabled={removeMutation.isPending} onClick={() => setRemoving(null)}>Hủy</Button>
            <Button variant="destructive" disabled={deleteConfirm.trim() !== 'XÓA' || removeMutation.isPending}
              onClick={() => removing && removeMutation.mutate(removing._id)}>Xóa vĩnh viễn</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
