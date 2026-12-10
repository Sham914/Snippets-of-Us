import { BadRequestException } from '@nestjs/common';
import type { ZodType } from 'zod';

/** Parse a request body and surface the first problem as a readable 400 message. */
export function parse<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues[0]?.message ?? 'Some details are missing or invalid.');
  }
  return result.data;
}

export const normalizePhone = (raw: string) => raw.replace(/[^\d+]/g, '');
