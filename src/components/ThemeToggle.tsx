import { Moon, Sun } from 'lucide-react';

import { cn } from '@/lib/utils';
import { toggleTheme, useTheme } from '@/utils/theme';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

/** Global theme toggle button — Sun in Light Mode, Moon in Dark Mode, shared across Header,
 * LandingHeader, and AuthPage so every route controls the same global `data-theme` state. */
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
            title={label}
            aria-label={label}
            aria-pressed={isDark}
            data-testid="header-theme-toggle"
            onClick={toggleTheme}
            className={cn(
              'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-card transition-colors duration-200 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95',
              className,
            )}
          >
            <Sun
              className={cn(
                'h-5 w-5 transition-all duration-200',
                isDark ? 'rotate-90 scale-0 opacity-0 absolute' : 'rotate-0 scale-100 opacity-100',
              )}
            />
            <Moon
              className={cn(
                'h-5 w-5 transition-all duration-200',
                isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0 absolute',
              )}
            />
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="tw-scope">
          {label}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
