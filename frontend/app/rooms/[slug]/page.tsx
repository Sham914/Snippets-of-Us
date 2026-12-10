'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Calendar, Check, ChevronRight, Copy, FolderOpen, MapPin, Plus, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError, errorMessage } from '@/lib/api';
import { formatDates } from '@/lib/format';
import { useRoom } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/states';
import { CreatePotDialog } from '@/components/create-pot-dialog';
import { RoomAvatar } from '@/components/room-avatar';

export default function RoomPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, error, refetch } = useRoom(slug);
  const [creating, setCreating] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  if (isLoading) return <div className="grid gap-3 pt-8"><Skeleton className="h-9 w-1/2" />{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>;
  if (error || !data) {
    const denied = error instanceof ApiError && error.status === 403;
    return (
      <div className="pt-8">
        <ErrorState
          title={denied ? "You're not in this room" : "That didn't load"}
          message={errorMessage(error)}
          onRetry={denied ? undefined : () => refetch()}
          action={denied ? <Button asChild><Link href="/join">Enter a room code</Link></Button> : undefined}
        />
      </div>
    );
  }

  const { room, pots } = data;

  async function copy() {
    try { await navigator.clipboard.writeText(room.code); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { toast.error("Couldn't copy. Select the code and copy it manually."); }
  }
  async function share() {
    const text = `Join "${room.title}" on Snippets of Us with code ${room.code}: ${location.origin}/join?code=${room.code}`;
    if (navigator.share) { try { await navigator.share({ text }); } catch {} } else { await copy(); }
  }

  return (
    <section className="grid gap-6 pt-6 sm:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <RoomAvatar seed={room.slug} className="size-9" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{room.title}</h1>
            <p className="text-sm text-muted">You're in as {data.memberName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={copy} aria-label={`Copy room code ${room.code}`}>
            {copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            <span className="font-medium tracking-widest">{room.code}</span>
          </Button>
          <Button variant="outline" size="icon" onClick={share} aria-label="Share invite"><Share2 className="size-4" aria-hidden /></Button>
        </div>
      </div>

      {pots.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="size-8" aria-hidden />}
          title="No memory pots yet"
          body="Make a pot for a trip or a day out, then everyone in this room can add their photos and videos to it."
          action={<Button onClick={() => setCreating(true)}><Plus className="size-4" aria-hidden />New memory pot</Button>}
        />
      ) : (
        <ul className="overflow-hidden rounded-[var(--radius-card)] border border-dashed border-muted/60">
          {pots.map((p, i) => (
            <li key={p.id} className={i ? 'border-t border-line' : ''}>
              <Link href={`/rooms/${slug}/memories/${p.slug}`} className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-surface">
                <div className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate font-medium">{p.title}</span>
                  <span className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted">
                    <span className=" flex items-center gap-1"><MapPin className="size-3" aria-hidden />{p.destinations.join(', ')}</span>
                    <span className=" flex items-center gap-1"><Calendar className="size-3" aria-hidden />{formatDates(p.startDate, p.endDate)}</span>
                  </span>
                </div>
                <span className="text-sm text-muted tabular-nums">{p.mediaCount} {p.mediaCount === 1 ? 'file' : 'files'}</span>
                <ChevronRight className="size-4 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Button size="icon" variant="outline" aria-label="New memory pot" onClick={() => setCreating(true)}
        className="fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 size-12 rounded-full bg-surface shadow-md sm:right-[max(1.5rem,calc((100vw-64rem)/2+1.5rem))]">
        <Plus className="size-5" aria-hidden />
      </Button>
      <CreatePotDialog slug={slug} open={creating} onOpenChange={setCreating} />
    </section>
  );
}
