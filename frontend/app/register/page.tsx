'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/field';

type Errors = Partial<Record<'displayName' | 'phone' | 'password' | 'confirmPassword' | 'terms' | 'form', string>>;

export default function RegisterPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [f, setF] = React.useState({ displayName: '', phone: '', password: '', confirmPassword: '' });
  const [terms, setTerms] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [busy, setBusy] = React.useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  function validate(): Errors {
    const e: Errors = {};
    if (f.displayName.trim().length < 2) e.displayName = 'Display name needs at least 2 characters.';
    if (!/^\+?\d{7,15}$/.test(f.phone.replace(/[^\d+]/g, ''))) e.phone = 'Enter a valid phone number, for example +91 98765 43210.';
    if (f.password.length < 8) e.password = 'Password needs at least 8 characters.';
    if (f.confirmPassword !== f.password) e.confirmPassword = "Passwords don't match.";
    if (!terms) e.terms = 'Agree to the terms and privacy policy to continue.';
    return e;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await api('/auth/register', { body: { ...f, acceptedTerms: true } });
      await qc.invalidateQueries();
      router.push('/rooms');
    } catch (err) {
      setErrors({ form: errorMessage(err) });
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto grid max-w-sm gap-6 pt-10 sm:pt-16">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted">You only need an account to start a room. Joining one never does.</p>
      </div>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field id="displayName" label="Display name" error={errors.displayName} hint="Shown next to the photos you upload.">
          <Input id="displayName" autoComplete="nickname" value={f.displayName} onChange={set('displayName')} aria-invalid={!!errors.displayName} aria-describedby={errors.displayName ? 'displayName-error' : undefined} />
        </Field>
        <Field id="phone" label="Phone number" error={errors.phone}>
          <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" value={f.phone} onChange={set('phone')} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-error' : undefined} />
        </Field>
        <Field id="password" label="Password" error={errors.password}>
          <Input id="password" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} aria-invalid={!!errors.password} aria-describedby={errors.password ? 'password-error' : undefined} />
        </Field>
        <Field id="confirmPassword" label="Confirm password" error={errors.confirmPassword}>
          <Input id="confirmPassword" type="password" autoComplete="new-password" value={f.confirmPassword} onChange={set('confirmPassword')} aria-invalid={!!errors.confirmPassword} aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined} />
        </Field>

        <div className="grid gap-1.5">
          <div className="flex items-start gap-3">
            <Checkbox id="terms" checked={terms} onCheckedChange={(v) => setTerms(v === true)} className="mt-0.5" />
            <label htmlFor="terms" className="text-sm text-muted">
              By registering, I agree to the Terms and Conditions and Privacy Policy of Snippets of Us.
            </label>
          </div>
          {errors.terms ? <p role="alert" className="text-sm text-danger">{errors.terms}</p> : null}
        </div>

        {errors.form ? <p role="alert" className="text-sm text-danger">{errors.form}</p> : null}
        <Button type="submit" size="lg" loading={busy}>Create account</Button>
      </form>
      <p className="text-sm text-muted">
        Already registered? <Link href="/login" className="font-medium text-text underline underline-offset-4">Log in</Link>
      </p>
    </section>
  );
}
