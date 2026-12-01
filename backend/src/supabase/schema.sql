-- ============================================================================
-- SKILLBRIDGE AI - Student Portal Database Schema, RLS, Functions & Storage
-- Run this script in your Supabase SQL Editor (Dashboard -> SQL Editor).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. STUDENTS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  register_number text unique not null,
  email text unique not null,
  department text not null,
  college text not null,
  year_of_study text not null,
  bio text default '',
  target_role text default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.students enable row level security;

create policy "Students can view own profile"
  on public.students for select
  using (auth.uid() = id);

create policy "Students can insert own profile"
  on public.students for insert
  with check (auth.uid() = id);

create policy "Students can update own profile"
  on public.students for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_students_updated_at on public.students;
create trigger trg_students_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

-- Automatically provision student profile on auth.users signup
create or replace function public.handle_new_student_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb;
begin
  v_meta := coalesce(new.raw_user_meta_data, '{}'::jsonb);

  insert into public.students (
    id,
    name,
    register_number,
    email,
    department,
    college,
    year_of_study
  )
  values (
    new.id,
    coalesce(nullif(trim(v_meta->>'name'), ''), split_part(new.email, '@', 1)),
    coalesce(nullif(trim(v_meta->>'register_number'), ''), 'REG-' || substr(new.id::text, 1, 8)),
    new.email,
    coalesce(nullif(trim(v_meta->>'department'), ''), 'Computer Science'),
    coalesce(nullif(trim(v_meta->>'college'), ''), 'Engineering College'),
    coalesce(nullif(trim(v_meta->>'year_of_study'), ''), '1st Year')
  )
  on conflict (id) do update
  set
    name = excluded.name,
    register_number = excluded.register_number,
    department = excluded.department,
    college = excluded.college,
    year_of_study = excluded.year_of_study,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_student on auth.users;
create trigger on_auth_user_created_student
  after insert on auth.users
  for each row execute function public.handle_new_student_user();

-- ----------------------------------------------------------------------------
-- 2. QUESTIONS & ANSWER KEYS
-- ----------------------------------------------------------------------------
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('technical', 'non_technical')),
  skill_tag text not null,
  question_type text not null check (question_type in ('single_choice', 'short_answer')),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  max_points integer not null default 10,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.questions enable row level security;

create policy "Authenticated students can read active questions"
  on public.questions for select
  to authenticated
  using (is_active = true);

-- Answer keys are isolated from direct client SELECT so students cannot inspect solutions
create table if not exists public.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_option text,
  scoring_keywords jsonb not null default '[]'::jsonb,
  explanation text not null default ''
);

alter table public.question_answer_keys enable row level security;
-- Intentionally no SELECT policy for authenticated clients; accessed only by security definer RPC.

-- ----------------------------------------------------------------------------
-- 3. ASSESSMENTS & ANSWERS
-- ----------------------------------------------------------------------------
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  title text not null default 'SKILLBRIDGE AI Comprehensive Skill Assessment',
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  current_question_index integer not null default 0,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.assessments enable row level security;

create policy "Students can view own assessments"
  on public.assessments for select
  using (auth.uid() = student_id);

create policy "Students can create own assessments"
  on public.assessments for insert
  with check (auth.uid() = student_id);

create policy "Students can update own assessments"
  on public.assessments for update
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

create policy "Students can delete own in-progress assessments"
  on public.assessments for delete
  using (auth.uid() = student_id and status = 'in_progress');

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option text,
  answer_text text,
  points_earned numeric(6,2),
  is_correct boolean,
  answered_at timestamptz not null default now(),
  unique (assessment_id, question_id)
);

alter table public.answers enable row level security;

create policy "Students can view own answers"
  on public.answers for select
  using (auth.uid() = student_id);

create policy "Students can insert own answers"
  on public.answers for insert
  with check (auth.uid() = student_id);

create policy "Students can update own answers"
  on public.answers for update
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- ----------------------------------------------------------------------------
-- 4. RESULTS, LEARNING RESOURCES, RECOMMENDATIONS, PROGRESS
-- ----------------------------------------------------------------------------
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid unique not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  overall_score numeric(5,2) not null,
  technical_score numeric(5,2) not null,
  non_technical_score numeric(5,2) not null,
  total_points_earned numeric(8,2) not null,
  total_points_possible numeric(8,2) not null,
  skill_breakdown jsonb not null default '[]'::jsonb,
  strengths text[] not null default '{}',
  weak_skills text[] not null default '{}',
  summary_feedback text not null,
  report_storage_path text,
  telegram_notified boolean not null default false,
  telegram_notified_at timestamptz,
  telegram_notification_error text,
  created_at timestamptz not null default now()
);

alter table public.results enable row level security;

create policy "Students can view own results"
  on public.results for select
  using (auth.uid() = student_id);

create policy "Students can update own result metadata"
  on public.results for update
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

create table if not exists public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  skill_tag text not null,
  category text not null check (category in ('technical', 'non_technical')),
  title text not null,
  provider text not null,
  resource_type text not null check (resource_type in ('course', 'article', 'project', 'practice')),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  estimated_hours numeric(4,1) not null default 4.0,
  url text not null,
  description text not null,
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.learning_resources enable row level security;

create policy "Authenticated students can read learning resources"
  on public.learning_resources for select
  to authenticated
  using (true);

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references public.results(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  resource_id uuid references public.learning_resources(id) on delete set null,
  skill_tag text not null,
  category text not null check (category in ('technical', 'non_technical')),
  priority integer not null default 1,
  title text not null,
  provider text not null,
  resource_type text not null,
  estimated_hours numeric(4,1) not null default 4.0,
  url text not null,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table public.recommendations enable row level security;

create policy "Students can view own recommendations"
  on public.recommendations for select
  using (auth.uid() = student_id);

create table if not exists public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete cascade,
  result_id uuid references public.results(id) on delete cascade,
  skill_tag text not null,
  step_title text not null,
  step_order integer not null default 1,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  notes text default '',
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.learning_progress enable row level security;

create policy "Students can view own learning progress"
  on public.learning_progress for select
  using (auth.uid() = student_id);

create policy "Students can insert own learning progress"
  on public.learning_progress for insert
  with check (auth.uid() = student_id);

create policy "Students can update own learning progress"
  on public.learning_progress for update
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

create policy "Students can delete own learning progress"
  on public.learning_progress for delete
  using (auth.uid() = student_id);

drop trigger if exists trg_learning_progress_updated_at on public.learning_progress;
create trigger trg_learning_progress_updated_at
  before update on public.learning_progress
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. TELEGRAM CONNECTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.telegram_connections (
  id uuid primary key default gen_random_uuid(),
  student_id uuid unique not null references public.students(id) on delete cascade,
  telegram_chat_id text,
  telegram_username text,
  verification_code text,
  verification_expires_at timestamptz,
  is_verified boolean not null default false,
  notifications_enabled boolean not null default true,
  verified_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.telegram_connections enable row level security;

create policy "Students can view own telegram connection"
  on public.telegram_connections for select
  using (auth.uid() = student_id);

create policy "Students can insert own telegram connection"
  on public.telegram_connections for insert
  with check (auth.uid() = student_id);

create policy "Students can update own telegram connection"
  on public.telegram_connections for update
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

create policy "Students can delete own telegram connection"
  on public.telegram_connections for delete
  using (auth.uid() = student_id);

drop trigger if exists trg_telegram_connections_updated_at on public.telegram_connections;
create trigger trg_telegram_connections_updated_at
  before update on public.telegram_connections
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. DETERMINISTIC ASSESSMENT EVALUATION RPC
-- ----------------------------------------------------------------------------
create or replace function public.evaluate_and_submit_assessment(p_assessment_id uuid)
returns public.results
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_assessment public.assessments%rowtype;
  v_existing_result public.results%rowtype;
  v_q record;
  v_earned numeric(8,2);
  v_is_correct boolean;
  v_kw record;
  v_matched_weight numeric(8,2);
  v_total_kw_weight numeric(8,2);
  v_answer_lower text;

  v_tech_earned numeric(8,2) := 0;
  v_tech_possible numeric(8,2) := 0;
  v_nontech_earned numeric(8,2) := 0;
  v_nontech_possible numeric(8,2) := 0;
  v_total_earned numeric(8,2) := 0;
  v_total_possible numeric(8,2) := 0;

  v_tech_score numeric(5,2) := 0;
  v_nontech_score numeric(5,2) := 0;
  v_overall_score numeric(5,2) := 0;

  v_breakdown jsonb := '[]'::jsonb;
  v_strengths text[] := '{}';
  v_weak_skills text[] := '{}';
  v_skill record;
  v_skill_pct numeric(5,2);
  v_summary text;

  v_result public.results%rowtype;
  v_res record;
  v_rec_id uuid;
  v_step text;
  v_step_idx integer;
  v_priority integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_assessment
  from public.assessments
  where id = p_assessment_id and student_id = v_user_id;

  if not found then
    raise exception 'Assessment not found or access denied';
  end if;

  if v_assessment.status = 'completed' then
    select * into v_existing_result
    from public.results
    where assessment_id = p_assessment_id and student_id = v_user_id;

    if found then
      return v_existing_result;
    end if;
  end if;

  -- Evaluate every active question against the student's saved answers
  for v_q in
    select
      q.id as question_id,
      q.category,
      q.skill_tag,
      q.question_type,
      q.max_points,
      k.correct_option,
      k.scoring_keywords,
      a.id as answer_id,
      a.selected_option,
      a.answer_text
    from public.questions q
    join public.question_answer_keys k on k.question_id = q.id
    left join public.answers a
      on a.question_id = q.id
     and a.assessment_id = p_assessment_id
     and a.student_id = v_user_id
    where q.is_active = true
    order by q.display_order asc
  loop
    v_earned := 0;
    v_is_correct := false;

    if v_q.question_type = 'single_choice' then
      if v_q.selected_option is not null and lower(trim(v_q.selected_option)) = lower(trim(v_q.correct_option)) then
        v_earned := v_q.max_points;
        v_is_correct := true;
      end if;
    elsif v_q.question_type = 'short_answer' then
      v_answer_lower := lower(coalesce(v_q.answer_text, ''));
      v_matched_weight := 0;
      v_total_kw_weight := 0;

      for v_kw in
        select
          lower(elem->>'keyword') as keyword,
          coalesce((elem->>'weight')::numeric, 1) as weight
        from jsonb_array_elements(coalesce(v_q.scoring_keywords, '[]'::jsonb)) as elem
      loop
        v_total_kw_weight := v_total_kw_weight + v_kw.weight;
        if v_kw.keyword <> '' and position(v_kw.keyword in v_answer_lower) > 0 then
          v_matched_weight := v_matched_weight + v_kw.weight;
        end if;
      end loop;

      if v_total_kw_weight > 0 and length(trim(v_answer_lower)) >= 12 then
        v_earned := round((least(v_matched_weight / v_total_kw_weight, 1.0) * v_q.max_points)::numeric, 2);
        v_is_correct := (v_earned >= (v_q.max_points * 0.6));
      end if;
    end if;

    -- Persist evaluated score onto the answer row (or insert blank answer record)
    if v_q.answer_id is not null then
      update public.answers
      set points_earned = v_earned,
          is_correct = v_is_correct
      where id = v_q.answer_id;
    else
      insert into public.answers (
        assessment_id, student_id, question_id, selected_option, answer_text, points_earned, is_correct
      ) values (
        p_assessment_id, v_user_id, v_q.question_id, null, null, 0, false
      );
    end if;

    v_total_earned := v_total_earned + v_earned;
    v_total_possible := v_total_possible + v_q.max_points;

    if v_q.category = 'technical' then
      v_tech_earned := v_tech_earned + v_earned;
      v_tech_possible := v_tech_possible + v_q.max_points;
    else
      v_nontech_earned := v_nontech_earned + v_earned;
      v_nontech_possible := v_nontech_possible + v_q.max_points;
    end if;
  end loop;

  if v_total_possible = 0 then
    raise exception 'No active assessment questions configured';
  end if;

  v_overall_score := round(((v_total_earned / v_total_possible) * 100)::numeric, 2);
  v_tech_score := case when v_tech_possible > 0 then round(((v_tech_earned / v_tech_possible) * 100)::numeric, 2) else 0 end;
  v_nontech_score := case when v_nontech_possible > 0 then round(((v_nontech_earned / v_nontech_possible) * 100)::numeric, 2) else 0 end;

  -- Aggregate skill-by-skill breakdown
  for v_skill in
    select
      q.skill_tag,
      q.category,
      coalesce(sum(a.points_earned), 0) as earned,
      sum(q.max_points) as possible
    from public.questions q
    join public.answers a
      on a.question_id = q.id
     and a.assessment_id = p_assessment_id
     and a.student_id = v_user_id
    where q.is_active = true
    group by q.skill_tag, q.category
    order by q.category, q.skill_tag
  loop
    v_skill_pct := case when v_skill.possible > 0 then round(((v_skill.earned / v_skill.possible) * 100)::numeric, 2) else 0 end;

    if v_skill_pct >= 75 then
      v_strengths := array_append(v_strengths, v_skill.skill_tag);
    elsif v_skill_pct < 65 then
      v_weak_skills := array_append(v_weak_skills, v_skill.skill_tag);
    end if;

    v_breakdown := v_breakdown || jsonb_build_array(
      jsonb_build_object(
        'skill_tag', v_skill.skill_tag,
        'category', v_skill.category,
        'earned', v_skill.earned,
        'possible', v_skill.possible,
        'percentage', v_skill_pct,
        'status', case
          when v_skill_pct >= 75 then 'strength'
          when v_skill_pct >= 65 then 'proficient'
          else 'gap'
        end
      )
    );
  end loop;

  v_summary := format(
    'You earned %s / %s points (%s%% overall), scoring %s%% in Technical skills and %s%% in Non-Technical skills. %s',
    v_total_earned,
    v_total_possible,
    v_overall_score,
    v_tech_score,
    v_nontech_score,
    case
      when array_length(v_weak_skills, 1) > 0 then
        'Priority growth areas identified: ' || array_to_string(v_weak_skills, ', ') || '.'
      else
        'Strong balanced performance across all evaluated skill domains.'
    end
  );

  -- Mark assessment completed
  update public.assessments
  set status = 'completed',
      completed_at = now()
  where id = p_assessment_id;

  -- Save result
  insert into public.results (
    assessment_id,
    student_id,
    overall_score,
    technical_score,
    non_technical_score,
    total_points_earned,
    total_points_possible,
    skill_breakdown,
    strengths,
    weak_skills,
    summary_feedback
  )
  values (
    p_assessment_id,
    v_user_id,
    v_overall_score,
    v_tech_score,
    v_nontech_score,
    v_total_earned,
    v_total_possible,
    v_breakdown,
    v_strengths,
    v_weak_skills,
    v_summary
  )
  returning * into v_result;

  -- Build personalized recommendations & roadmap learning_progress steps
  -- Prioritize weak skills first, then moderate skills if needed
  for v_res in
    select
      lr.*,
      coalesce((sb->>'percentage')::numeric, 0) as skill_pct
    from public.learning_resources lr
    join jsonb_array_elements(v_breakdown) sb
      on sb->>'skill_tag' = lr.skill_tag
    where (sb->>'percentage')::numeric < 80
    order by (sb->>'percentage')::numeric asc, lr.difficulty asc
  loop
    v_priority := case
      when v_res.skill_pct < 50 then 1
      when v_res.skill_pct < 65 then 2
      else 3
    end;

    insert into public.recommendations (
      result_id,
      student_id,
      resource_id,
      skill_tag,
      category,
      priority,
      title,
      provider,
      resource_type,
      estimated_hours,
      url,
      reason
    )
    values (
      v_result.id,
      v_user_id,
      v_res.id,
      v_res.skill_tag,
      v_res.category,
      v_priority,
      v_res.title,
      v_res.provider,
      v_res.resource_type,
      v_res.estimated_hours,
      v_res.url,
      format('Scored %s%% in %s — recommended to close this skill gap.', v_res.skill_pct, v_res.skill_tag)
    )
    returning id into v_rec_id;

    -- Create actionable learning steps in learning_progress
    v_step_idx := 1;
    for v_step in
      select value from jsonb_array_elements_text(v_res.steps)
    loop
      insert into public.learning_progress (
        student_id,
        recommendation_id,
        result_id,
        skill_tag,
        step_title,
        step_order,
        status
      )
      values (
        v_user_id,
        v_rec_id,
        v_result.id,
        v_res.skill_tag,
        v_step,
        v_step_idx,
        'not_started'
      );
      v_step_idx := v_step_idx + 1;
    end loop;
  end loop;

  -- If the student scored >= 80% in every skill, add advanced mastery recommendations
  if not exists (select 1 from public.recommendations where result_id = v_result.id) then
    for v_res in
      select * from public.learning_resources
      where difficulty = 'advanced'
      limit 4
    loop
      insert into public.recommendations (
        result_id, student_id, resource_id, skill_tag, category, priority,
        title, provider, resource_type, estimated_hours, url, reason
      )
      values (
        v_result.id, v_user_id, v_res.id, v_res.skill_tag, v_res.category, 3,
        v_res.title, v_res.provider, v_res.resource_type, v_res.estimated_hours, v_res.url,
        'Recommended for advanced mastery beyond your strong baseline.'
      )
      returning id into v_rec_id;

      v_step_idx := 1;
      for v_step in select value from jsonb_array_elements_text(v_res.steps)
      loop
        insert into public.learning_progress (
          student_id, recommendation_id, result_id, skill_tag, step_title, step_order, status
        ) values (
          v_user_id, v_rec_id, v_result.id, v_res.skill_tag, v_step, v_step_idx, 'not_started'
        );
        v_step_idx := v_step_idx + 1;
      end loop;
    end loop;
  end if;

  return v_result;
end;
$$;

-- Safe review RPC: only returns explanations/correct answers AFTER assessment is completed
create or replace function public.get_completed_assessment_review(p_assessment_id uuid)
returns table (
  question_id uuid,
  category text,
  skill_tag text,
  question_type text,
  prompt text,
  options jsonb,
  max_points integer,
  selected_option text,
  answer_text text,
  points_earned numeric,
  is_correct boolean,
  correct_option text,
  explanation text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.assessments
    where id = p_assessment_id and student_id = v_user_id and status = 'completed'
  ) then
    raise exception 'Completed assessment not found';
  end if;

  return query
  select
    q.id,
    q.category,
    q.skill_tag,
    q.question_type,
    q.prompt,
    q.options,
    q.max_points,
    a.selected_option,
    a.answer_text,
    coalesce(a.points_earned, 0),
    coalesce(a.is_correct, false),
    k.correct_option,
    k.explanation
  from public.questions q
  join public.question_answer_keys k on k.question_id = q.id
  left join public.answers a
    on a.question_id = q.id
   and a.assessment_id = p_assessment_id
   and a.student_id = v_user_id
  where q.is_active = true
  order by q.display_order asc;
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. SUPABASE STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('assessment-reports', 'assessment-reports', false)
on conflict (id) do nothing;

create policy "Students can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Students can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Anyone can read public avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Students can manage own assessment reports"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'assessment-reports'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'assessment-reports'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- ----------------------------------------------------------------------------
-- 8. NOTIFICATION EVENTS (n8n Idempotency & Delivery Audit)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 9. ENABLE REALTIME FOR STUDENT PORTAL TABLES
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.assessments;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.results;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.learning_progress;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.telegram_connections;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;
