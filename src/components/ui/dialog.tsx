import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Maximize2, Minimize2, X } from 'lucide-react';

import { cn } from '@/lib/utils';

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/** The one place a dialog's width is declared — no screen hardcodes its own `max-w-*` anymore.
 * `full` is a real fullscreen modal (section 3's "Fullscreen" size), not just a wide one. */
export type DialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

const DIALOG_SIZE_CLASS: Record<Exclude<DialogSize, 'full'>, string> = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
};

const FULLSCREEN_CLASS =
  'inset-4 left-4 top-4 translate-x-0 translate-y-0 h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-none max-h-none rounded-card border border-border overflow-hidden';

/** What the "mở rộng" toggle always expands *to* — true edge-to-edge fullscreen. */
const TRUE_FULLSCREEN_CLASS =
  'inset-0 left-0 top-0 translate-x-0 translate-y-0 h-dvh w-dvw max-w-none max-h-none rounded-none border-0 overflow-hidden';

interface DialogContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  size?: DialogSize;
  showClose?: boolean;
  /** Adds a "mở rộng" (expand-to-fullscreen) / "thu nhỏ" toggle next to the close (X) button.
   * Defaults to `false` — opt-in only for complex, multi-section, or long-content dialogs. */
  expandable?: boolean;
}

function resetBodiesToTop(container: HTMLElement | null) {
  if (!container) return;
  container.querySelectorAll<HTMLElement>('[data-dialog-body]').forEach((body) => {
    body.scrollTop = 0;
  });
}

const DialogContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, DialogContentProps>(
  ({ className, children, size = 'md', expandable = false, showClose = true, onOpenAutoFocus, ...props }, ref) => {
    const [expanded, setExpanded] = React.useState(false);
    const innerRef = React.useRef<HTMLDivElement | null>(null);
    const canExpand = expandable && size !== 'full';
    const ExpandIcon = expanded ? Minimize2 : Maximize2;

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    React.useLayoutEffect(() => {
      resetBodiesToTop(innerRef.current);
    }, []);

    React.useEffect(() => {
      const el = innerRef.current;
      if (!el) return;
      const observer = new MutationObserver(() => {
        const state = el.getAttribute('data-state');
        if (state === 'open') {
          resetBodiesToTop(el);
        } else if (state === 'closed') {
          setExpanded(false);
        }
      });
      observer.observe(el, { attributes: true, attributeFilter: ['data-state'] });
      return () => observer.disconnect();
    }, []);

    return (
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          ref={setRefs}
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            onOpenAutoFocus?.(event);
            const container = innerRef.current;
            resetBodiesToTop(container);
            requestAnimationFrame(() => {
              if (!container) return;
              const active = document.activeElement;
              const insideBody = active instanceof HTMLElement && !!active.closest('[data-dialog-body]');
              const isFormControl =
                active instanceof HTMLInputElement ||
                active instanceof HTMLTextAreaElement ||
                active instanceof HTMLSelectElement;
              if (insideBody && !isFormControl) {
                container.focus({ preventScroll: true });
              }
              resetBodiesToTop(container);
            });
          }}
          className={cn(
            'fixed z-50 box-border flex flex-col gap-4 overflow-hidden bg-card p-6 shadow-card duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 focus:outline-none',
            className,
            size === 'full'
              ? FULLSCREEN_CLASS
              : expanded
                ? TRUE_FULLSCREEN_CLASS
                : cn(
                    'left-[50%] top-[50%] w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] translate-x-[-50%] translate-y-[-50%] rounded-card border border-border',
                    DIALOG_SIZE_CLASS[size],
                  ),
          )}
          {...props}
        >
          {children}
          {/* ── Window controls: expand toggle + close — separated with a gap so they never overlap ── */}
          {(canExpand || showClose) && (
            <div className="absolute right-4 top-4 z-10 flex items-center gap-1">
              {canExpand && (
                <button
                  type="button"
                  onClick={() => setExpanded((e) => !e)}
                  title={expanded ? 'Thu nhỏ' : 'Mở rộng toàn màn hình'}
                  aria-label={expanded ? 'Thu nhỏ' : 'Mở rộng toàn màn hình'}
                  className="flex h-7 w-7 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <ExpandIcon className="h-4 w-4" />
                </button>
              )}
              {showClose && (
                <DialogPrimitive.Close
                  title="Đóng"
                  aria-label="Đóng"
                  className="flex h-7 w-7 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">Đóng</span>
                </DialogPrimitive.Close>
              )}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    );
  },
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

interface DialogBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Pass any value that identifies the current form view/step/tab to reset scroll back to top. */
  resetScrollKey?: unknown;
}

/** The dialog's independently-scrolling middle region — Header and Footer stay fixed outside it.
 * Includes safe vertical padding (`py-4`) and hairline borders so top field labels and focus rings
 * are never clipped by the header or footer. */
const DialogBody = React.forwardRef<HTMLDivElement, DialogBodyProps>(
  ({ className, resetScrollKey, ...props }, ref) => {
    const internalRef = React.useRef<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        internalRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    React.useLayoutEffect(() => {
      if (internalRef.current) {
        internalRef.current.scrollTop = 0;
      }
    }, [resetScrollKey]);

    return (
      <div
        ref={setRefs}
        data-dialog-body=""
        className={cn(
          '-mx-6 min-h-0 flex-1 overflow-y-auto overscroll-y-contain border-y border-border/60 px-6 py-4',
          className,
        )}
        {...props}
      />
    );
  },
);
DialogBody.displayName = 'DialogBody';

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex shrink-0 flex-col space-y-1.5 pr-10 text-left', className)} {...props} />
);
DialogHeader.displayName = 'DialogHeader';

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
    {...props}
  />
);
DialogFooter.displayName = 'DialogFooter';

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-lg font-semibold leading-none tracking-tight text-foreground', className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogBody,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
