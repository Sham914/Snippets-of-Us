'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, ImagePlus, RotateCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage } from '@/lib/api';
import { formatBytes } from '@/lib/format';
import { CONCURRENCY, FILE_ACCEPT, MAX_FILES, putFile, rejectReason, runPool, type UploadItem } from '@/lib/upload';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface UploadResponse { batchId: string; items: { id: string; contentType: string; uploadUrl: string }[] }

function Bar({ value, live }: { value: number; live: boolean }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full bg-dusk transition-[width] duration-200', live && 'progress-live')} style={{ width: `${value}%` }} />
    </div>
  );
}

export function UploadPanel({ slug, potSlug }: { slug: string; potSlug: string }) {
  const qc = useQueryClient();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const store = React.useRef(new Map<string, UploadItem>());
  const [, setTick] = React.useState(0);
  const [rejected, setRejected] = React.useState<string[]>([]);
  const [running, setRunning] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const flush = () => setTick((t) => t + 1);
  const items = [...store.current.values()];

  // Progress events fire constantly; repaint at ~6fps instead of on every event.
  React.useEffect(() => {
    if (!running) return;
    const t = setInterval(flush, 160);
    return () => clearInterval(t);
  }, [running]);

  React.useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  function addFiles(list: FileList | File[]) {
    const bad: string[] = [];
    let room = MAX_FILES - [...store.current.values()].filter((i) => i.status !== 'done').length;
    for (const file of Array.from(list)) {
      const reason = rejectReason(file);
      if (reason) { bad.push(`${file.name} ${reason}`); continue; }
      if (room <= 0) { bad.push(`${file.name} was skipped (up to ${MAX_FILES} files per upload)`); continue; }
      room--;
      const id = crypto.randomUUID();
      store.current.set(id, { id, file, status: 'queued', loaded: 0 });
    }
    setRejected(bad);
    flush();
    if (inputRef.current) inputRef.current.value = '';
  }

  async function start(toUpload: UploadItem[]) {
    setRunning(true);
    toUpload.forEach((i) => { i.status = 'queued'; i.loaded = 0; i.error = undefined; });
    let batch: UploadResponse;
    try {
      batch = await api<UploadResponse>(`/rooms/${slug}/pots/${potSlug}/uploads`, {
        body: { files: toUpload.map((i) => ({ name: i.file.name, type: i.file.type, size: i.file.size })) },
      });
    } catch (err) {
      toUpload.forEach((i) => { i.status = 'error'; i.error = errorMessage(err); });
      setRunning(false);
      return;
    }

    const slots = toUpload.map((item, idx) => ({ item, ...batch.items[idx] }));
    await runPool(slots, CONCURRENCY, async ({ item, uploadUrl, contentType }) => {
      item.status = 'uploading';
      try {
        await putFile(uploadUrl, item.file, contentType, (loaded) => { item.loaded = loaded; });
        item.loaded = item.file.size;
        item.status = 'done';
      } catch (err) {
        item.status = 'error';
        item.error = errorMessage(err);
      }
    });

    const okIds = slots.filter((s) => s.item.status === 'done').map((s) => s.id);
    try {
      await api(`/rooms/${slug}/pots/${potSlug}/uploads/${batch.batchId}/complete`, { body: { mediaIds: okIds } });
    } catch (err) {
      toast.error(`Your files uploaded, but we couldn't finish saving them: ${errorMessage(err)}`);
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['pot', slug, potSlug] }),
      qc.invalidateQueries({ queryKey: ['room', slug] }),
    ]);
    const failed = slots.length - okIds.length;
    if (okIds.length) toast.success(`${okIds.length} ${okIds.length === 1 ? 'file' : 'files'} added to this memory pot.`);
    if (failed) toast.error(`${failed} ${failed === 1 ? 'file' : 'files'} didn't upload. You can retry them below.`);
    setRunning(false);
    flush();
  }

  const queued = items.filter((i) => i.status === 'queued');
  const failed = items.filter((i) => i.status === 'error');
  const done = items.filter((i) => i.status === 'done');
  const totalBytes = items.reduce((n, i) => n + i.file.size, 0);
  const loadedBytes = items.reduce((n, i) => n + i.loaded, 0);
  const overall = totalBytes ? (loadedBytes / totalBytes) * 100 : 0;

  function clearFinished() {
    for (const [id, i] of store.current) if (i.status === 'done') store.current.delete(id);
    flush();
  }

  return (
    <section aria-label="Upload photos and videos" className="grid gap-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!running) addFiles(e.dataTransfer.files); }}
        className={cn(
          'flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed px-6 py-8 text-center transition-colors',
          dragging ? 'border-dusk bg-dusk/5' : 'border-muted/50',
        )}
      >
        <ImagePlus className="size-7 text-muted" aria-hidden />
        <div className="grid gap-0.5">
          <p className="font-medium">Add photos and videos</p>
          <p className="text-sm text-muted">Pick as many as you like, up to 1 GB each.</p>
        </div>
        <input ref={inputRef} type="file" multiple accept={FILE_ACCEPT} className="sr-only" tabIndex={-1} onChange={(e) => e.target.files && addFiles(e.target.files)} />
        <Button variant="outline" disabled={running} onClick={() => inputRef.current?.click()}>Choose files</Button>
      </div>

      {rejected.length > 0 && (
        <div role="alert" className="rounded-xl border border-danger/40 p-3 text-sm">
          <p className="font-medium text-danger">{rejected.length} {rejected.length === 1 ? 'file was' : 'files were'} skipped</p>
          <ul className="mt-1 list-disc pl-5 text-muted">
            {rejected.slice(0, 4).map((r, i) => <li key={i} className="break-all">{r}</li>)}
            {rejected.length > 4 && <li>and {rejected.length - 4} more</li>}
          </ul>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid gap-3 rounded-[var(--radius-card)] border border-line p-4">
          <div className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">
                {running ? `Uploading · ${done.length} of ${items.length} done` : `${items.length} ${items.length === 1 ? 'file' : 'files'} · ${formatBytes(totalBytes)}`}
              </span>
              {(running || done.length > 0) && <span className="tabular-nums text-muted">{Math.round(overall)}%</span>}
            </div>
            {(running || done.length > 0) && <Bar value={overall} live={running} />}
          </div>

          <ul className="max-h-80 divide-y divide-line overflow-y-auto" aria-live="off">
            {items.map((i) => {
              const pct = i.file.size ? (i.loaded / i.file.size) * 100 : 0;
              return (
                <li key={i.id} className="grid gap-1.5 py-2.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{i.file.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5 tabular-nums text-muted">
                      {i.status === 'done' ? <><CheckCircle2 className="size-4 text-success" aria-hidden />Done</>
                        : i.status === 'error' ? <><AlertCircle className="size-4 text-danger" aria-hidden />Failed</>
                        : i.status === 'uploading' ? `${Math.round(pct)}%` : 'Waiting'}
                      {!running && i.status === 'queued' && (
                        <button aria-label={`Remove ${i.file.name}`} className="rounded p-0.5 hover:bg-surface" onClick={() => { store.current.delete(i.id); flush(); }}><X className="size-4" aria-hidden /></button>
                      )}
                    </span>
                  </div>
                  {(i.status === 'uploading' || i.status === 'done') && <Bar value={i.status === 'done' ? 100 : pct} live={i.status === 'uploading'} />}
                  {i.status === 'error' && <p className="text-sm text-danger">{i.error}</p>}
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center gap-2">
            {queued.length > 0 && <Button loading={running} onClick={() => start(queued)}>Upload {queued.length} {queued.length === 1 ? 'file' : 'files'}</Button>}
            {!running && failed.length > 0 && <Button variant="outline" onClick={() => start(failed)}><RotateCw className="size-4" aria-hidden />Retry {failed.length} failed</Button>}
            {!running && done.length > 0 && <Button variant="ghost" onClick={clearFinished}>Clear finished</Button>}
          </div>
        </div>
      )}
    </section>
  );
}
