import { useLayoutEffect, useRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface TableScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  page: number;
  pageSize?: number;
  label?: string;
}

export function TableScrollArea({
  page,
  pageSize,
  label = 'Bảng dữ liệu',
  className,
  ...props
}: TableScrollAreaProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [page, pageSize]);

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        'relative isolate max-h-[clamp(15rem,54dvh,35rem)] min-w-0 overflow-auto [scrollbar-gutter:stable] [scrollbar-width:thin] [scrollbar-color:var(--muted-foreground)_transparent] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        className,
      )}
      {...props}
    />
  );
}
