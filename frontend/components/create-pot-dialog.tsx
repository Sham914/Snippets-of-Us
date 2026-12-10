'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/field';
import { cn } from '@/lib/utils';

export function CreatePotDialog({ slug, open, onOpenChange }: { slug: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [title, setTitle] = React.useState('');
  const [destinations, setDestinations] = React.useState<string[]>([]);
  const [draft, setDraft] = React.useState('');
  const [range, setRange] = React.useState(false);
  const [start, setStart] = React.useState('');
  const [end, setEnd] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  function addDestination() {
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    setDestinations((d) => [...new Set([...d, ...parts])].slice(0, 10));
    setDraft('');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const finalDestinations = [...new Set([...destinations, ...draft.split(',').map((s) => s.trim()).filter(Boolean)])];
    if (title.trim().length < 2) return setError('Give the memory pot a title, like "Munnar Trip".');
    if (!finalDestinations.length) return setError('Add at least one destination.');
    if (!start) return setError(range ? 'Pick the first day of the trip.' : 'Pick the date.');
    if (range && !end) return setError('Pick the last day of the trip, or switch to a single day.');
    if (range && end < start) return setError('The end date must be on or after the start date.');
    setBusy(true);
    try {
      const pot = await api<{ slug: string }>(`/rooms/${slug}/pots`, {
        body: { title, destinations: finalDestinations, startDate: start, endDate: range ? end : null },
      });
      await Promise.all([qc.invalidateQueries({ queryKey: ['room', slug] }), qc.invalidateQueries({ queryKey: ['rooms'] })]);
      onOpenChange(false);
      setTitle(''); setDestinations([]); setDraft(''); setStart(''); setEnd(''); setRange(false); setBusy(false);
      router.push(`/rooms/${slug}/memories/${pot.slug}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const seg = (active: boolean) => cn('h-8 flex-1 rounded-md text-sm font-medium transition-colors', active ? 'bg-paper text-text shadow-sm' : 'text-muted');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader title="New memory pot" description="A pot holds the photos and videos from one trip or day out." />
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <Field id="pot-title" label="Title">
            <Input id="pot-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Munnar Trip" autoFocus />
          </Field>

          <div className="grid gap-1.5">
            <label htmlFor="pot-dest" className="text-sm font-medium">Destinations</label>
            {destinations.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {destinations.map((d) => (
                  <li key={d} className="flex items-center gap-1 rounded-full bg-surface py-1 pr-1.5 pl-3 text-sm">
                    {d}
                    <button type="button" aria-label={`Remove ${d}`} className="rounded-full p-0.5 hover:bg-line" onClick={() => setDestinations(destinations.filter((x) => x !== d))}><X className="size-3.5" aria-hidden /></button>
                  </li>
                ))}
              </ul>
            )}
            <Input id="pot-dest" value={draft} placeholder="Type a place, press Enter" enterKeyHint="done"
              onChange={(e) => setDraft(e.target.value)} onBlur={addDestination}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addDestination(); } }} />
            <p className="text-sm text-muted">Add more than one if the trip covers several places.</p>
          </div>

          <div className="grid gap-2">
            <span className="text-sm font-medium">When</span>
            <div className="flex gap-1 rounded-lg bg-surface p-1" role="group" aria-label="Date type">
              <button type="button" className={seg(!range)} aria-pressed={!range} onClick={() => setRange(false)}>Single day</button>
              <button type="button" className={seg(range)} aria-pressed={range} onClick={() => setRange(true)}>Date range</button>
            </div>
            <div className={cn('grid gap-2', range && 'grid-cols-2')}>
              <Input type="date" aria-label={range ? 'Start date' : 'Date'} value={start} onChange={(e) => setStart(e.target.value)} />
              {range && <Input type="date" aria-label="End date" min={start || undefined} value={end} onChange={(e) => setEnd(e.target.value)} />}
            </div>
          </div>

          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" size="lg" loading={busy}>Create memory pot</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
