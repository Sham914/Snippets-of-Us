export interface User { id: string; displayName: string; phone: string }
export interface Me { user: User | null; isGuest: boolean }

export interface RoomSummary { id: string; slug: string; title: string; code: string; potCount: number; createdAt: string }
export interface PotSummary {
  id: string; slug: string; title: string; destinations: string[];
  startDate: string; endDate: string | null; mediaCount: number;
}
export interface RoomDetail {
  room: { id: string; slug: string; title: string; code: string; createdAt: string };
  memberName: string;
  pots: PotSummary[];
}

export interface MediaItem {
  id: string; filename: string; mime: string; size: number; kind: 'image' | 'video'; url: string;
}
export interface Batch { id: string; uploadedBy: string; createdAt: string; items: MediaItem[] }
export interface PotDetail { pot: PotSummary; batches: Batch[] }
