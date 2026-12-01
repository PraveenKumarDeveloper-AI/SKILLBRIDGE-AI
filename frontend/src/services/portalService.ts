import { supabase } from '../lib/supabase';
import type {
  Assessment,
  AssessmentResult,
  AssessmentReviewItem,
  AssessmentWithResult,
  LearningProgressItem,
  LearningStatus,
  Question,
  Recommendation,
  StudentAnswer,
  StudentProfile,
} from '../types/database';

export async function fetchActiveQuestions(): Promise<Question[]> {
  const { data, error } = await supabase
    .from('questions')
    .select('id, category, skill_tag, question_type, difficulty, prompt, options, max_points, display_order, is_active')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Question[];
}

export async function fetchStudentAssessments(studentId: string): Promise<AssessmentWithResult[]> {
  const { data, error } = await supabase
    .from('assessments')
    .select('*, results(*)')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as AssessmentWithResult[];
}

export async function getOrCreateInProgressAssessment(studentId: string): Promise<Assessment> {
  const { data: existing, error: fetchError } = await supabase
    .from('assessments')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'in_progress')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);
  if (existing) return existing as Assessment;

  const { data: created, error: createError } = await supabase
    .from('assessments')
    .insert({
      student_id: studentId,
      title: 'SKILLBRIDGE AI Comprehensive Skill Assessment',
      status: 'in_progress',
      current_question_index: 0,
    })
    .select('*')
    .single();

  if (createError) throw new Error(createError.message);
  return created as Assessment;
}

export async function createNewAssessment(studentId: string): Promise<Assessment> {
  const { data, error } = await supabase
    .from('assessments')
    .insert({
      student_id: studentId,
      title: 'SKILLBRIDGE AI Comprehensive Skill Assessment',
      status: 'in_progress',
      current_question_index: 0,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Assessment;
}

export async function fetchAssessmentById(assessmentId: string): Promise<Assessment | null> {
  const { data, error } = await supabase
    .from('assessments')
    .select('*')
    .eq('id', assessmentId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Assessment | null;
}

export async function updateAssessmentProgressIndex(assessmentId: string, index: number): Promise<void> {
  const { error } = await supabase
    .from('assessments')
    .update({ current_question_index: index })
    .eq('id', assessmentId);

  if (error) throw new Error(error.message);
}

export async function fetchAssessmentAnswers(assessmentId: string): Promise<StudentAnswer[]> {
  const { data, error } = await supabase
    .from('answers')
    .select('*')
    .eq('assessment_id', assessmentId);

  if (error) throw new Error(error.message);
  return (data ?? []) as StudentAnswer[];
}

export async function saveStudentAnswer(params: {
  assessmentId: string;
  studentId: string;
  questionId: string;
  selectedOption: string | null;
  answerText: string | null;
}): Promise<StudentAnswer> {
  const { data, error } = await supabase
    .from('answers')
    .upsert(
      {
        assessment_id: params.assessmentId,
        student_id: params.studentId,
        question_id: params.questionId,
        selected_option: params.selectedOption,
        answer_text: params.answerText,
        answered_at: new Date().toISOString(),
      },
      { onConflict: 'assessment_id,question_id' }
    )
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as StudentAnswer;
}

export async function submitAndEvaluateAssessment(assessmentId: string): Promise<AssessmentResult> {
  const { data, error } = await supabase.rpc('evaluate_and_submit_assessment', {
    p_assessment_id: assessmentId,
  });

  if (error) throw new Error(error.message);
  return data as AssessmentResult;
}

export async function fetchResultByAssessmentId(assessmentId: string): Promise<AssessmentResult | null> {
  const { data, error } = await supabase
    .from('results')
    .select('*')
    .eq('assessment_id', assessmentId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as AssessmentResult | null;
}

export async function fetchLatestResult(studentId: string): Promise<AssessmentResult | null> {
  const { data, error } = await supabase
    .from('results')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as AssessmentResult | null;
}

export async function fetchCompletedAssessmentReview(assessmentId: string): Promise<AssessmentReviewItem[]> {
  const { data, error } = await supabase.rpc('get_completed_assessment_review', {
    p_assessment_id: assessmentId,
  });

  if (error) throw new Error(error.message);
  return (data ?? []) as AssessmentReviewItem[];
}

export async function fetchRecommendationsForResult(resultId: string): Promise<Recommendation[]> {
  const { data, error } = await supabase
    .from('recommendations')
    .select('*')
    .eq('result_id', resultId)
    .order('priority', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Recommendation[];
}

export async function fetchAllRecommendations(studentId: string): Promise<Recommendation[]> {
  const { data, error } = await supabase
    .from('recommendations')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .order('priority', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Recommendation[];
}

export async function fetchLearningProgress(studentId: string): Promise<LearningProgressItem[]> {
  const { data, error } = await supabase
    .from('learning_progress')
    .select('*')
    .eq('student_id', studentId)
    .order('step_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as LearningProgressItem[];
}

export async function updateLearningStepStatus(
  stepId: string,
  status: LearningStatus,
  notes?: string
): Promise<LearningProgressItem> {
  const updatePayload: Record<string, unknown> = {
    status,
    completed_at: status === 'completed' ? new Date().toISOString() : null,
  };
  if (notes !== undefined) {
    updatePayload.notes = notes;
  }

  const { data, error } = await supabase
    .from('learning_progress')
    .update(updatePayload)
    .eq('id', stepId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as LearningProgressItem;
}

export async function uploadAssessmentReportToStorage(params: {
  student: StudentProfile;
  result: AssessmentResult;
  recommendations: Recommendation[];
}): Promise<string | null> {
  const { student, result, recommendations } = params;
  const path = `${student.id}/report-${result.assessment_id}.json`;

  const reportPayload = {
    generated_at: new Date().toISOString(),
    portal: 'SKILLBRIDGE AI - Student Portal',
    student: {
      name: student.name,
      register_number: student.register_number,
      email: student.email,
      department: student.department,
      college: student.college,
      year_of_study: student.year_of_study,
    },
    assessment_id: result.assessment_id,
    scores: {
      overall_score: result.overall_score,
      technical_score: result.technical_score,
      non_technical_score: result.non_technical_score,
      total_points_earned: result.total_points_earned,
      total_points_possible: result.total_points_possible,
    },
    strengths: result.strengths,
    weak_skills: result.weak_skills,
    skill_breakdown: result.skill_breakdown,
    recommendations: recommendations.map((r) => ({
      skill_tag: r.skill_tag,
      title: r.title,
      provider: r.provider,
      url: r.url,
      priority: r.priority,
    })),
  };

  const blob = new Blob([JSON.stringify(reportPayload, null, 2)], { type: 'application/json' });
  const { error: uploadError } = await supabase.storage
    .from('assessment-reports')
    .upload(path, blob, { upsert: true, contentType: 'application/json' });

  if (uploadError) {
    console.warn('Report storage upload skipped:', uploadError.message);
    return null;
  }

  await supabase
    .from('results')
    .update({ report_storage_path: path })
    .eq('id', result.id);

  return path;
}

export async function updateStudentProfile(
  studentId: string,
  updates: Pick<StudentProfile, 'name' | 'department' | 'college' | 'year_of_study' | 'bio' | 'target_role'>
): Promise<StudentProfile> {
  const { data, error } = await supabase
    .from('students')
    .update({
      name: updates.name.trim(),
      department: updates.department.trim(),
      college: updates.college.trim(),
      year_of_study: updates.year_of_study,
      bio: updates.bio.trim(),
      target_role: updates.target_role.trim(),
    })
    .eq('id', studentId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as StudentProfile;
}

export async function uploadStudentAvatar(studentId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'png';
  const filePath = `${studentId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, { upsert: true });

  if (uploadError) throw new Error(uploadError.message);

  const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const avatarUrl = publicUrlData.publicUrl;

  const { error: updateError } = await supabase
    .from('students')
    .update({ avatar_url: avatarUrl })
    .eq('id', studentId);

  if (updateError) throw new Error(updateError.message);
  return avatarUrl;
}

export async function changeStudentPassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export type RealtimePortalTable =
  | 'assessments'
  | 'results'
  | 'learning_progress';

export function subscribeToStudentRealtime(
  studentId: string,
  tables: RealtimePortalTable[],
  onChange: () => void
): () => void {
  const channelName = `student-realtime-${studentId}-${tables.join('-')}-${Math.random().toString(36).slice(2, 7)}`;
  const channel = supabase.channel(channelName);

  for (const table of tables) {
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
        filter: `student_id=eq.${studentId}`,
      },
      () => {
        onChange();
      }
    );
  }

  channel.subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
