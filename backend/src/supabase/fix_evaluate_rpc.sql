-- Run this in Supabase SQL Editor to fix "invalid input syntax for type json"
-- when submitting an assessment.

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

  update public.assessments
  set status = 'completed',
      completed_at = now()
  where id = p_assessment_id;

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
