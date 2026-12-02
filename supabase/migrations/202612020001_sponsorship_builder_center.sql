-- Sponsorship platform, AWS Builder Center community verification, and
-- admin database management. Non-destructive: adds new tables, columns,
-- buckets, policies and indexes without touching existing records.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- enums ----

do $$
begin
  if not exists (select 1 from pg_type where typname = 'sponsorship_status') then
    create type public.sponsorship_status as enum (
      'submitted', 'under_review', 'contacted', 'approved', 'rejected', 'completed'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'verification_status') then
    create type public.verification_status as enum (
      'not_submitted', 'pending_verification', 'under_review',
      'verified', 'resubmission_required', 'rejected'
    );
  end if;
end
$$;

-- -------------------------------------------------------------- sponsors ----

create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (char_length(company_name) between 1 and 160),
  logo_url text,
  website text,
  description text,
  category text not null default 'Other collaboration',
  period_start date,
  period_end date,
  event_id uuid references public.events (id) on delete set null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sponsors_published_order
  on public.sponsors (display_order, created_at desc) where is_published;

-- ------------------------------------------- sponsorship applications ----

create table if not exists public.sponsorship_applications (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique
    default 'SPON-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  organization_name text not null check (char_length(organization_name) between 1 and 180),
  representative_name text not null check (char_length(representative_name) between 1 and 120),
  designation text not null check (char_length(designation) between 1 and 120),
  official_email text not null check (char_length(official_email) <= 254),
  contact_number text not null check (char_length(contact_number) between 6 and 24),
  website text,
  sponsorship_type text not null,
  preferred_initiative text,
  budget_inr numeric(12, 2) check (budget_inr is null or budget_inr >= 0),
  proposal text not null check (char_length(proposal) between 20 and 6000),
  document_path text,
  consent_given boolean not null check (consent_given),
  status public.sponsorship_status not null default 'submitted',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sponsorship_applications_status_created
  on public.sponsorship_applications (status, created_at desc);
create index if not exists sponsorship_applications_email
  on public.sponsorship_applications (lower(official_email));

create table if not exists public.sponsorship_application_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.sponsorship_applications (id) on delete cascade,
  status public.sponsorship_status not null,
  note text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists sponsorship_application_history_application
  on public.sponsorship_application_history (application_id, created_at desc);

-- -------------------------------------- builder center verification ----

create table if not exists public.builder_center_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  student_name text not null check (char_length(student_name) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  college text,
  course text,
  profile_url text,
  proof_path text,
  notes text,
  consent_given boolean not null check (consent_given),
  status public.verification_status not null default 'pending_verification',
  admin_note text,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One living verification record per student; resubmission updates it in place.
create unique index if not exists builder_center_verifications_user
  on public.builder_center_verifications (user_id);
create index if not exists builder_center_verifications_status
  on public.builder_center_verifications (status, created_at desc);

create table if not exists public.verification_history (
  id uuid primary key default gen_random_uuid(),
  verification_id uuid not null references public.builder_center_verifications (id) on delete cascade,
  status public.verification_status not null,
  note text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists verification_history_verification
  on public.verification_history (verification_id, created_at desc);

-- ------------------------------------------------------------ audit logs ----

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created
  on public.admin_audit_logs (created_at desc);

-- ------------------------------------------------------------ storage ----

-- Private bucket for sensitive sponsorship documents and verification proofs.
-- Never public; access is only through server-issued, time-limited signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'private-documents',
  'private-documents',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ------------------------------------------------------------------ RLS ----

alter table public.sponsors enable row level security;
alter table public.sponsorship_applications enable row level security;
alter table public.sponsorship_application_history enable row level security;
alter table public.builder_center_verifications enable row level security;
alter table public.verification_history enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Sponsors: everyone may read published sponsors; only admins manage.
drop policy if exists "Public can read published sponsors" on public.sponsors;
create policy "Public can read published sponsors" on public.sponsors
  for select to anon, authenticated using (is_published or public.is_admin());

drop policy if exists "Admins can manage sponsors" on public.sponsors;
create policy "Admins can manage sponsors" on public.sponsors
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Sponsorship applications: private. Only admins may read or manage directly.
-- Public submission happens through the server using the service role.
drop policy if exists "Admins can read sponsorship applications" on public.sponsorship_applications;
create policy "Admins can read sponsorship applications" on public.sponsorship_applications
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins can manage sponsorship applications" on public.sponsorship_applications;
create policy "Admins can manage sponsorship applications" on public.sponsorship_applications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can read application history" on public.sponsorship_application_history;
create policy "Admins can read application history" on public.sponsorship_application_history
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins can insert application history" on public.sponsorship_application_history;
create policy "Admins can insert application history" on public.sponsorship_application_history
  for insert to authenticated with check (public.is_admin());

-- Verifications: students see and update only their own; admins manage all.
drop policy if exists "Students can read own verification" on public.builder_center_verifications;
create policy "Students can read own verification" on public.builder_center_verifications
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "Admins can manage verifications" on public.builder_center_verifications;
create policy "Admins can manage verifications" on public.builder_center_verifications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can read verification history" on public.verification_history;
create policy "Admins can read verification history" on public.verification_history
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins can insert verification history" on public.verification_history;
create policy "Admins can insert verification history" on public.verification_history
  for insert to authenticated with check (public.is_admin());

-- Audit logs: admins only.
drop policy if exists "Admins can read audit logs" on public.admin_audit_logs;
create policy "Admins can read audit logs" on public.admin_audit_logs
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins can insert audit logs" on public.admin_audit_logs;
create policy "Admins can insert audit logs" on public.admin_audit_logs
  for insert to authenticated with check (public.is_admin());

-- Private documents bucket is server-mediated only — no direct anon/authenticated
-- access policies are granted; the service role bypasses RLS for signed URLs.
