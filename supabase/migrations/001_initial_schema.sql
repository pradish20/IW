-- ============================================================================
-- IW Industry World — Supabase Initial Schema, RLS Policies & Storage Setup
-- Run this script in your Supabase Project SQL Editor (or via Supabase CLI).
-- ============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Profiles table (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'company' check (role in ('company', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Security-definer helper to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- 4. Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 5. Automatically create a 'company' profile whenever a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'company' -- Always enforce 'company' on signup; admin must be granted server-side
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. Prevent non-admins from escalating their own role in profiles
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only administrators may change user roles.';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- 7. Companies table (one company account per company/user)
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references public.profiles(id) on delete cascade,
  legal_name text not null,
  trading_name text,
  contact_person text not null,
  contact_title text,
  business_email text not null,
  phone text not null,
  website text,
  industry text not null,
  registration_number text,
  tax_id text,
  country text not null default 'United States',
  city text,
  address text,
  company_size text,
  description text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'needs_changes', 'rejected')),
  review_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  pending_change_request jsonb,
  change_request_reason text,
  change_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enforce verification governance on companies
create or replace function public.enforce_company_verification_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();

  -- Non-admins cannot self-verify or alter review metadata
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending';
      new.review_notes := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    elsif tg_op = 'UPDATE' then
      -- Never allow non-admins to assign verified/rejected or forge review metadata
      new.reviewed_by := old.reviewed_by;
      new.reviewed_at := old.reviewed_at;
      new.review_notes := old.review_notes;

      if new.verification_status is distinct from old.verification_status
         and new.verification_status in ('verified', 'rejected') then
        raise exception 'Only administrators can approve or reject company verification.';
      end if;

      -- If company was in needs_changes and edits its profile, return to pending review
      if old.verification_status = 'needs_changes' then
        new.verification_status := 'pending';
      end if;

      -- If verified company changes core identity details, mark for re-review
      if old.verification_status = 'verified' and (
        new.legal_name is distinct from old.legal_name or
        new.registration_number is distinct from old.registration_number or
        new.tax_id is distinct from old.tax_id or
        new.business_email is distinct from old.business_email or
        new.industry is distinct from old.industry or
        new.country is distinct from old.country or
        new.website is distinct from old.website
      ) then
        new.verification_status := 'pending';
        new.review_notes := 'Core company details were updated and require re-verification.';
        new.reviewed_by := null;
        new.reviewed_at := null;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_company_verification_trigger on public.companies;
create trigger enforce_company_verification_trigger
  before insert or update on public.companies
  for each row execute function public.enforce_company_verification_rules();

-- 8. Company supporting documents
create table if not exists public.company_documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  document_type text not null default 'business_registration',
  file_name text not null,
  file_path text not null,
  file_size bigint,
  mime_type text,
  created_at timestamptz not null default now()
);

-- 9. Event cycles (e.g., 2026, 2027)
create table if not exists public.event_cycles (
  id uuid primary key default gen_random_uuid(),
  year integer not null unique,
  title text not null,
  location text not null,
  event_dates text not null,
  submission_deadline date,
  is_active boolean not null default true,
  description text,
  created_at timestamptz not null default now()
);

-- 10. Sponsorship packages (editable by Admins)
create table if not exists public.sponsorship_packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tier_order integer not null default 1,
  suggested_amount numeric(12,2) not null check (suggested_amount >= 0),
  currency text not null default 'USD',
  summary text not null,
  benefits jsonb not null default '[]'::jsonb,
  booth_specs text,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_packages_updated_at on public.sponsorship_packages;
create trigger set_packages_updated_at
  before update on public.sponsorship_packages
  for each row execute function public.set_updated_at();

-- 11. Sponsorship submissions (linked to company and event cycle)
create table if not exists public.sponsorship_submissions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id),
  event_cycle_id uuid references public.event_cycles(id),
  event_year integer not null,
  package_id uuid references public.sponsorship_packages(id),
  package_name text not null,
  funding_amount numeric(12,2) not null check (funding_amount > 0),
  currency text not null default 'USD',
  commitment_type text not null default 'confirmed_pledge'
    check (commitment_type in ('confirmed_pledge', 'conditional_grant', 'in_kind_plus_cash')),
  notes text,
  company_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'submitted'
    check (status in ('submitted', 'under_review', 'approved', 'declined', 'fulfilled')),
  admin_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_submissions_updated_at on public.sponsorship_submissions;
create trigger set_submissions_updated_at
  before update on public.sponsorship_submissions
  for each row execute function public.set_updated_at();

-- Prevent non-admins from changing submission review status
create or replace function public.protect_submission_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'submitted';
      new.admin_notes := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    elsif tg_op = 'UPDATE' then
      new.status := old.status;
      new.admin_notes := old.admin_notes;
      new.reviewed_by := old.reviewed_by;
      new.reviewed_at := old.reviewed_at;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_submission_status_trigger on public.sponsorship_submissions;
create trigger protect_submission_status_trigger
  before insert or update on public.sponsorship_submissions
  for each row execute function public.protect_submission_status();

-- 12. Submission supporting documents
create table if not exists public.submission_documents (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.sponsorship_submissions(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size bigint,
  mime_type text,
  created_at timestamptz not null default now()
);

-- 13. Contact messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organization text,
  email text not null,
  inquiry_type text not null default 'sponsorship',
  message text not null,
  status text not null default 'new' check (status in ('new', 'replied', 'archived')),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_documents enable row level security;
alter table public.event_cycles enable row level security;
alter table public.sponsorship_packages enable row level security;
alter table public.sponsorship_submissions enable row level security;
alter table public.submission_documents enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles policies
drop policy if exists "Profiles: users view own or admin views all" on public.profiles;
create policy "Profiles: users view own or admin views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Profiles: users update own or admin updates all" on public.profiles;
create policy "Profiles: users update own or admin updates all"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Companies policies
drop policy if exists "Companies: owner or admin can view" on public.companies;
create policy "Companies: owner or admin can view"
  on public.companies for select
  using (owner_user_id = auth.uid() or public.is_admin());

drop policy if exists "Companies: authenticated user creates own company" on public.companies;
create policy "Companies: authenticated user creates own company"
  on public.companies for insert
  with check (owner_user_id = auth.uid());

drop policy if exists "Companies: owner or admin can update" on public.companies;
create policy "Companies: owner or admin can update"
  on public.companies for update
  using (owner_user_id = auth.uid() or public.is_admin())
  with check (owner_user_id = auth.uid() or public.is_admin());

-- Company documents policies
drop policy if exists "Company docs: owner or admin can view" on public.company_documents;
create policy "Company docs: owner or admin can view"
  on public.company_documents for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Company docs: owner can insert" on public.company_documents;
create policy "Company docs: owner can insert"
  on public.company_documents for insert
  with check (
    uploaded_by = auth.uid()
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Company docs: owner or admin can delete" on public.company_documents;
create policy "Company docs: owner or admin can delete"
  on public.company_documents for delete
  using (
    public.is_admin()
    or exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_user_id = auth.uid()
    )
  );

-- Event cycles policies (publicly readable, admin writable)
drop policy if exists "Event cycles: public read" on public.event_cycles;
create policy "Event cycles: public read"
  on public.event_cycles for select
  using (true);

drop policy if exists "Event cycles: admin manage" on public.event_cycles;
create policy "Event cycles: admin manage"
  on public.event_cycles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Sponsorship packages policies (active packages publicly readable, admin manages all)
drop policy if exists "Packages: public read active or admin read all" on public.sponsorship_packages;
create policy "Packages: public read active or admin read all"
  on public.sponsorship_packages for select
  using (is_active = true or public.is_admin());

drop policy if exists "Packages: admin manage" on public.sponsorship_packages;
create policy "Packages: admin manage"
  on public.sponsorship_packages for all
  using (public.is_admin())
  with check (public.is_admin());

-- Sponsorship submissions policies
drop policy if exists "Submissions: owner or admin can view" on public.sponsorship_submissions;
create policy "Submissions: owner or admin can view"
  on public.sponsorship_submissions for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Submissions: verified company owner can insert" on public.sponsorship_submissions;
create policy "Submissions: verified company owner can insert"
  on public.sponsorship_submissions for insert
  with check (
    submitted_by = auth.uid()
    and exists (
      select 1 from public.companies c
      where c.id = company_id
        and c.owner_user_id = auth.uid()
        and c.verification_status = 'verified'
    )
  );

drop policy if exists "Submissions: admin can update" on public.sponsorship_submissions;
create policy "Submissions: admin can update"
  on public.sponsorship_submissions for update
  using (public.is_admin())
  with check (public.is_admin());

-- Submission documents policies
drop policy if exists "Submission docs: owner or admin can view" on public.submission_documents;
create policy "Submission docs: owner or admin can view"
  on public.submission_documents for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_user_id = auth.uid()
    )
  );

drop policy if exists "Submission docs: verified owner can insert" on public.submission_documents;
create policy "Submission docs: verified owner can insert"
  on public.submission_documents for insert
  with check (
    exists (
      select 1 from public.companies c
      where c.id = company_id
        and c.owner_user_id = auth.uid()
        and c.verification_status = 'verified'
    )
  );

-- Contact messages policies
drop policy if exists "Contact: anyone can submit" on public.contact_messages;
create policy "Contact: anyone can submit"
  on public.contact_messages for insert
  with check (true);

drop policy if exists "Contact: admin can view and manage" on public.contact_messages;
create policy "Contact: admin can view and manage"
  on public.contact_messages for select
  using (public.is_admin());

drop policy if exists "Contact: admin can update" on public.contact_messages;
create policy "Contact: admin can update"
  on public.contact_messages for update
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Private Storage Bucket for Verification & Sponsorship Supporting Files
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'iw-documents',
  'iw-documents',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/png', 'image/jpeg', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

drop policy if exists "Storage: company owner uploads to own folder" on storage.objects;
create policy "Storage: company owner uploads to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'iw-documents'
    and exists (
      select 1 from public.companies c
      where c.owner_user_id = auth.uid()
        and (storage.foldername(name))[1] = c.id::text
    )
  );

drop policy if exists "Storage: owner or admin reads iw-documents" on storage.objects;
create policy "Storage: owner or admin reads iw-documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'iw-documents'
    and (
      public.is_admin()
      or exists (
        select 1 from public.companies c
        where c.owner_user_id = auth.uid()
          and (storage.foldername(name))[1] = c.id::text
      )
    )
  );

drop policy if exists "Storage: owner or admin deletes iw-documents" on storage.objects;
create policy "Storage: owner or admin deletes iw-documents"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'iw-documents'
    and (
      public.is_admin()
      or exists (
        select 1 from public.companies c
        where c.owner_user_id = auth.uid()
          and (storage.foldername(name))[1] = c.id::text
      )
    )
  );

-- ============================================================================
-- Seed Verified Event Cycle & Editable Sponsorship Packages
-- (Administrators can edit amounts, benefits, and add future cycles anytime)
-- ============================================================================
insert into public.event_cycles (year, title, location, event_dates, submission_deadline, is_active, description)
values
  (
    2027,
    'Industry World Mega Job Fair 2027',
    'Hotel Hills, Hosur, Tamil Nadu',
    '3 January 2027 (Sunday) · 9:00 AM to 5:00 PM',
    null,
    true,
    'The Mega Job Fair is a single-venue platform where candidates meet companies, attend direct interviews and explore career opportunities across multiple industry sectors.'
  )
on conflict (year) do nothing;

insert into public.sponsorship_packages (slug, name, tier_order, suggested_amount, currency, summary, benefits, booth_specs, is_active)
values
  (
    'title-sponsor',
    'Title Sponsor',
    1,
    0,
    'INR',
    'Principal event sponsorship tier. Specific funding commitments and deliverables are configured by the administrator.',
    '[]'::jsonb,
    null,
    true
  ),
  (
    'co-sponsor',
    'Co-Sponsor',
    2,
    0,
    'INR',
    'Event co-sponsorship tier supporting recruitment operations and employer visibility.',
    '[]'::jsonb,
    null,
    true
  ),
  (
    'platinum-sponsor',
    'Platinum Sponsor',
    3,
    0,
    'INR',
    'Platinum sponsorship tier for participating organizations.',
    '[]'::jsonb,
    null,
    true
  ),
  (
    'diamond-sponsor',
    'Diamond Sponsor',
    4,
    0,
    'INR',
    'Diamond sponsorship tier for participating organizations.',
    '[]'::jsonb,
    null,
    true
  ),
  (
    'gold-sponsor',
    'Gold Sponsor',
    5,
    0,
    'INR',
    'Gold sponsorship tier supporting participating employers and candidate outreach.',
    '[]'::jsonb,
    null,
    true
  ),
  (
    'silver-sponsor',
    'Silver Sponsor',
    6,
    0,
    'INR',
    'Silver sponsorship tier for employers and recruitment partners.',
    '[]'::jsonb,
    null,
    true
  ),
  (
    'associate-sponsor',
    'Associate Sponsor',
    7,
    0,
    'INR',
    'Associate sponsorship and partner contribution tier.',
    '[]'::jsonb,
    null,
    true
  )
on conflict (slug) do nothing;

-- ============================================================================
-- Admin Promotion Instructions
-- After creating your admin account through normal Sign Up and verifying email,
-- run the following command in the Supabase SQL Editor (never from the browser):
--
--   update public.profiles
--   set role = 'admin'
--   where email = 'your-admin-email@domain.com';
-- ============================================================================
