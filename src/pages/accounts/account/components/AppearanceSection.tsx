import { Moon, Sun } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { applyTheme, useTheme, type ThemeMode } from '@/utils/theme';

export function AppearanceSection() {
  const mode = useTheme();

  const choose = (next: ThemeMode) => {
    applyTheme(next);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Giao diện</h2>
        <p className="mt-1 text-sm text-muted-foreground">Chọn giao diện sáng hoặc tối cho trình duyệt này.</p>
      </div>
      <div className="flex gap-2">
        <Button type="button" variant={mode === 'light' ? 'default' : 'outline'} onClick={() => choose('light')}>
          <Sun className="h-4 w-4" /> Sáng
        </Button>
        <Button type="button" variant={mode === 'dark' ? 'default' : 'outline'} onClick={() => choose('dark')}>
          <Moon className="h-4 w-4" /> Tối
        </Button>
      </div>
    </div>
  );
}
