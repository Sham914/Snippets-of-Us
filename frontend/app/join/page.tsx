'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { useMe } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/field';

function JoinForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [code, setCode] = React.useState(useSearchParams().get('code') ?? '');
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const needsName = !me?.user;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (code.trim().length < 6) return setError('Room codes have at least 6 letters or numbers.');
    if (needsName && name.trim().length < 2) return setError('Enter the name others should see next to your uploads.');
    setBusy(true);
    try {
      const { slug } = await api<{ slug: string }>('/rooms/join', { body: { code, displayName: name || undefined } });
      await qc.invalidateQueries();
      router.push(`/rooms/${slug}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <Field id="code" label="Room code" hint="Not case sensitive.">
        <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="e.g. K7M2QX" className="font-medium tracking-widest uppercase" />
      </Field>
      {needsName ? (
        <Field id="name" label="Your name" hint="Shown next to the photos you upload.">
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
        </Field>
      ) : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <Button type="submit" size="lg" loading={busy}>Join room</Button>
    </form>
  );
}

export default function JoinPage() {
  return (
    <section className="mx-auto grid max-w-sm gap-6 pt-10 sm:pt-16">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Join a room</h1>
        <p className="text-sm text-muted">Enter the code your friend shared. No account needed.</p>
      </div>
      <React.Suspense><JoinForm /></React.Suspense>
    </section>
  );
}
