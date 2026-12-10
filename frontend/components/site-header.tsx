'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { api } from '@/lib/api';
import { useMe } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';

export function SiteHeader() {
  const { data: me } = useMe();
  const router = useRouter();
  const qc = useQueryClient();

  async function logout() {
    await api('/auth/logout', { method: 'POST', body: {} }).catch(() => {});
    qc.clear();
    router.push('/');
    router.refresh();
  }

  return (
    <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
      <Link href={me?.user || me?.isGuest ? '/rooms' : '/'} className="text-sm font-semibold tracking-tight">
        Snippets of Us
      </Link>
      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <Button asChild variant="ghost" size="sm"><Link href="/join">Join room</Link></Button>
        {me?.user ? (
          <Button variant="outline" size="sm" onClick={logout} aria-label={`Log out ${me.user.displayName}`}>
            <LogOut className="size-4" aria-hidden /><span className="hidden sm:inline">{me.user.displayName}</span>
          </Button>
        ) : (
          <Button asChild size="sm"><Link href="/login">Login</Link></Button>
        )}
      </div>
    </header>
  );
}
