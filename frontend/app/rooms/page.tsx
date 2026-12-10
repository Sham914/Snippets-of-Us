'use client';

import * as React from 'react';
import Link from 'next/link';
import { Plus, DoorOpen } from 'lucide-react';
import { useMe, useRooms } from '@/lib/queries';
import { errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/states';
import { CreateRoomDialog } from '@/components/create-room-dialog';
import { RoomAvatar } from '@/components/room-avatar';

export default function RoomsPage() {
  const me = useMe();
  const rooms = useRooms();
  const [creating, setCreating] = React.useState(false);
  const canCreate = Boolean(me.data?.user);

  if (me.isLoading || rooms.isLoading) {
    return <div className="grid gap-2 pt-8">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>;
  }
  if (rooms.isError) {
    return <div className="pt-8"><ErrorState message={errorMessage(rooms.error)} onRetry={() => rooms.refetch()} /></div>;
  }

  const list = rooms.data ?? [];

  return (
    <section className="pt-6 sm:pt-8">
      {list.length === 0 ? (
        <EmptyState
          icon={<DoorOpen className="size-8" aria-hidden />}
          title="No rooms yet"
          body={canCreate ? 'Create a room for your next trip, or join one with a code.' : 'Join a room with the code a friend shared, or log in to create your own.'}
          action={<>
            {canCreate ? <Button onClick={() => setCreating(true)}><Plus className="size-4" aria-hidden />Create room</Button> : <Button asChild><Link href="/login">Log in</Link></Button>}
            <Button asChild variant="outline"><Link href="/join">Join with a code</Link></Button>
          </>}
        />
      ) : (
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-dashed border-muted/60">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left">
              <tr className="h-12">
                <th scope="col" className="pl-5 font-medium">Joined room</th>
                <th scope="col" className="w-32 pr-5 text-center font-medium">Memory pots</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="h-[52px] border-t border-line transition-colors hover:bg-surface">
                  <td className="p-0 pl-5">
                    <Link href={`/rooms/${r.slug}`} className="flex h-[52px] items-center gap-3">
                      <RoomAvatar seed={r.slug} />
                      <span className="truncate font-medium">{r.title}</span>
                    </Link>
                  </td>
                  <td className="pr-5 text-center tabular-nums">{r.potCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canCreate ? (
        <Button
          size="icon" variant="outline" aria-label="Create a room" onClick={() => setCreating(true)}
          className="fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 size-12 rounded-full bg-surface shadow-md sm:right-[max(1.5rem,calc((100vw-64rem)/2+1.5rem))]"
        >
          <Plus className="size-5" aria-hidden />
        </Button>
      ) : null}
      <CreateRoomDialog open={creating} onOpenChange={setCreating} />
    </section>
  );
}
