-- NagarDrishty AI database schema
-- Run this whole file in Supabase Dashboard -> SQL Editor.
-- Create a public Storage bucket named civic-reports after running this script.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'citizen' check (role in ('citizen','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null default 'Other',
  location_name text,
  latitude double precision check (latitude is null or (latitude between -90 and 90)),
  longitude double precision check (longitude is null or (longitude between -180 and 180)),
  image_url text,
  status text not null default 'submitted'
    check (status in ('submitted','under_review','in_progress','resolved','rejected')),
  severity text not null default 'medium'
    check (severity in ('low','medium','high','critical')),
  priority_score integer not null default 0 check (priority_score between 0 and 100),
  ai_summary text,
  ai_recommended_action text,
  ai_confidence numeric(4,3),
  ai_safety_concern boolean not null default false,
  ai_reasoning text,
  ai_model text,
  ai_analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.verifications (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  confirmation boolean not null,
  created_at timestamptz not null default now(),
  unique(report_id, user_id)
);

create table if not exists public.report_updates (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  old_status text,
  new_status text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  report_id uuid references public.reports(id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists reports_created_at_idx on public.reports(created_at desc);
create index if not exists reports_category_idx on public.reports(category);
create index if not exists reports_status_idx on public.reports(status);
create index if not exists reports_user_id_idx on public.reports(user_id);
create index if not exists verifications_report_id_idx on public.verifications(report_id);
create index if not exists notifications_user_id_idx on public.notifications(user_id, created_at desc);

-- Enable RLS. The backend uses the service-role key only on the server and
-- explicitly checks the authenticated user/admin role in middleware/controllers.
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.verifications enable row level security;
alter table public.report_updates enable row level security;
alter table public.notifications enable row level security;

-- No client-side table policies are added intentionally. Do not expose the
-- service-role key to the browser. All data access goes through the backend API.

-- After registering your own account, promote it to admin:
-- update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';
