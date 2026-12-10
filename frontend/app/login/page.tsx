'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/field';

export default function LoginPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [phone, setPhone] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!phone.trim() || !password) return setError('Enter your phone number and password.');
    setBusy(true);
    try {
      await api('/auth/login', { body: { phone, password } });
      await qc.invalidateQueries();
      router.push('/rooms');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto grid max-w-sm gap-6 pt-10 sm:pt-16">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
        <p className="text-sm text-muted">Welcome back. Your rooms are waiting.</p>
      </div>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field id="phone" label="Phone number">
          <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
        </Field>
        <Field id="password" label="Password">
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        <Button type="submit" size="lg" loading={busy}>Log in</Button>
      </form>
      <p className="text-sm text-muted">
        New here? <Link href="/register" className="font-medium text-text underline underline-offset-4">Create an account</Link>
      </p>
    </section>
  );
}
