'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Shuffle, X } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/field';

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => ALPHABET[n % ALPHABET.length]).join('').toUpperCase();

type CodeState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export function CreateRoomDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [title, setTitle] = React.useState('');
  const [code, setCode] = React.useState('');
  const [state, setState] = React.useState<CodeState>('idle');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { if (open && !code) setCode(randomCode()); }, [open, code]);

  // Check the code against the server (debounced) so "Create room" stays disabled while it's taken.
  React.useEffect(() => {
    const value = code.trim();
    if (!value) return setState('idle');
    if (!/^[a-zA-Z0-9]{6,32}$/.test(value)) return setState('invalid');
    setState('checking');
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/rooms/code-available?code=${encodeURIComponent(value)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { available: boolean };
        setState(data.available ? 'available' : 'taken');
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setState('idle');
      }
    }, 350);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [code]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const room = await api<{ slug: string }>('/rooms', { body: { title, code } });
      await qc.invalidateQueries({ queryKey: ['rooms'] });
      onOpenChange(false);
      router.push(`/rooms/${room.slug}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const codeMessage = {
    idle: '', checking: 'Checking…', available: 'This code is available.', taken: 'That code is already taken. Try another one.',
    invalid: 'Use at least 6 letters or numbers, with no spaces or symbols.',
  }[state];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader title="Create a room" description="A room is a private space for one group. Share its code so friends can join." />
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <Field id="room-title" label="Room name">
            <Input id="room-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Plus Two Buddies" autoFocus />
          </Field>
          <div className="grid gap-1.5">
            <label htmlFor="room-code" className="text-sm font-medium">Room code</label>
            <div className="flex gap-2">
              <Input id="room-code" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false}
                aria-invalid={state === 'taken' || state === 'invalid'} aria-describedby="room-code-status" className="font-medium tracking-widest uppercase" />
              <Button type="button" variant="outline" size="icon" aria-label="Generate a new code" onClick={() => setCode(randomCode())}>
                <Shuffle className="size-4" aria-hidden />
              </Button>
            </div>
            <p id="room-code-status" aria-live="polite" className={`flex items-center gap-1.5 text-sm ${state === 'taken' || state === 'invalid' ? 'text-danger' : state === 'available' ? 'text-success' : 'text-muted'}`}>
              {state === 'checking' ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : state === 'available' ? <Check className="size-3.5" aria-hidden /> : state === 'taken' || state === 'invalid' ? <X className="size-3.5" aria-hidden /> : null}
              {codeMessage || 'Not case sensitive.'}
            </p>
          </div>
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" size="lg" loading={busy} disabled={state !== 'available' || title.trim().length < 2}>Create room</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
