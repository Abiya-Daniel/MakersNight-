# Maker'sNight 2026

Production-oriented React + TypeScript + Tailwind CSS platform for FOSS Club CEPerumon.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add the Supabase project URL and publishable key.
3. Run `supabase/schema.sql` in the Supabase SQL Editor. It is safe to rerun on an existing database and applies the project-link and team-member fields. Submissions support up to four people total, including the submitting participant.
4. Create the trusted admin account through the Supabase Dashboard’s Authentication page, then run this once in the SQL Editor. Regular public signups remain students:
   ```sql
   update public.profiles
   set role = 'admin', updated_at = now()
   where lower(email) = 'fossceprn@gmail.com';
   ```
5. To allow immediate signup without email confirmation, turn off **Confirm email** in Supabase Authentication settings.
6. Start locally:
   ```bash
   npm run dev
   ```

## Deployment

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as build environment variables in your hosting provider, then trigger a new deployment. Vite embeds these values during the build, so setting them only at runtime or adding them after deployment will not enable authentication in the already-built site. `VITE_SUPABASE_ANON_KEY` is also accepted as a key-name compatibility fallback.

The included `vercel.json` rewrites direct requests to client-side routes to the Vite app, so URLs such as `/admin` and `/dashboard` work after refresh. Portal navigation back to the event home is an in-app route and does not sign out the current user.

Never place a Supabase service-role key in frontend environment variables or source files.
