'use client'

import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Inline script for <head>: applies the saved or system theme before first paint. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('wallu:theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){}})()`;

export function ThemeToggle() {
  const toggle = () => {
    const dark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('wallu:theme', dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  return (
    <Button variant="ghost" size="icon" className="size-8 sm:size-9" onClick={toggle} aria-label="Toggle dark mode" title="Toggle dark mode">
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block" />
    </Button>
  );
}
