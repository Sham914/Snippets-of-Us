import { Body, Controller, Get, HttpCode, Param, Post, Query, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { z } from 'zod';
import { Sess, SessionService, type Session } from '../common/session.js';
import { parse } from '../common/validate.js';
import { RoomsService } from './rooms.service.js';

const createRoomSchema = z.object({
  title: z.string().trim().min(2, 'Give the room a name with at least 2 characters.').max(60, 'Room names can be at most 60 characters.'),
  code: z.string().trim().optional(),
});

const joinSchema = z.object({
  code: z.string().trim().min(1, 'Enter the room code.'),
  displayName: z.string().trim().max(40, 'Names can be at most 40 characters.').optional(),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a valid date.');
const potSchema = z
  .object({
    title: z.string().trim().min(2, 'Give the memory pot a title with at least 2 characters.').max(80, 'Titles can be at most 80 characters.'),
    destinations: z
      .array(z.string().trim().min(1).max(60, 'Destination names can be at most 60 characters.'))
      .min(1, 'Add at least one destination.')
      .max(10, 'You can add up to 10 destinations.'),
    startDate: isoDate,
    endDate: isoDate.nullish(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, { message: 'The end date must be on or after the start date.', path: ['endDate'] });

@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService, private readonly sessions: SessionService) {}

  @Get()
  list(@Sess() session: Session) {
    return this.rooms.listForSession(session);
  }

  @Get('code-available')
  codeAvailable(@Query('code') code = '') {
    return this.rooms.codeStatus(code);
  }

  @Post()
  create(@Sess() session: Session, @Body() body: unknown) {
    const input = parse(createRoomSchema, body);
    return this.rooms.create(session, input);
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @HttpCode(200)
  @Post('join')
  async join(@Sess() session: Session, @Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const input = parse(joinSchema, body);
    const { room, gm } = await this.rooms.join(session, input.code, input.displayName);
    this.sessions.write(res, { uid: session.uid, gm });
    return { slug: room.slug };
  }

  @Get(':slug')
  get(@Sess() session: Session, @Param('slug') slug: string) {
    return this.rooms.getRoom(session, slug);
  }

  @Post(':slug/pots')
  createPot(@Sess() session: Session, @Param('slug') slug: string, @Body() body: unknown) {
    return this.rooms.createPot(session, slug, parse(potSchema, body));
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':slug/pots/:potSlug')
  updatePot(@Sess() session: Session, @Param('slug') slug: string, @Param('potSlug') potSlug: string, @Body() body: unknown) {
    return this.rooms.updatePot(session, slug, potSlug, parse(potSchema, body));
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':slug/pots/:potSlug/delete')
  deletePot(@Sess() session: Session, @Param('slug') slug: string, @Param('potSlug') potSlug: string) {
    return this.rooms.deletePot(session, slug, potSlug);
  }
}
