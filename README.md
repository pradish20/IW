# IW Industry World — Recruitment Event & Sponsorship Portal

A production-ready web application for **IW Industry World**, enabling companies to register once, complete corporate verification with event administrators, and submit recurring sponsorship funding commitments across future event cycles without re-entering company details.

---

## Architecture Overview

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router
- **Backend / BaaS**: Supabase (Auth, PostgreSQL with Row Level Security, Private Storage)
- **Roles**:
  - `company`: Sign up, verify email, submit company profile & documents, track verification status, request profile updates, and submit sponsorships for active event cycles once verified.
  - `admin`: Protected role (set only server-side in PostgreSQL) with access to review/approve/reject/request changes on company profiles, review sponsorship submissions, manage company accounts, edit sponsorship packages & event cycles, and view contact inquiries.

---

## 1. Environment Variables

Copy `.env.example` to `.env` (or set them in AI Studio Secrets / hosting environment):

```bash
VITE_SUPABASE_URL="https://YOUR-PROJECT-REF.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR-SUPABASE-ANON-KEY"
```

> **Security Note**: Never place `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable or frontend file. All authorization is enforced by Supabase PostgreSQL Row Level Security (RLS) and `SECURITY DEFINER` triggers.

---

## 2. Database & Storage Setup (Supabase)

1. Create a new project in [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor** in your Supabase project dashboard.
3. Paste and run the full migration script located at:
   `supabase/migrations/001_initial_schema.sql`
4. Verify the following were created:
   - Tables: `profiles`, `companies`, `company_documents`, `event_cycles`, `sponsorship_packages`, `sponsorship_submissions`, `submission_documents`, `contact_messages`
   - Functions & Triggers: `is_admin()`, `handle_new_user()`, `protect_profile_role()`, `enforce_company_verification_rules()`, `protect_submission_status()`
   - Private Storage Bucket: `iw-documents` with owner/admin RLS policies on `storage.objects`
   - Seed rows in `event_cycles` and `sponsorship_packages`

---

## 3. Authentication & Email Verification Setup

In your Supabase Dashboard under **Authentication -> Providers -> Email**:
1. Ensure **Email** provider is enabled.
2. Enable **Confirm email** so new company accounts must verify their email address before accessing the portal.
3. Under **Authentication -> URL Configuration**, add your app URLs to **Redirect URLs**:
   - Local dev: `http://localhost:3000/**`
   - Production / preview URL: `https://your-app-domain/**`

---

## 4. Creating an Administrator Account

Admin access cannot be self-assigned during sign-up or from client code. To promote an administrator:

1. Register an account normally on the **Sign Up** page and verify its email address.
2. Run the following SQL in the Supabase **SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where email = 'admin@your-organization.com';
```

3. Sign out and sign back in (or refresh the session) and navigate to `/admin`.

---

## 5. Local Development

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

To run type-checking and production build:

```bash
npm run lint
npm run build
```
