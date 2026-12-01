import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  TrendingUp,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createNewAssessment,
  fetchLearningProgress,
  fetchStudentAssessments,
  subscribeToStudentRealtime,
} from '../services/portalService';
import type {
  AssessmentResult,
  AssessmentWithResult,
  LearningProgressItem,
} from '../types/database';

function extractResult(item: AssessmentWithResult): AssessmentResult | null {
  if (!item.results) return null;
  return Array.isArray(item.results) ? item.results[0] ?? null : item.results;
}

export function DashboardPage() {
  const { student } = useAuth();
  const navigate = useNavigate();

  const [assessments, setAssessments] = useState<AssessmentWithResult[]>([]);
  const [learningSteps, setLearningSteps] = useState<LearningProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingNew, setStartingNew] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) return;
    let active = true;

    const loadDashboard = () => {
      Promise.all([
        fetchStudentAssessments(student.id),
        fetchLearningProgress(student.id),
      ])
        .then(([assList, steps]) => {
          if (!active) return;
          setAssessments(assList);
          setLearningSteps(steps);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadDashboard();
    const unsubscribe = subscribeToStudentRealtime(
      student.id,
      ['assessments', 'results', 'learning_progress'],
      loadDashboard
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [student]);

  const inProgress = assessments.find((a) => a.status === 'in_progress') ?? null;
  const completedAssessments = assessments.filter((a) => a.status === 'completed');
  const latestCompleted = completedAssessments[0] ?? null;
  const latestResult = latestCompleted ? extractResult(latestCompleted) : null;

  const totalSteps = learningSteps.length;
  const completedSteps = learningSteps.filter((s) => s.status === 'completed').length;
  const inProgressSteps = learningSteps.filter((s) => s.status === 'in_progress').length;
  const learningPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  const handleStartAssessment = async () => {
    if (!student) return;
    if (inProgress) {
      navigate(`/assessment/${inProgress.id}`);
      return;
    }
    setStartingNew(true);
    try {
      const created = await createNewAssessment(student.id);
      navigate(`/assessment/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start assessment.');
      setStartingNew(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center gap-2.5">
          <AlertCircle className="h-4.5 w-4.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hero Welcome & Student Profile Summary */}
      <section className="rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SKILLBRIDGE AI Student Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {student?.name || 'Student'}
            </h1>
            <p className="text-sm text-indigo-100 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Reg No: {student?.register_number}</span>
              <span>•</span>
              <span>{student?.department}</span>
              <span>•</span>
              <span>{student?.college}</span>
              <span>•</span>
              <span>{student?.year_of_study}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleStartAssessment}
              disabled={startingNew}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 transition-colors cursor-pointer disabled:opacity-60"
            >
              <ClipboardCheck className="h-4.5 w-4.5" />
              <span>
                {inProgress
                  ? 'Resume In-Progress Assessment'
                  : startingNew
                    ? 'Preparing Assessment...'
                    : 'Start New Assessment'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Key Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Assessment Status
            </span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              {inProgress ? <Clock className="h-4.5 w-4.5" /> : <CheckCircle2 className="h-4.5 w-4.5" />}
            </div>
          </div>
          <p className="mt-3 text-xl font-bold text-slate-900">
            {inProgress
              ? 'In Progress'
              : completedAssessments.length > 0
                ? 'Completed'
                : 'Not Started'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {completedAssessments.length} completed{' '}
            {completedAssessments.length === 1 ? 'attempt' : 'attempts'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Latest Overall Score
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Award className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {latestResult ? `${latestResult.overall_score}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {latestResult
              ? `Tech ${latestResult.technical_score}% • Soft ${latestResult.non_technical_score}%`
              : 'Complete an assessment to view scores'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Learning Progress
            </span>
            <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">{learningPct}%</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-violet-600 transition-all"
              style={{ width: `${learningPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {completedSteps} of {totalSteps} roadmap steps done
          </p>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Completed Assessments & Scores */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Completed Assessments & Scores</h2>
              <p className="text-xs text-slate-500">Your evaluated attempts from Supabase</p>
            </div>
            <Link
              to="/history"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {completedAssessments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
              <TrendingUp className="mx-auto h-9 w-9 text-slate-300" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">No completed assessments yet</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Take your first Technical & Non-Technical assessment to calculate your real scores, skill gaps, and custom roadmap.
              </p>
              <button
                type="button"
                onClick={handleStartAssessment}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Start Assessment
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {completedAssessments.slice(0, 5).map((item) => {
                const res = extractResult(item);
                return (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Completed on{' '}
                        {new Date(item.completed_at || item.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>

                    {res && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          Tech: {res.technical_score}%
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          Soft: {res.non_technical_score}%
                        </span>
                        <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                          Overall: {res.overall_score}%
                        </span>
                        <Link
                          to={`/results/${item.id}`}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          View Report
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Roadmap Focus & Profile Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-slate-900">Learning Roadmap</h2>
              <Link to="/roadmap" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                Open Roadmap
              </Link>
            </div>

            {totalSteps === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                Complete an assessment to automatically generate personalized skill-gap modules and step-by-step learning milestones.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>{completedSteps} completed</span>
                  <span>{inProgressSteps} in progress</span>
                  <span>{totalSteps - completedSteps - inProgressSteps} pending</span>
                </div>

                <div className="space-y-2">
                  {learningSteps.slice(0, 4).map((step) => (
                    <div
                      key={step.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {step.step_title}
                        </p>
                        <p className="text-[11px] text-slate-500">{step.skill_tag}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          step.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : step.status === 'in_progress'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {step.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {latestResult && (
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Latest Skill Snapshot
              </p>
              <div className="flex flex-wrap gap-1.5">
                {latestResult.strengths.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                  >
                    + {s}
                  </span>
                ))}
                {latestResult.weak_skills.map((w) => (
                  <span
                    key={w}
                    className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800"
                  >
                    Gap: {w}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
