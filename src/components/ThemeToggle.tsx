import { Moon, Sun } from 'lucide-react';

import { cn } from '@/lib/utils';
import { toggleTheme, useTheme } from '@/utils/theme';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

/** The one theme control in the app — lives in the Header, right next to the account avatar. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';

  return (
    <TooltipProvider>
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            aria-pressed={isDark}
            data-testid="header-theme-toggle"
            onClick={toggleTheme}
            className={cn(
              'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-card transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95',
              className,
            )}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="tw-scope">
          {label}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
