import { pgTable, index, uniqueIndex, foreignKey, uuid, text, timestamp, unique, date, bigint } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const roomMembers = pgTable("room_members", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	roomId: uuid("room_id").notNull(),
	userId: uuid("user_id"),
	displayName: text("display_name").notNull(),
	joinedAt: timestamp("joined_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("room_members_room_idx").using("btree", table.roomId.asc().nullsLast().op("uuid_ops")),
	uniqueIndex("room_members_room_user_uq").using("btree", table.roomId.asc().nullsLast().op("uuid_ops"), table.userId.asc().nullsLast().op("uuid_ops")),
	index("room_members_user_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.roomId],
			foreignColumns: [rooms.id],
			name: "room_members_room_id_rooms_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "room_members_user_id_users_id_fk"
		}).onDelete("cascade"),
]);

export const users = pgTable("users", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	displayName: text("display_name").notNull(),
	phone: text().notNull(),
	passwordHash: text("password_hash").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("users_phone_unique").on(table.phone),
]);

export const pots = pgTable("pots", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	roomId: uuid("room_id").notNull(),
	slug: text().notNull(),
	title: text().notNull(),
	destinations: text().array().notNull(),
	startDate: date("start_date").notNull(),
	endDate: date("end_date"),
	createdByName: text("created_by_name").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("pots_room_idx").using("btree", table.roomId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.roomId],
			foreignColumns: [rooms.id],
			name: "pots_room_id_rooms_id_fk"
		}).onDelete("cascade"),
	unique("pots_slug_unique").on(table.slug),
]);

export const media = pgTable("media", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	potId: uuid("pot_id").notNull(),
	batchId: uuid("batch_id").notNull(),
	key: text().notNull(),
	filename: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	kind: text().notNull(),
	status: text().default('pending').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("media_batch_idx").using("btree", table.batchId.asc().nullsLast().op("uuid_ops")),
	index("media_pot_idx").using("btree", table.potId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.potId],
			foreignColumns: [pots.id],
			name: "media_pot_id_pots_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.batchId],
			foreignColumns: [uploadBatches.id],
			name: "media_batch_id_upload_batches_id_fk"
		}).onDelete("cascade"),
	unique("media_key_unique").on(table.key),
]);

export const uploadBatches = pgTable("upload_batches", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	potId: uuid("pot_id").notNull(),
	memberId: uuid("member_id"),
	uploaderName: text("uploader_name").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("batches_pot_idx").using("btree", table.potId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.potId],
			foreignColumns: [pots.id],
			name: "upload_batches_pot_id_pots_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.memberId],
			foreignColumns: [roomMembers.id],
			name: "upload_batches_member_id_room_members_id_fk"
		}).onDelete("set null"),
]);

export const rooms = pgTable("rooms", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	slug: text().notNull(),
	code: text().notNull(),
	title: text().notNull(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "rooms_created_by_users_id_fk"
		}).onDelete("set null"),
	unique("rooms_slug_unique").on(table.slug),
	unique("rooms_code_unique").on(table.code),
]);
