# Maker'sNight 2026

Production-oriented React + TypeScript + Tailwind CSS platform for FOSS Club CEPerumon.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add the Supabase project URL and publishable key.
3. Run `supabase/schema.sql` in the Supabase SQL Editor.
4. Create the initial admin through Supabase Authentication, then assign the role securely:
   ```sql
   update public.profiles
   set role = 'admin', updated_at = now()
   where email = 'fossceprn@gmail.com';
   ```
5. To allow immediate signup without email confirmation, turn off **Confirm email** in Supabase Authentication settings.
6. Start locally:
   ```bash
   npm run dev
   ```

Never place a Supabase service-role key in frontend environment variables or source files.
