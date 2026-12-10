'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useMe } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function Home() {
  const { data: me, isLoading } = useMe();
  const router = useRouter();
  const [code, setCode] = React.useState('');
  const signedIn = Boolean(me?.user || me?.isGuest);

  React.useEffect(() => {
    if (signedIn) router.replace('/rooms');
  }, [signedIn, router]);

  if (isLoading || signedIn) {
    return <div className="grid gap-4 pt-16"><Skeleton className="h-12 w-3/4" /><Skeleton className="h-5 w-1/2" /></div>;
  }

  return (
    <section className="grid gap-8 pt-12 sm:pt-20">
      <div className="grid max-w-xl gap-4">
        <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl">
          Every photo from the trip, in one room.
        </h1>
        <p className="text-lg text-muted">
          Stop chasing friends for their pictures. Make a room, share the code, and everyone adds their photos and videos to the same place.
        </p>
      </div>

      <form
        className="grid max-w-md gap-2 rounded-[var(--radius-card)] border border-dashed border-muted/50 p-4"
        onSubmit={(e) => { e.preventDefault(); router.push(`/join?code=${encodeURIComponent(code.trim())}`); }}
      >
        <label htmlFor="home-code" className="text-sm font-medium">Got a room code?</label>
        <div className="flex gap-2">
          <Input id="home-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. K7M2QX" autoCapitalize="characters" autoComplete="off" />
          <Button type="submit" disabled={code.trim().length < 6}>Join<ArrowRight className="size-4" aria-hidden /></Button>
        </div>
        <p className="text-sm text-muted">No account needed to join.</p>
      </form>

      <p className="text-sm text-muted">
        Want to start a room?{' '}
        <Link href="/register" className="font-medium text-text underline underline-offset-4">Create an account</Link>
        {' '}or{' '}
        <Link href="/login" className="font-medium text-text underline underline-offset-4">log in</Link>.
      </p>
    </section>
  );
}
