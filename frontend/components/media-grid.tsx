'use client';

import * as React from 'react';
import { ImageOff, Play } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { uploadLabel } from '@/lib/format';
import type { Batch } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { FlatItem } from '@/components/media-viewer';

function Thumb({ item }: { item: FlatItem }) {
  const [broken, setBroken] = React.useState(false);
  if (broken) {
    const ext = item.filename.split('.').pop()?.toUpperCase();
    return (
      <div className="flex size-full flex-col items-center justify-center gap-1 bg-surface text-muted">
        <ImageOff className="size-5" aria-hidden />
        <span className="text-xs font-medium">{ext}</span>
      </div>
    );
  }
  return item.kind === 'image' ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.url} alt={item.filename} loading="lazy" decoding="async" className="size-full object-cover" onError={() => setBroken(true)} />
  ) : (
    <>
      <video src={`${item.url}#t=0.1`} preload="metadata" muted playsInline className="size-full object-cover" onError={() => setBroken(true)} />
      <span className="absolute right-1.5 bottom-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"><Play className="size-3 fill-current" aria-hidden /></span>
    </>
  );
}

export function MediaGrid({ batches, flat, selecting, selected, onToggle, onToggleBatch, onOpen }: {
  batches: Batch[]; flat: FlatItem[]; selecting: boolean; selected: Set<string>;
  onToggle: (id: string) => void; onToggleBatch: (ids: string[], on: boolean) => void; onOpen: (index: number) => void;
}) {
  const indexOf = React.useMemo(() => new Map(flat.map((f, i) => [f.id, i])), [flat]);

  return (
    <div className="grid gap-8">
      {batches.map((b) => {
        const ids = b.items.map((i) => i.id);
        const allOn = ids.every((id) => selected.has(id));
        return (
          <section key={b.id} aria-label={uploadLabel(b.uploadedBy, b.createdAt)} className="grid gap-3">
            <div className="flex items-center gap-3">
              {selecting && (
                <Checkbox checked={allOn} onCheckedChange={(v) => onToggleBatch(ids, v === true)} aria-label={`Select all from ${b.uploadedBy}`} />
              )}
              <h3 className="text-sm font-medium">{uploadLabel(b.uploadedBy, b.createdAt)}</h3>
              <span className="text-sm text-muted tabular-nums">{b.items.length}</span>
            </div>
            <ul className="grid grid-cols-3 gap-1 sm:grid-cols-4 sm:gap-1.5 md:grid-cols-5 lg:grid-cols-6">
              {b.items.map((item) => {
                const on = selected.has(item.id);
                const flatItem = flat[indexOf.get(item.id)!];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => (selecting ? onToggle(item.id) : onOpen(indexOf.get(item.id)!))}
                      aria-label={selecting ? `${on ? 'Deselect' : 'Select'} ${item.filename}` : `Open ${item.filename}`}
                      aria-pressed={selecting ? on : undefined}
                      className={cn('group relative block aspect-square w-full overflow-hidden rounded-lg bg-surface', on && 'ring-2 ring-dusk ring-offset-2 ring-offset-paper')}
                    >
                      <Thumb item={flatItem} />
                      {selecting && (
                        <span className={cn('absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-full border-2 border-white text-xs text-white shadow', on ? 'bg-dusk' : 'bg-black/30')}>
                          {on ? '✓' : ''}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
