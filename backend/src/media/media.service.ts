import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { ZipArchive } from 'archiver';
import type { Response } from 'express';
import { DB } from '../db/db.module.js';
import type { Database } from '../db/db.module.js';
import { media, uploadBatches } from '../db/schema.js';
import type { Session } from '../common/session.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { StorageService } from '../storage/storage.service.js';

export const MAX_FILE_BYTES = 1024 * 1024 * 1024; // 1 GB
export const MAX_FILES_PER_UPLOAD = 1000;

const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'heic', 'heif', 'webp', 'svg', 'gif', 'avif', 'bmp', 'tif', 'tiff']);
const VIDEO_EXT = new Set(['mp4', 'mov', 'mkv', 'webm', 'avi', 'mpeg', 'mpg', 'm4v', '3gp', 'wmv']);
const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp',
  svg: 'image/svg+xml', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff',
  mp4: 'video/mp4', mov: 'video/quicktime', mkv: 'video/x-matroska', webm: 'video/webm', avi: 'video/x-msvideo',
  mpeg: 'video/mpeg', mpg: 'video/mpeg', m4v: 'video/x-m4v', '3gp': 'video/3gpp', wmv: 'video/x-ms-wmv',
};

export interface FileInput {
  name: string;
  type: string;
  size: number;
}

@Injectable()
export class MediaService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly rooms: RoomsService,
    private readonly storage: StorageService,
  ) {}

  async getPot(session: Session, roomSlug: string, potSlug: string) {
    const { pot } = await this.rooms.requirePot(session, roomSlug, potSlug);
    const rows = await this.db
      .select({
        id: media.id,
        key: media.key,
        filename: media.filename,
        mime: media.mime,
        size: media.size,
        kind: media.kind,
        batchId: uploadBatches.id,
        uploadedBy: uploadBatches.uploaderName,
        batchCreatedAt: uploadBatches.createdAt,
      })
      .from(media)
      .innerJoin(uploadBatches, eq(uploadBatches.id, media.batchId))
      .where(and(eq(media.potId, pot.id), eq(media.status, 'ready')))
      .orderBy(desc(uploadBatches.createdAt), desc(media.createdAt), asc(media.filename));

    const urls = await Promise.all(rows.map((r) => this.storage.viewUrl(r.key)));
    const batches = new Map<string, { id: string; uploadedBy: string; createdAt: Date; items: unknown[] }>();
    rows.forEach((r, i) => {
      let b = batches.get(r.batchId);
      if (!b) batches.set(r.batchId, (b = { id: r.batchId, uploadedBy: r.uploadedBy, createdAt: r.batchCreatedAt, items: [] }));
      b.items.push({ id: r.id, filename: r.filename, mime: r.mime, size: r.size, kind: r.kind, url: urls[i] });
    });

    return {
      pot: {
        id: pot.id, slug: pot.slug, title: pot.title, destinations: pot.destinations,
        startDate: pot.startDate, endDate: pot.endDate, mediaCount: rows.length,
      },
      batches: [...batches.values()],
    };
  }

  async createUpload(session: Session, roomSlug: string, potSlug: string, files: FileInput[]) {
    const { room, pot, member } = await this.rooms.requirePot(session, roomSlug, potSlug);
    if (files.length > MAX_FILES_PER_UPLOAD) {
      throw new BadRequestException(`You can upload up to ${MAX_FILES_PER_UPLOAD} files at a time.`);
    }

    const prepared = files.map((f) => {
      const ext = extname(f.name).slice(1).toLowerCase();
      if (f.size <= 0) throw new BadRequestException(`"${f.name}" is empty.`);
      if (f.size > MAX_FILE_BYTES) throw new BadRequestException(`"${f.name}" is larger than 1 GB.`);
      const kind = f.type.startsWith('image/') || IMAGE_EXT.has(ext) ? 'image'
        : f.type.startsWith('video/') || VIDEO_EXT.has(ext) ? 'video' : null;
      if (!kind) throw new BadRequestException(`"${f.name}" isn't a photo or video we can store.`);
      // Some browsers send an empty type for HEIC/MKV, so fall back to the extension.
      const contentType = f.type || MIME_BY_EXT[ext] || (kind === 'image' ? 'image/jpeg' : 'video/mp4');
      const id = randomUUID();
      return { id, name: f.name.slice(0, 255), size: f.size, kind, contentType, key: `${room.id}/${pot.id}/${id}${ext ? `.${ext}` : ''}` } as const;
    });

    const [batch] = await this.db
      .insert(uploadBatches)
      .values({ potId: pot.id, memberId: member.id, uploaderName: member.displayName })
      .returning({ id: uploadBatches.id });

    await this.db.insert(media).values(
      prepared.map((p) => ({
        id: p.id, potId: pot.id, batchId: batch.id, key: p.key, filename: p.name,
        mime: p.contentType, size: p.size, kind: p.kind,
      })),
    );

    const items = await Promise.all(
      prepared.map(async (p) => ({ id: p.id, contentType: p.contentType, uploadUrl: await this.storage.uploadUrl(p.key, p.contentType) })),
    );
    return { batchId: batch.id, items };
  }

  async completeUpload(session: Session, roomSlug: string, potSlug: string, batchId: string, mediaIds: string[]) {
    const { pot } = await this.rooms.requirePot(session, roomSlug, potSlug);
    if (mediaIds.length) {
      await this.db
        .update(media)
        .set({ status: 'ready' })
        .where(and(eq(media.batchId, batchId), eq(media.potId, pot.id), inArray(media.id, mediaIds)));
    }
    // A batch where nothing arrived shouldn't show up as an empty "Uploaded by" section.
    const [anyReady] = await this.db
      .select({ id: media.id })
      .from(media)
      .where(and(eq(media.batchId, batchId), eq(media.status, 'ready')))
      .limit(1);
    if (!anyReady) await this.db.delete(uploadBatches).where(and(eq(uploadBatches.id, batchId), eq(uploadBatches.potId, pot.id)));
    return { ok: true };
  }

  async downloadUrl(session: Session, roomSlug: string, potSlug: string, mediaId: string) {
    const { pot } = await this.rooms.requirePot(session, roomSlug, potSlug);
    const [row] = await this.db
      .select()
      .from(media)
      .where(and(eq(media.id, mediaId), eq(media.potId, pot.id), eq(media.status, 'ready')))
      .limit(1);
    if (!row) throw new NotFoundException("That file isn't available anymore.");
    return this.storage.downloadUrl(row.key, row.filename);
  }

  /** Streams a zip (stored, not compressed: photos/videos are already compressed, so this is fastest). */
  async zip(session: Session, roomSlug: string, potSlug: string, ids: string[] | null, res: Response) {
    const { pot } = await this.rooms.requirePot(session, roomSlug, potSlug);
    const conditions = [eq(media.potId, pot.id), eq(media.status, 'ready')];
    if (ids) conditions.push(inArray(media.id, ids));
    const rows = await this.db
      .select({ key: media.key, filename: media.filename, uploadedBy: uploadBatches.uploaderName })
      .from(media)
      .innerJoin(uploadBatches, eq(uploadBatches.id, media.batchId))
      .where(and(...conditions))
      .orderBy(asc(uploadBatches.createdAt), asc(media.filename));
    if (!rows.length) throw new NotFoundException('There are no files to download yet.');

    const safe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'file';
    const folder = safe(pot.title);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(folder)}.zip`);

    const archive = new ZipArchive({ store: true, forceZip64: true });
    archive.on('error', () => res.destroy());
    res.on('close', () => archive.abort());
    archive.pipe(res);

    const used = new Set<string>();
    for (const row of rows) {
      let name = `${folder}/${safe(row.uploadedBy)}/${safe(row.filename)}`;
      for (let n = 2; used.has(name.toLowerCase()); n++) {
        const dot = row.filename.lastIndexOf('.');
        const base = dot > 0 ? row.filename.slice(0, dot) : row.filename;
        const ext = dot > 0 ? row.filename.slice(dot) : '';
        name = `${folder}/${safe(row.uploadedBy)}/${safe(`${base} (${n})${ext}`)}`;
      }
      used.add(name.toLowerCase());
      archive.append(await this.storage.stream(row.key), { name });
    }
    await archive.finalize();
  }
}
