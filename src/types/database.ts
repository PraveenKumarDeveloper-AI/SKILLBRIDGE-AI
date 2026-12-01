export type QuestionCategory = 'technical' | 'non_technical';
export type QuestionType = 'single_choice' | 'short_answer';
export type AssessmentStatus = 'in_progress' | 'completed';
export type LearningStatus = 'not_started' | 'in_progress' | 'completed';

export interface QuestionOption {
  id: string;
  text: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  register_number: string;
  email: string;
  department: string;
  college: string;
  year_of_study: string;
  bio: string;
  target_role: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  category: QuestionCategory;
  skill_tag: string;
  question_type: QuestionType;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  prompt: string;
  options: QuestionOption[];
  max_points: number;
  display_order: number;
  is_active: boolean;
}

export interface Assessment {
  id: string;
  student_id: string;
  title: string;
  status: AssessmentStatus;
  current_question_index: number;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}

export interface StudentAnswer {
  id: string;
  assessment_id: string;
  student_id: string;
  question_id: string;
  selected_option: string | null;
  answer_text: string | null;
  points_earned: number | null;
  is_correct: boolean | null;
  answered_at: string;
}

export interface SkillBreakdownItem {
  skill_tag: string;
  category: QuestionCategory;
  earned: number;
  possible: number;
  percentage: number;
  status: 'strength' | 'proficient' | 'gap';
}

export interface AssessmentResult {
  id: string;
  assessment_id: string;
  student_id: string;
  overall_score: number;
  technical_score: number;
  non_technical_score: number;
  total_points_earned: number;
  total_points_possible: number;
  skill_breakdown: SkillBreakdownItem[];
  strengths: string[];
  weak_skills: string[];
  summary_feedback: string;
  report_storage_path: string | null;
  created_at: string;
}

export interface AssessmentReviewItem {
  question_id: string;
  category: QuestionCategory;
  skill_tag: string;
  question_type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  max_points: number;
  selected_option: string | null;
  answer_text: string | null;
  points_earned: number;
  is_correct: boolean;
  correct_option: string | null;
  explanation: string;
}

export interface Recommendation {
  id: string;
  result_id: string;
  student_id: string;
  resource_id: string | null;
  skill_tag: string;
  category: QuestionCategory;
  priority: number;
  title: string;
  provider: string;
  resource_type: 'course' | 'article' | 'project' | 'practice';
  estimated_hours: number;
  url: string;
  reason: string;
  created_at: string;
}

export interface LearningProgressItem {
  id: string;
  student_id: string;
  recommendation_id: string | null;
  result_id: string | null;
  skill_tag: string;
  step_title: string;
  step_order: number;
  status: LearningStatus;
  notes: string;
  completed_at: string | null;
  updated_at: string;
}

export interface AssessmentWithResult extends Assessment {
  results: AssessmentResult | AssessmentResult[] | null;
}
