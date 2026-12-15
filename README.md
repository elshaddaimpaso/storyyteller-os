# STORY OS

**THINK. LEARN. BUILD. LIVE.**

STORY OS is a private, hybrid personal operating environment built as a Progressive Web App (PWA). It combines an OS-inspired desktop interface with interconnected applications for managing study, time, tasks, knowledge, accountability, spiritual development, finances, relationships, and projects.

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS v4
- **UI Components:** shadcn/ui (Base UI primitives)
- **Icons:** Lucide
- **Database & Auth:** Supabase (PostgreSQL)
- **State Management:** Zustand (shell state), TanStack Query (server state)
- **Validation:** Zod
- **Forms:** React Hook Form + Zod
- **Date/Time:** Native `Intl` and `Date` APIs (locale-aware)

## Local Development

1. **Clone the repo** (or ensure you're in the project directory).
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and provide the Supabase, VAPID, and optional cron values.
4. Start Supabase locally or configure a hosted project:
   ```bash
   npx supabase start
   npx supabase db push
   npm run dev
   ```
5. Open `http://localhost:3000`.

## Environment

See `.env.example`. Never place `SUPABASE_SERVICE_ROLE_KEY`, VAPID private keys, or cron secrets in `NEXT_PUBLIC_*` variables.

## Database and recovery

Supabase migrations are in `supabase/migrations/`. Apply them with `npx supabase db push`; never reset production. Before major changes, back up the Supabase project and export the local Dexie database from Settings.

The local database is a recovery and offline cache. Server records remain authoritative, while pending local edits are never overwritten by synchronization. Conflict copies are retained in `conflict_copies`.

## Testing

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```