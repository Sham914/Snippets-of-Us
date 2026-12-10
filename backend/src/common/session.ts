import { createParamDecorator, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';

/** uid = registered user, gm = guest memberships (room_members ids) on this device. */
export interface Session {
  uid?: string;
  gm: string[];
}

const COOKIE = 'sou_session';
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 60;

@Injectable()
export class SessionService {
  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}

  read(req: Request): Session {
    const token = req.cookies?.[COOKIE];
    if (!token) return { gm: [] };
    try {
      const p = this.jwt.verify<{ uid?: string; gm?: string[] }>(token);
      return { uid: p.uid, gm: Array.isArray(p.gm) ? p.gm : [] };
    } catch {
      return { gm: [] };
    }
  }

  write(res: Response, session: Session) {
    const token = this.jwt.sign({ uid: session.uid, gm: session.gm });
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.get('NODE_ENV') === 'production',
      maxAge: MAX_AGE_MS,
      path: '/',
    });
  }

  clear(res: Response) {
    res.clearCookie(COOKIE, { path: '/' });
  }
}

/** Global guard: never blocks, only attaches the decoded session to the request. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Request & { session?: Session }>();
    req.session = this.sessions.read(req);
    return true;
  }
}

export const Sess = createParamDecorator((_data: unknown, ctx: ExecutionContext): Session => {
  return ctx.switchToHttp().getRequest<{ session?: Session }>().session ?? { gm: [] };
});
