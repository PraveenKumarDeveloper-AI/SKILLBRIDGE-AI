create table if not exists public.notification_events (
  event_id text primary key,            -- UNIQUE => blocks duplicate events
  student_id uuid,
  status text not null default 'pending'
    check (status in ('pending','processing','sent','failed','retry_pending')),
  telegram_message_id bigint,
  error_message text,
  created_at timestamptz default now(),
  sent_at timestamptz
);
alter table public.notification_events enable row level security;
-- No policies for students: only the service-role key (server-side / n8n) can touch it.
