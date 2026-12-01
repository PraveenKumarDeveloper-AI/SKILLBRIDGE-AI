# SKILLBRIDGE AI – Student Portal

A student-only skill assessment and personalized learning roadmap portal built with **React**, **TypeScript**, **Tailwind CSS**, **Supabase**, and **n8n + Telegram**.

## Implemented Features & Pages

- **Register (`/register`)**: Full student registration with name, register number, email, department, college, year of study, and password validation, backed by Supabase Auth email verification and `public.students`.
- **Login (`/login`)**, **Forgot Password (`/forgot-password`)**, **Reset Password (`/reset-password`)**: Supabase Auth authentication, protected routes, and password recovery.
- **Student Dashboard (`/dashboard`)**: Profile summary, active/completed assessment status, score overview, learning roadmap progress, and Telegram connection status.
- **Student Assessment (`/assessment`, `/assessment/:assessmentId`)**: Section-filtered (Technical & Non-Technical) interactive assessment with auto-saved answers in `public.answers`, progress indicator, and deterministic server-side evaluation via PostgreSQL RPC `evaluate_and_submit_assessment`.
- **Assessment Results (`/results`, `/results/:assessmentId`)**: Overall, technical, and non-technical scores, strengths & weak skills, Recharts bar/radar charts, recommended resources, question-by-question answer review, printable/PDF report, JSON report export + Supabase Storage archival, and Telegram notification status.
- **Learning Roadmap (`/roadmap`)**: Automatically curated courses, resources, and step-by-step checklists persisted in `public.recommendations` and `public.learning_progress`.
- **Assessment History (`/history`)**: Past and in-progress attempts with score progression chart.
- **Student Profile (`/profile`)**: Update permitted profile fields, upload avatar to Supabase Storage (`avatars` bucket), change password, and link/verify Telegram via 6-digit OTP.

## Project Structure

```text
skillbridge-ai/
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── supabase/
│   │   └── n8n/
│   └── package.json
└── .gitignore
```

## Setup Instructions

### 1. Install dependencies & configure `.env`

```bash
cd frontend
npm install
cp .env.example .env
```

Fill in `frontend/.env` with your Supabase Project URL and Anon Key.

### 2. Initialize Supabase Database & Storage

In your Supabase Dashboard → **SQL Editor**, run:
1. [`backend/src/supabase/schema.sql`](backend/src/supabase/schema.sql) (tables including `notification_events`, Row Level Security policies, evaluation RPCs, storage buckets).
2. [`backend/src/supabase/seed.sql`](backend/src/supabase/seed.sql) (technical & non-technical questions, answer keys, and learning resources).

*(Note: [`backend/src/supabase/notification_events.sql`](backend/src/supabase/notification_events.sql) is also included standalone if you are applying it separately.)*

Make sure **Email confirmations** are enabled in Supabase Auth settings and add `http://localhost:5173/**` to **Auth → URL Configuration → Redirect URLs**.

### 3. Configure n8n + Telegram Automation

1. Import [`backend/src/n8n/workflow1_telegram_commands.json`](backend/src/n8n/workflow1_telegram_commands.json) into n8n, attach your `SkillBridge Telegram Bot` credential, and replace `https://YOUR-SITE.lovable.app` with your deployed portal URL.
2. Import [`backend/src/n8n/workflow2_assessment_webhook.json`](backend/src/n8n/workflow2_assessment_webhook.json) into n8n:
   - Attach your `SkillBridge Telegram Bot` credential and `SkillBridge Webhook Secret` (Header Auth) credential.
   - Set n8n environment variables `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` (used to log idempotent deliveries in `public.notification_events`).
3. Deploy the Supabase Edge Function [`backend/src/supabase/functions/notify-assessment-complete/index.ts`](backend/src/supabase/functions/notify-assessment-complete/index.ts) and set secrets `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_HEADER_NAME`, and `N8N_WEBHOOK_SECRET` (or set `VITE_N8N_WEBHOOK_URL` in `frontend/.env` for local testing without header auth).

### 4. Run Locally

```bash
cd frontend
npm run dev
```
