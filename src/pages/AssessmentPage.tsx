import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Loader2,
  MessageSquare,
  Save,
  Send,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchActiveQuestions,
  fetchAssessmentAnswers,
  fetchAssessmentById,
  fetchRecommendationsForResult,
  getOrCreateInProgressAssessment,
  saveStudentAnswer,
  submitAndEvaluateAssessment,
  updateAssessmentProgressIndex,
  uploadAssessmentReportToStorage,
} from '../services/portalService';
import type { Assessment, Question, QuestionCategory } from '../types/database';

interface AnswerDraft {
  selected_option: string | null;
  answer_text: string;
}

export function AssessmentPage() {
  const { assessmentId } = useParams<{ assessmentId?: string }>();
  const { student } = useAuth();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answersMap, setAnswersMap] = useState<Record<string, AnswerDraft>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<'all' | QuestionCategory>('all');
  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) return;
    let mounted = true;

    async function load() {
      if (!student) return;
      try {
        const [questionList, targetAssessment] = await Promise.all([
          fetchActiveQuestions(),
          assessmentId
            ? fetchAssessmentById(assessmentId)
            : getOrCreateInProgressAssessment(student.id),
        ]);

        if (!mounted) return;

        if (!targetAssessment) {
          setError('Assessment not found.');
          setLoading(false);
          return;
        }

        if (targetAssessment.status === 'completed') {
          navigate(`/results/${targetAssessment.id}`, { replace: true });
          return;
        }

        const existingAnswers = await fetchAssessmentAnswers(targetAssessment.id);
        if (!mounted) return;

        const initialMap: Record<string, AnswerDraft> = {};
        for (const ans of existingAnswers) {
          initialMap[ans.question_id] = {
            selected_option: ans.selected_option,
            answer_text: ans.answer_text || '',
          };
        }

        setQuestions(questionList);
        setAssessment(targetAssessment);
        setAnswersMap(initialMap);
        setCurrentIndex(
          Math.min(targetAssessment.current_question_index || 0, Math.max(questionList.length - 1, 0))
        );
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Failed to load assessment.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [assessmentId, student, navigate]);

  const filteredQuestions = useMemo(() => {
    if (activeSection === 'all') return questions;
    return questions.filter((q) => q.category === activeSection);
  }, [questions, activeSection]);

  const currentQuestion = filteredQuestions[currentIndex] || questions[currentIndex] || null;

  const isQuestionAnswered = (q: Question): boolean => {
    const draft = answersMap[q.id];
    if (!draft) return false;
    if (q.question_type === 'single_choice') {
      return Boolean(draft.selected_option);
    }
    return draft.answer_text.trim().length > 0;
  };

  const answeredCount = questions.filter(isQuestionAnswered).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const persistAnswer = async (q: Question, draft: AnswerDraft) => {
    if (!assessment || !student) return;
    setSavingStatus('saving');
    try {
      await saveStudentAnswer({
        assessmentId: assessment.id,
        studentId: student.id,
        questionId: q.id,
        selectedOption: q.question_type === 'single_choice' ? draft.selected_option : null,
        answerText: q.question_type === 'short_answer' ? draft.answer_text : null,
      });
      setSavingStatus('saved');
    } catch (err) {
      setSavingStatus('idle');
      setError(err instanceof Error ? err.message : 'Failed to save answer.');
    }
  };

  const handleSelectOption = async (optionId: string) => {
    if (!currentQuestion) return;
    const nextDraft: AnswerDraft = {
      selected_option: optionId,
      answer_text: answersMap[currentQuestion.id]?.answer_text || '',
    };
    setAnswersMap((prev) => ({ ...prev, [currentQuestion.id]: nextDraft }));
    await persistAnswer(currentQuestion, nextDraft);
  };

  const handleTextChange = (text: string) => {
    if (!currentQuestion) return;
    setSavingStatus('idle');
    setAnswersMap((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        selected_option: null,
        answer_text: text,
      },
    }));
  };

  const handleSaveCurrentText = async () => {
    if (!currentQuestion || currentQuestion.question_type !== 'short_answer') return;
    const draft = answersMap[currentQuestion.id] || { selected_option: null, answer_text: '' };
    await persistAnswer(currentQuestion, draft);
  };

  const goToIndex = async (nextIdx: number) => {
    if (currentQuestion?.question_type === 'short_answer') {
      const draft = answersMap[currentQuestion.id];
      if (draft && draft.answer_text.trim()) {
        await persistAnswer(currentQuestion, draft);
      }
    }
    const clamped = Math.max(0, Math.min(nextIdx, filteredQuestions.length - 1));
    setCurrentIndex(clamped);
    if (assessment) {
      updateAssessmentProgressIndex(assessment.id, clamped).catch(() => {});
    }
  };

  const handleSectionSwitch = (section: 'all' | QuestionCategory) => {
    setActiveSection(section);
    setCurrentIndex(0);
  };

  const handleSubmitAssessment = async () => {
    if (!assessment || !student) return;
    setError('');

    // Ensure current text answer is saved prior to evaluation
    if (currentQuestion?.question_type === 'short_answer') {
      const draft = answersMap[currentQuestion.id];
      if (draft && draft.answer_text.trim()) {
        await persistAnswer(currentQuestion, draft);
      }
    }

    const unanswered = questions.filter((q) => !isQuestionAnswered(q));
    if (unanswered.length > 0) {
      setError(
        `Please answer all ${questions.length} questions before submitting (${unanswered.length} remaining).`
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitAndEvaluateAssessment(assessment.id);
      const recs = await fetchRecommendationsForResult(result.id);

      // Save downloadable report JSON into Supabase Storage
      await uploadAssessmentReportToStorage({ student, result, recommendations: recs }).catch(() => {});

      navigate(`/results/${assessment.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit assessment.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!assessment || questions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Assessment Unavailable</h2>
        <p className="mt-1 text-sm text-slate-500">
          {error || 'No active assessment questions found. Ensure supabase/seed.sql has been executed.'}
        </p>
      </div>
    );
  }

  const currentDraft = currentQuestion ? answersMap[currentQuestion.id] : undefined;

  return (
    <div className="space-y-6">
      {/* Header & Progress */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{assessment.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Answers are auto-saved to your Supabase session as you progress.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              {savingStatus === 'saving' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" /> Saving...
                </>
              ) : savingStatus === 'saved' ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Saved
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5 text-slate-500" /> {answeredCount}/{questions.length} Answered
                </>
              )}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5">
            <span>Overall Progress</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Section Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `All Questions (${questions.length})` },
              {
                id: 'technical',
                label: `Technical (${questions.filter((q) => q.category === 'technical').length})`,
              },
              {
                id: 'non_technical',
                label: `Non-Technical (${questions.filter((q) => q.category === 'non_technical').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSectionSwitch(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 flex items-center gap-2">
          <AlertCircle className="h-4.5 w-4.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question Card */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between">
          {currentQuestion && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      currentQuestion.category === 'technical'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-violet-50 text-violet-700'
                    }`}
                  >
                    {currentQuestion.category === 'technical' ? (
                      <Code2 className="h-3.5 w-3.5" />
                    ) : (
                      <MessageSquare className="h-3.5 w-3.5" />
                    )}
                    {currentQuestion.category === 'technical' ? 'Technical' : 'Non-Technical'}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                    {currentQuestion.skill_tag}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium capitalize text-slate-600">
                    {currentQuestion.difficulty}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Question {currentIndex + 1} of {filteredQuestions.length} • {currentQuestion.max_points} pts
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {currentQuestion.prompt}
              </h2>

              <div className="mt-6">
                {currentQuestion.question_type === 'single_choice' ? (
                  <div className="space-y-3">
                    {currentQuestion.options.map((opt) => {
                      const selected = currentDraft?.selected_option === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(opt.id)}
                          className={`w-full text-left rounded-xl border p-4 transition-all flex items-start gap-3.5 cursor-pointer ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold uppercase ${
                              selected
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span className="text-sm font-medium text-slate-800">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Your Written Response
                    </label>
                    <textarea
                      rows={5}
                      value={currentDraft?.answer_text || ''}
                      onChange={(e) => handleTextChange(e.target.value)}
                      onBlur={handleSaveCurrentText}
                      placeholder="Write a clear, concise explanation covering the key concepts..."
                      className="w-full rounded-xl border border-slate-200 p-4 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        Evaluated using predefined rubric keywords & explanation clarity.
                      </p>
                      <button
                        type="button"
                        onClick={handleSaveCurrentText}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save Draft
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-8 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => goToIndex(currentIndex - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            <div className="flex items-center gap-3">
              {currentIndex < filteredQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToIndex(currentIndex + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Next Question
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleSubmitAssessment}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {submitting ? 'Evaluating & Saving...' : 'Submit Assessment'}
              </button>
            </div>
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs h-fit">
          <h3 className="text-sm font-bold text-slate-900">Question Navigator</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Green indicators mark saved answers.
          </p>

          <div className="grid grid-cols-5 gap-2">
            {filteredQuestions.map((q, idx) => {
              const answered = isQuestionAnswered(q);
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-indigo-600 text-white ring-2 ring-indigo-600/30'
                      : answered
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span>Answered</span>
              <span className="font-bold text-emerald-700">{answeredCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Remaining</span>
              <span className="font-bold text-slate-900">{questions.length - answeredCount}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
