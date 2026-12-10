'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, Download, FileWarning, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { uploadLabel } from '@/lib/format';
import type { MediaItem } from '@/lib/types';

export interface FlatItem extends MediaItem { uploadedBy: string; uploadedAt: string }

export function MediaViewer({ items, index, onIndexChange, onClose, downloadHref }: {
  items: FlatItem[]; index: number | null; onIndexChange: (i: number) => void; onClose: () => void;
  downloadHref: (id: string) => string;
}) {
  const open = index !== null;
  const item = open ? items[index] : null;
  const [broken, setBroken] = React.useState(false);
  const touchX = React.useRef<number | null>(null);

  React.useEffect(() => setBroken(false), [index]);

  const go = React.useCallback((d: number) => {
    if (index === null) return;
    const next = index + d;
    if (next >= 0 && next < items.length) onIndexChange(next);
  }, [index, items.length, onIndexChange]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, go]);

  // Preload the next photo so swiping feels instant.
  React.useEffect(() => {
    if (index === null) return;
    const n = items[index + 1];
    if (n?.kind === 'image') { const img = new Image(); img.src = n.url; }
  }, [index, items]);

  const iconBtn = 'flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        hideClose
        aria-describedby={undefined}
        className="inset-0 max-h-none rounded-none bg-black p-0 text-white sm:top-0 sm:left-0 sm:h-dvh sm:w-screen sm:max-w-none sm:translate-x-0 sm:translate-y-0 sm:rounded-none"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
        }}
      >
        <DialogTitle className="sr-only">{item?.filename ?? 'Viewer'}</DialogTitle>
        {item && (
          <div className="flex h-dvh flex-col">
            <div className="flex items-center justify-between gap-3 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
              <DialogPrimitive.Close className={iconBtn} aria-label="Close viewer"><X className="size-5" aria-hidden /></DialogPrimitive.Close>
              <p className="text-sm tabular-nums text-white/70">{index! + 1} / {items.length}</p>
              <a className={iconBtn} href={downloadHref(item.id)} aria-label={`Download ${item.filename}`}><Download className="size-5" aria-hidden /></a>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
              {broken ? (
                <div className="grid max-w-xs justify-items-center gap-2 text-center">
                  <FileWarning className="size-10 text-white/60" aria-hidden />
                  <p className="font-medium">We can't preview this file here</p>
                  <p className="text-sm text-white/60">Some formats, like HEIC on certain browsers, only open after download. Use the download button to save it.</p>
                </div>
              ) : item.kind === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={item.id} src={item.url} alt={item.filename} className="max-h-full max-w-full object-contain" onError={() => setBroken(true)} />
              ) : (
                <video key={item.id} src={item.url} controls playsInline autoPlay className="max-h-full max-w-full" onError={() => setBroken(true)} />
              )}
              <button className={`${iconBtn} absolute left-3 hidden sm:flex`} onClick={() => go(-1)} disabled={index === 0} aria-label="Previous"><ChevronLeft className="size-5" aria-hidden /></button>
              <button className={`${iconBtn} absolute right-3 hidden sm:flex`} onClick={() => go(1)} disabled={index === items.length - 1} aria-label="Next"><ChevronRight className="size-5" aria-hidden /></button>
            </div>

            <div className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
              <p className="truncate text-sm font-medium">{item.filename}</p>
              <p className="text-xs text-white/60">{uploadLabel(item.uploadedBy, item.uploadedAt)}</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
