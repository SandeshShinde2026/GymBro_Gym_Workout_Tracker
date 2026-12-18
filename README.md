# GymBro — Strength Training & Workout Tracker

Cross-platform React Native + Expo application built from [prd.md](prd.md).

## Architecture Overview

- **Frontend:** Expo SDK 58, React Native, TypeScript, Expo Router (4-tab navigation + full-screen active workout modal), TanStack Query, Zustand, React Hook Form + Zod, `react-native-svg` progression charts.
- **Local-First Storage:** `expo-sqlite` (`src/database/sqlite/`) with immediate per-set persistence, crash recovery for `in_progress` sessions, and a persistent `sync_queue` (`src/services/syncService.ts`).
- **Backend (Supabase):** PostgreSQL schema + Row Level Security (`supabase/migrations/0001_initial_schema.sql`), Auth via `expo-secure-store`, and `delete-account` Edge Function (`supabase/functions/delete-account/index.ts`).

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env`):
   ```bash
   cp .env.example .env
   ```
   Fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. (You can also test local offline features immediately via **Continue in Offline Mode** on the sign-in screen.)
3. Apply both migrations in your Supabase SQL Editor or CLI in order: `supabase/migrations/0001_initial_schema.sql` then `supabase/migrations/0002_seed_exercises.sql`, and deploy `supabase/functions/delete-account`.
4. Start the app:
   ```bash
   npm start
   ```

## Verification

- Typecheck: `npm run typecheck`
- Unit Tests (PRs, Epley 1RM, Volume, Units, Timezones, Goals): `npm test`
