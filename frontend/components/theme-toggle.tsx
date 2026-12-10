'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

/** The pill switch from the landing design. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className="relative h-6 w-11 rounded-full border border-text/80 bg-paper transition-colors"
    >
      <span
        className={`absolute top-0.5 left-0.5 flex size-4.5 items-center justify-center rounded-full border border-text/80 bg-paper transition-transform ${dark ? 'translate-x-5' : ''}`}
      >
        {dark ? <Moon className="size-3" aria-hidden /> : <Sun className="size-3" aria-hidden />}
      </span>
    </button>
  );
}
