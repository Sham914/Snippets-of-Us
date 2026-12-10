import { customAlphabet } from 'nanoid';

// No 0/O/1/l/i so codes are easy to read out loud or type from a screenshot.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const randomCode = customAlphabet(ALPHABET, 6);
const randomSuffix = customAlphabet(ALPHABET, 4);

export const generateRoomCode = () => randomCode();

export const normalizeCode = (raw: string) => raw.trim().toLowerCase();
export const isValidCode = (code: string) => /^[a-z0-9]{6,32}$/.test(code);

export function slugify(text: string, fallback: string): string {
  const base = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return `${base || fallback}-${randomSuffix()}`;
}

export const isUniqueViolation = (err: unknown): boolean => {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === '23505' || e?.cause?.code === '23505';
};
