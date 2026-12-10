'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Calendar, CheckSquare, Download, ImageIcon, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError, errorMessage } from '@/lib/api';
import { formatDates } from '@/lib/format';
import { usePot } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/states';
import { MediaGrid } from '@/components/media-grid';
import { MediaViewer, type FlatItem } from '@/components/media-viewer';
import { UploadPanel } from '@/components/upload-panel';

const MAX_SELECTED = 500;

export default function PotPage() {
  const { slug, potSlug } = useParams<{ slug: string; potSlug: string }>();
  const { data, isLoading, error, refetch } = usePot(slug, potSlug);
  const [selecting, setSelecting] = React.useState(false);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [viewing, setViewing] = React.useState<number | null>(null);

  
  const flat = React.useMemo<FlatItem[]>(
    () => (data?.batches ?? []).flatMap((b) => b.items.map((i) => ({ ...i, uploadedBy: b.uploadedBy, uploadedAt: b.createdAt }))),
    [data],
  );

  if (isLoading) return <div className="grid gap-4 pt-8"><Skeleton className="h-9 w-1/2" /><Skeleton className="h-32" /><div className="grid grid-cols-3 gap-1">{Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div></div>;
  if (error || !data) {
    const denied = error instanceof ApiError && (error.status === 403 || error.status === 404);
    return (
      <div className="pt-8">
        <ErrorState
          title={denied ? "We can't open this memory pot" : "That didn't load"}
          message={errorMessage(error)}
          onRetry={denied ? undefined : () => refetch()}
          action={<Button asChild variant="outline"><Link href="/rooms">Back to your rooms</Link></Button>}
        />
      </div>
    );
  }

  const { pot, batches } = data;
  const base = `/api/rooms/${slug}/pots/${potSlug}`;
  const exitSelect = () => { setSelecting(false); setSelected(new Set()); };

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleBatch = (ids: string[], on: boolean) => setSelected((s) => { const n = new Set(s); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; });

  function downloadSelected() {
    if (selected.size > MAX_SELECTED) return toast.error(`Select up to ${MAX_SELECTED} files at a time, or download the whole memory pot.`);
    window.location.assign(`${base}/zip?ids=${[...selected].join(',')}`);
    toast.success('Your download is starting.');
  }
  function downloadAll() {
    window.location.assign(`${base}/zip`);
    toast.success('Your download is starting. Large pots can take a moment to begin.');
  }

  return (
    <section className="grid gap-6 pt-4 sm:pt-6">
      <div className="grid gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-3 w-fit text-muted"><Link href={`/rooms/${slug}`}><ArrowLeft className="size-4" aria-hidden />Back to room</Link></Button>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid min-w-0 gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{pot.title}</h1>
            <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted">
              <span className="flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{pot.destinations.join(', ')}</span>
              <span className="flex items-center gap-1"><Calendar className="size-3.5" aria-hidden />{formatDates(pot.startDate, pot.endDate)}</span>
            </p>
          </div>
          {flat.length > 0 && (
            <div className="flex gap-2">
              <Button variant={selecting ? 'primary' : 'outline'} onClick={() => (selecting ? exitSelect() : setSelecting(true))}>
                <CheckSquare className="size-4" aria-hidden />{selecting ? 'Done' : 'Select'}
              </Button>
              <Button variant="outline" onClick={downloadAll}><Download className="size-4" aria-hidden />Download all</Button>
            </div>
          )}
        </div>
      </div>

      <UploadPanel slug={slug} potSlug={potSlug} />

      {flat.length === 0 ? (
        <EmptyState icon={<ImageIcon className="size-8" aria-hidden />} title="Nothing here yet" body="Photos and videos that anyone in this room adds will show up here, grouped by who uploaded them." />
      ) : (
        <MediaGrid batches={batches} flat={flat} selecting={selecting} selected={selected} onToggle={toggle} onToggleBatch={toggleBatch} onOpen={setViewing} />
      )}

      {selecting && (
        <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-line bg-paper p-3 shadow-lg">
          <span className="flex-1 pl-1 text-sm font-medium tabular-nums">{selected.size ? `${selected.size} selected` : 'Tap photos to select'}</span>
          <Button variant="ghost" size="sm" onClick={() => setSelected(selected.size === flat.length ? new Set() : new Set(flat.map((f) => f.id)))}>
            {selected.size === flat.length ? 'Clear' : 'Select all'}
          </Button>
          <Button size="sm" disabled={!selected.size} onClick={downloadSelected}><Download className="size-4" aria-hidden />Download</Button>
        </div>
      )}

      <MediaViewer items={flat} index={viewing} onIndexChange={setViewing} onClose={() => setViewing(null)} downloadHref={(id) => `${base}/media/${id}/download`} />
    </section>
  );
}
