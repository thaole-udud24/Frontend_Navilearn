import { GraduationCap } from 'lucide-react';

// NaviLearn's one wordmark, shared with the admin/student Sidebar — never a page-local logo.
export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#4e88d9] text-white shadow-sm shadow-[#4e88d9]/25">
        <GraduationCap className="h-4.5 w-4.5" />
      </span>
      <span className={`nl-heading text-lg font-bold tracking-tight ${dark ? 'text-white' : 'text-[var(--text-primary)]'}`}>
        NaviLearn
      </span>
    </span>
  );
}
