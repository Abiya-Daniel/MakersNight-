-- Maker'sNight 2026 Supabase schema
create extension if not exists pgcrypto;

do $$
begin
  create type public.user_role as enum ('student', 'admin');
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.submission_status as enum (
    'Submission Pending',
    'Submitted',
    'Under Review',
    'Revision Requested',
    'Shortlisted',
    'Not Selected'
  );
exception
  when duplicate_object then null;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  college_name text,
  department text,
  semester text,
  phone text,
  role user_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.idea_submissions (
  id uuid primary key default gen_random_uuid(),
  application_id text unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_title text,
  problem_description text,
  problem_importance text,
  proposed_solution text,
  innovation text,
  technologies text,
  implementation_plan text,
  expected_impact text,
  ppt_link text,
  video_link text,
  drive_link text,
  github_link text,
  team_members jsonb not null default '[]'::jsonb,
  declaration_accepted boolean not null default false,
  status submission_status not null default 'Submission Pending',
  admin_feedback text,
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(user_id)
);

alter table public.idea_submissions
  add column if not exists drive_link text,
  add column if not exists github_link text,
  add column if not exists team_members jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'idea_submissions_team_members_max_three'
      and conrelid = 'public.idea_submissions'::regclass
  ) then
    alter table public.idea_submissions
      add constraint idea_submissions_team_members_max_three
      check (
        case
          when jsonb_typeof(team_members) = 'array'
            then jsonb_array_length(team_members) <= 3
          else false
        end
      );
  end if;
end;
$$;

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  important boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_settings (
  id uuid primary key default gen_random_uuid(),
  event_name text not null default 'Maker''sNight 2026',
  event_date text not null default 'To Be Announced',
  event_venue text not null default 'College of Engineering Perumon',
  registration_open timestamptz,
  registration_deadline timestamptz,
  submissions_open boolean not null default true,
  submission_deadline timestamptz,
  allow_editing boolean not null default true,
  registration_allowed boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.event_settings (event_name)
select 'Maker''sNight 2026'
where not exists (select 1 from public.event_settings);

create sequence if not exists public.application_id_seq start 1;

create or replace function public.generate_application_id()
returns text language plpgsql security definer set search_path = public as $$
begin
  return 'MN26-' || lpad(nextval('public.application_id_seq')::text, 4, '0');
end;
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.idea_submissions enable row level security;
alter table public.announcements enable row level security;
alter table public.event_settings enable row level security;

drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));
drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());

drop policy if exists "submissions_read_own_or_admin" on public.idea_submissions;
create policy "submissions_read_own_or_admin" on public.idea_submissions
  for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "submissions_insert_own" on public.idea_submissions;
create policy "submissions_insert_own" on public.idea_submissions
  for insert with check (auth.uid() = user_id);
drop policy if exists "submissions_update_own" on public.idea_submissions;
create policy "submissions_update_own" on public.idea_submissions
  for update using (
    auth.uid() = user_id
    and exists (select 1 from event_settings where allow_editing = true and submissions_open = true)
  )
  with check (auth.uid() = user_id);
drop policy if exists "submissions_admin_update" on public.idea_submissions;
create policy "submissions_admin_update" on public.idea_submissions
  for update using (public.is_admin());

drop policy if exists "announcements_public_read" on public.announcements;
create policy "announcements_public_read" on public.announcements
  for select using (published = true or public.is_admin());
drop policy if exists "announcements_admin_insert" on public.announcements;
create policy "announcements_admin_insert" on public.announcements
  for insert with check (public.is_admin());
drop policy if exists "announcements_admin_update" on public.announcements;
create policy "announcements_admin_update" on public.announcements
  for update using (public.is_admin());
drop policy if exists "announcements_admin_delete" on public.announcements;
create policy "announcements_admin_delete" on public.announcements
  for delete using (public.is_admin());

drop policy if exists "settings_public_read" on public.event_settings;
create policy "settings_public_read" on public.event_settings
  for select using (true);
drop policy if exists "settings_admin_update" on public.event_settings;
create policy "settings_admin_update" on public.event_settings
  for update using (public.is_admin());

create index if not exists idea_submissions_status_idx on public.idea_submissions(status);
create index if not exists idea_submissions_submitted_at_idx on public.idea_submissions(submitted_at desc);
create index if not exists profiles_department_idx on public.profiles(department);

grant usage on schema public to anon, authenticated;
grant select on public.event_settings to anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.idea_submissions to authenticated;
grant insert, update, delete on public.announcements to authenticated;
grant update on public.event_settings to authenticated;
grant execute on function public.generate_application_id() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
