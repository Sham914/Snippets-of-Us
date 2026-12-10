'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Me, PotDetail, RoomDetail, RoomSummary } from './types';

// Data is reused for a minute and refreshed after our own mutations,
// so navigating back and forth doesn't re-download anything.
const base = { staleTime: 60_000, refetchOnWindowFocus: false, retry: false } as const;

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/auth/me'), ...base, staleTime: 5 * 60_000 });
export const useRooms = () => useQuery({ queryKey: ['rooms'], queryFn: () => api<RoomSummary[]>('/rooms'), ...base });
export const useRoom = (slug: string) =>
  useQuery({ 
    queryKey: ['room', slug], 
    queryFn: () => api<RoomDetail>(`/rooms/${slug}`), 
    staleTime: 60_000, 
    refetchOnWindowFocus: true, 
    retry: false 
  });
export const usePot = (slug: string, potSlug: string) =>
  useQuery({ queryKey: ['pot', slug, potSlug], queryFn: () => api<PotDetail>(`/rooms/${slug}/pots/${potSlug}`), ...base });
