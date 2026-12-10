import { relations } from "drizzle-orm/relations";
import { rooms, roomMembers, users, pots, media, uploadBatches } from "./schema";

export const roomMembersRelations = relations(roomMembers, ({one, many}) => ({
	room: one(rooms, {
		fields: [roomMembers.roomId],
		references: [rooms.id]
	}),
	user: one(users, {
		fields: [roomMembers.userId],
		references: [users.id]
	}),
	uploadBatches: many(uploadBatches),
}));

export const roomsRelations = relations(rooms, ({one, many}) => ({
	roomMembers: many(roomMembers),
	pots: many(pots),
	user: one(users, {
		fields: [rooms.createdBy],
		references: [users.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	roomMembers: many(roomMembers),
	rooms: many(rooms),
}));

export const potsRelations = relations(pots, ({one, many}) => ({
	room: one(rooms, {
		fields: [pots.roomId],
		references: [rooms.id]
	}),
	media: many(media),
	uploadBatches: many(uploadBatches),
}));

export const mediaRelations = relations(media, ({one}) => ({
	pot: one(pots, {
		fields: [media.potId],
		references: [pots.id]
	}),
	uploadBatch: one(uploadBatches, {
		fields: [media.batchId],
		references: [uploadBatches.id]
	}),
}));

export const uploadBatchesRelations = relations(uploadBatches, ({one, many}) => ({
	media: many(media),
	pot: one(pots, {
		fields: [uploadBatches.potId],
		references: [pots.id]
	}),
	roomMember: one(roomMembers, {
		fields: [uploadBatches.memberId],
		references: [roomMembers.id]
	}),
}));