import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray, or, sql, type SQL } from 'drizzle-orm';
import { DB } from '../db/db.module.js';
import type { Database } from '../db/db.module.js';
import { media, pots, roomMembers, rooms, users } from '../db/schema.js';
import { generateRoomCode, isUniqueViolation, isValidCode, normalizeCode, slugify } from '../common/ids.js';
import type { Session } from '../common/session.js';
import { StorageService } from '../storage/storage.service.js';

export interface PotInput {
  title: string;
  destinations: string[];
  startDate: string;
  endDate?: string | null;
}

@Injectable()
export class RoomsService {
  constructor(@Inject(DB) private readonly db: Database, private readonly storage: StorageService) {}

  private memberFilter(session: Session): SQL | undefined {
    const parts: SQL[] = [];
    if (session.uid) parts.push(eq(roomMembers.userId, session.uid));
    if (session.gm.length) parts.push(inArray(roomMembers.id, session.gm));
    return parts.length ? or(...parts) : undefined;
  }

  async codeStatus(raw: string) {
    const code = normalizeCode(raw);
    if (!isValidCode(code)) return { valid: false, available: false };
    const [hit] = await this.db.select({ id: rooms.id }).from(rooms).where(eq(rooms.code, code)).limit(1);
    return { valid: true, available: !hit };
  }

  async create(session: Session, input: { title: string; code?: string }) {
    if (!session.uid) throw new ForbiddenException('Log in to create a room. You can join rooms with a code without an account.');
    const [user] = await this.db.select().from(users).where(eq(users.id, session.uid)).limit(1);
    if (!user) throw new ForbiddenException('Your session expired. Log in again.');

    const customCode = input.code ? normalizeCode(input.code) : null;
    if (customCode && !isValidCode(customCode)) {
      throw new BadRequestException('Room codes need at least 6 letters or numbers, with no spaces or symbols.');
    }
    // Generated codes retry on the (very unlikely) collision; custom codes fail with a clear message.
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = customCode ?? generateRoomCode();
      try {
        return await this.db.transaction(async (tx) => {
          const [room] = await tx
            .insert(rooms)
            .values({ slug: slugify(input.title, 'room'), code, title: input.title, createdBy: user.id })
            .returning();
          await tx.insert(roomMembers).values({ roomId: room.id, userId: user.id, displayName: user.displayName });
          return this.publicRoom(room);
        });
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        if (customCode) throw new ConflictException('That room code is already taken. Try another one.');
      }
    }
    throw new ConflictException('Could not create the room. Please try again.');
  }

  async join(session: Session, rawCode: string, guestName?: string) {
    const code = normalizeCode(rawCode);
    const notFound = new NotFoundException("We couldn't find a room with that code. Check it and try again.");
    if (!isValidCode(code)) throw notFound;
    const [room] = await this.db.select().from(rooms).where(eq(rooms.code, code)).limit(1);
    if (!room) throw notFound;

    if (session.uid) {
      const [user] = await this.db.select().from(users).where(eq(users.id, session.uid)).limit(1);
      if (user) {
        await this.db
          .insert(roomMembers)
          .values({ roomId: room.id, userId: user.id, displayName: user.displayName })
          .onConflictDoNothing();
        return { room: this.publicRoom(room), gm: session.gm };
      }
    }

    if (session.gm.length) {
      const [existing] = await this.db
        .select({ id: roomMembers.id })
        .from(roomMembers)
        .where(and(eq(roomMembers.roomId, room.id), inArray(roomMembers.id, session.gm)))
        .limit(1);
      if (existing) return { room: this.publicRoom(room), gm: session.gm };
    }

    const name = guestName?.trim();
    if (!name || name.length < 2) throw new BadRequestException('Enter the name others should see next to your uploads.');
    const [member] = await this.db
      .insert(roomMembers)
      .values({ roomId: room.id, displayName: name.slice(0, 40) })
      .returning({ id: roomMembers.id });
    return { room: this.publicRoom(room), gm: [...session.gm, member.id] };
  }

  async listForSession(session: Session) {
    const filter = this.memberFilter(session);
    if (!filter) return [];
    const rows = await this.db
      .select({
        id: rooms.id,
        slug: rooms.slug,
        title: rooms.title,
        code: rooms.code,
        createdAt: rooms.createdAt,
        potCount: sql<number>`(select count(*)::int from ${pots} where ${pots.roomId} = ${rooms.id})`,
      })
      .from(roomMembers)
      .innerJoin(rooms, eq(rooms.id, roomMembers.roomId))
      .where(filter)
      .orderBy(desc(roomMembers.joinedAt));
    const seen = new Set<string>();
    return rows.filter((r) => !seen.has(r.id) && seen.add(r.id)).map((r) => ({ ...r, code: r.code.toUpperCase() }));
  }

  /** Every room/pot endpoint goes through here: no membership, no content. */
  async requireMember(session: Session, roomSlug: string) {
    const filter = this.memberFilter(session);
    const denied = new ForbiddenException("This room doesn't exist or you haven't joined it yet. Enter its room code to join.");
    if (!filter) throw denied;
    const [row] = await this.db
      .select({ room: rooms, member: roomMembers })
      .from(roomMembers)
      .innerJoin(rooms, eq(rooms.id, roomMembers.roomId))
      .where(and(eq(rooms.slug, roomSlug), filter))
      .limit(1);
    if (!row) throw denied;
    return row;
  }

  async getRoom(session: Session, slug: string) {
    const { room, member } = await this.requireMember(session, slug);
    const list = await this.db
      .select({
        id: pots.id,
        slug: pots.slug,
        title: pots.title,
        destinations: pots.destinations,
        startDate: pots.startDate,
        endDate: pots.endDate,
      })
      .from(pots)
      .where(eq(pots.roomId, room.id))
      .orderBy(desc(pots.startDate), desc(pots.createdAt));
    
    // Count media separately for each pot
    const potsWithCount = await Promise.all(
      list.map(async (pot) => {
        const [countResult] = await this.db
          .select({ count: sql<number>`count(*)::int` })
          .from(media)
          .where(and(eq(media.potId, pot.id), eq(media.status, 'ready')));
        return { ...pot, mediaCount: countResult?.count ?? 0 };
      }),
    );
    
    return { room: this.publicRoom(room), memberName: member.displayName, pots: potsWithCount };
  }

  async createPot(session: Session, roomSlug: string, input: PotInput) {
    const { room, member } = await this.requireMember(session, roomSlug);
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const [pot] = await this.db
          .insert(pots)
          .values({
            roomId: room.id,
            slug: slugify(input.title, 'pot'),
            title: input.title,
            destinations: input.destinations,
            startDate: input.startDate,
            endDate: input.endDate ?? null,
            createdByName: member.displayName,
          })
          .returning({ slug: pots.slug });
        return pot;
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
      }
    }
    throw new ConflictException('Could not create the memory pot. Please try again.');
  }

  async updatePot(session: Session, roomSlug: string, potSlug: string, input: PotInput) {
    const { pot } = await this.requirePot(session, roomSlug, potSlug);
    
    await this.db
      .update(pots)
      .set({
        title: input.title,
        destinations: input.destinations,
        startDate: input.startDate,
        endDate: input.endDate ?? null,
      })
      .where(eq(pots.id, pot.id));
    
    return { ok: true };
  }

  async deletePot(session: Session, roomSlug: string, potSlug: string) {
    const { pot } = await this.requirePot(session, roomSlug, potSlug);
    
    // Get all media keys before deleting
    const mediaFiles = await this.db
      .select({ key: media.key })
      .from(media)
      .where(eq(media.potId, pot.id));
    
    const keys = mediaFiles.map(m => m.key);
    
    // Delete all files from R2 storage first
    if (keys.length > 0) {
      try {
        const result = await this.storage.deleteFiles(keys);
        if (result.failed > 0) {
          // Some files failed to delete - log but continue
          console.error(`Failed to delete ${result.failed} of ${keys.length} files from R2 storage`);
        }
      } catch (err) {
        // R2 deletion completely failed - abort operation
        console.error('R2 deletion failed:', err);
        throw new ConflictException('Failed to delete files from storage. Please try again.');
      }
    }
    
    // Only delete from database if R2 deletion succeeded (or pot has no files)
    await this.db.delete(pots).where(eq(pots.id, pot.id));
    
    return { ok: true };
  }

  async requirePot(session: Session, roomSlug: string, potSlug: string) {
    const ctx = await this.requireMember(session, roomSlug);
    const [pot] = await this.db
      .select()
      .from(pots)
      .where(and(eq(pots.slug, potSlug), eq(pots.roomId, ctx.room.id)))
      .limit(1);
    if (!pot) throw new NotFoundException("That memory pot doesn't exist in this room.");
    return { ...ctx, pot };
  }

  private publicRoom(r: typeof rooms.$inferSelect) {
    return { id: r.id, slug: r.slug, title: r.title, code: r.code.toUpperCase(), createdAt: r.createdAt };
  }

}
