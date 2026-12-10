import { index, pgTable, text, timestamp, uuid, date, bigint, uniqueIndex } from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  displayName: text('display_name').notNull(),
  phone: text('phone').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
});

export const rooms = pgTable('rooms', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  // Always stored lowercase so "Sham" and "sham" are the same room code.
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
});

// Registered users and guests (userId = null) are both members of a room.
export const roomMembers = pgTable(
  'room_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    roomId: uuid('room_id').notNull().references(() => rooms.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    displayName: text('display_name').notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('room_members_room_idx').on(t.roomId),
    index('room_members_user_idx').on(t.userId),
    uniqueIndex('room_members_room_user_uq').on(t.roomId, t.userId),
  ],
);

export const pots = pgTable(
  'pots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    roomId: uuid('room_id').notNull().references(() => rooms.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    destinations: text('destinations').array().notNull(),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    endDate: date('end_date', { mode: 'string' }),
    createdByName: text('created_by_name').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('pots_room_idx').on(t.roomId)],
);

// One batch = one person's upload session, shown as "Uploaded by X at ...".
export const uploadBatches = pgTable(
  'upload_batches',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    potId: uuid('pot_id').notNull().references(() => pots.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id').references(() => roomMembers.id, { onDelete: 'set null' }),
    uploaderName: text('uploader_name').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('batches_pot_idx').on(t.potId)],
);

export const media = pgTable(
  'media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    potId: uuid('pot_id').notNull().references(() => pots.id, { onDelete: 'cascade' }),
    batchId: uuid('batch_id').notNull().references(() => uploadBatches.id, { onDelete: 'cascade' }),
    key: text('key').notNull().unique(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    size: bigint('size', { mode: 'number' }).notNull(),
    kind: text('kind', { enum: ['image', 'video'] }).notNull(),
    status: text('status', { enum: ['pending', 'ready'] }).notNull().default('pending'),
    createdAt: createdAt(),
  },
  (t) => [index('media_pot_idx').on(t.potId), index('media_batch_idx').on(t.batchId)],
);
