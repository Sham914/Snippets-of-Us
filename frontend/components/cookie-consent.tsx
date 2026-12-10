'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';

const KEY = 'sou-cookie-consent';

export function CookieConsent() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    try { setOpen(!localStorage.getItem(KEY)); } catch { setOpen(true); }
  }, []);
  if (!open) return null;
  const accept = () => {
    try { localStorage.setItem(KEY, 'all'); } catch {}
    setOpen(false);
  };
  return (
    <div role="region" aria-label="Cookie consent" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-xl flex-col gap-3 rounded-2xl border border-line bg-paper p-4 shadow-lg sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-muted">
        We use cookies to keep you signed in and remember your theme. Nothing is used for ads.
      </p>
      <Button size="sm" onClick={accept}>Accept all</Button>
    </div>
  );
}
