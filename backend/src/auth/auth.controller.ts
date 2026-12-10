import { Body, ConflictException, Controller, Get, HttpCode, Inject, Post, Res, UnauthorizedException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import type { Response } from 'express';
import { z } from 'zod';
import { DB } from '../db/db.module.js';
import type { Database } from '../db/db.module.js';
import { users } from '../db/schema.js';
import { isUniqueViolation } from '../common/ids.js';
import { Sess, SessionService, type Session } from '../common/session.js';
import { normalizePhone, parse } from '../common/validate.js';

const phone = z
  .string({ error: 'Enter your phone number.' })
  .transform(normalizePhone)
  .refine((v) => /^\+?\d{7,15}$/.test(v), 'Enter a valid phone number, for example +91 98765 43210.');

const registerSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Display name needs at least 2 characters.').max(40, 'Display name can be at most 40 characters.'),
    phone,
    password: z.string().min(8, 'Password needs at least 8 characters.').max(72, 'Password can be at most 72 characters.'),
    confirmPassword: z.string(),
    acceptedTerms: z.literal(true, { error: 'Agree to the terms and privacy policy to continue.' }),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords don't match.", path: ['confirmPassword'] });

const loginSchema = z.object({ phone, password: z.string().min(1, 'Enter your password.') });

@Controller('auth')
export class AuthController {
  constructor(@Inject(DB) private readonly db: Database, private readonly sessions: SessionService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  async register(@Body() body: unknown, @Sess() session: Session, @Res({ passthrough: true }) res: Response) {
    const input = parse(registerSchema, body);
    const passwordHash = await bcrypt.hash(input.password, 10);
    try {
      const [user] = await this.db
        .insert(users)
        .values({ displayName: input.displayName, phone: input.phone, passwordHash })
        .returning({ id: users.id, displayName: users.displayName, phone: users.phone });
      this.sessions.write(res, { uid: user.id, gm: session.gm });
      return { user };
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('An account with this phone number already exists. Log in instead.');
      throw err;
    }
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  async login(@Body() body: unknown, @Sess() session: Session, @Res({ passthrough: true }) res: Response) {
    const input = parse(loginSchema, body);
    const [user] = await this.db.select().from(users).where(eq(users.phone, input.phone)).limit(1);
    // Same message for unknown phone and wrong password, so accounts can't be probed.
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException('Phone number or password is incorrect.');
    }
    this.sessions.write(res, { uid: user.id, gm: session.gm });
    return { user: { id: user.id, displayName: user.displayName, phone: user.phone } };
  }

  @HttpCode(200)
  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    this.sessions.clear(res);
    return { ok: true };
  }

  @Get('me')
  async me(@Sess() session: Session) {
    let user: { id: string; displayName: string; phone: string } | null = null;
    if (session.uid) {
      const [row] = await this.db
        .select({ id: users.id, displayName: users.displayName, phone: users.phone })
        .from(users)
        .where(eq(users.id, session.uid))
        .limit(1);
      user = row ?? null;
    }
    return { user, isGuest: !user && session.gm.length > 0 };
  }
}
