# Snippets of Us — Development Guidelines for Agents

Read `.agents/design-system/DESIGN_SYSTEM.md` before any UI work. Then follow these.

## Product rules that must not drift
- **Rooms** are private. Nothing inside a room (pots, photos, videos) is reachable without membership. Every room/pot/media endpoint goes through `RoomsService.requireMember`.
- Room codes are case-insensitive, stored lowercase, minimum 6 letters/numbers, globally unique. The create-room button stays disabled until the code is confirmed available.
- Joining never needs an account. Creating a room does (display name + phone + password + terms).
- Uploads go **browser → Cloudflare R2** with presigned URLs. Never route media bytes through the backend (the only exception is building zip downloads).
- Limits: 1 GB per file, 1000 files per upload. Enforced in the browser (friendly message) and again on the server.
- Every upload batch shows `Uploaded by {Name} at dd/mm/yy, hh:mm AM/PM`. The viewer swipes across batches without a break.
- URLs use readable slugs (`/rooms/munnar-trip-a7k2/memories/tea-gardens-p4x8`), never database ids.

## Code conventions
- Frontend: Next.js App Router, **no `src/` directory**, TypeScript, Tailwind v4 tokens (no hard-coded hex values in components), shadcn-style primitives, Lucide icons.
- Backend: NestJS (ESM — relative imports end in `.js`), Drizzle ORM on Neon Postgres, zod for request validation. One place validates, one place authorises.
- pnpm everywhere. Do not add npm/yarn lockfiles.
- The browser only calls `/api/*` on its own origin; Next.js forwards to the backend. Keep it that way so the session cookie stays first-party.
- Data usage matters: reuse React Query caches, keep `staleTime` generous, invalidate only what a mutation changed, lazy-load media, don't ship large dependencies.

## UX bar (every screen)
Each screen needs: a loading state (skeletons, not spinners), an empty state that points to the next action, an error state that says what to do, and keyboard + mobile behaviour that works. Error text comes from the server's `message` field — write those messages in the voice described in the design system.

## Secrets
`.env` files are never committed and never printed or pasted into chat. `backend/.env` holds the database URL, R2 keys and the JWT secret. `frontend/.env.local` holds only non-secret settings.
