import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FileDown,
  Loader2,
  Printer,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  XCircle,
  ClipboardCheck,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchCompletedAssessmentReview,
  fetchLatestResult,
  fetchRecommendationsForResult,
  fetchResultByAssessmentId,
  subscribeToStudentRealtime,
} from '../services/portalService';
import type {
  AssessmentResult,
  AssessmentReviewItem,
  Recommendation,
} from '../types/database';

export function ResultsPage() {
  const { assessmentId } = useParams<{ assessmentId?: string }>();
  const { student } = useAuth();

  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [reviewItems, setReviewItems] = useState<AssessmentReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) return;
    let active = true;

    async function load() {
      if (!student) return;
      try {
        const res = assessmentId
          ? await fetchResultByAssessmentId(assessmentId)
          : await fetchLatestResult(student.id);

        if (!active) return;
        setResult(res);

        if (res) {
          const [recs, review] = await Promise.all([
            fetchRecommendationsForResult(res.id),
            fetchCompletedAssessmentReview(res.assessment_id),
          ]);
          if (!active) return;
          setRecommendations(recs);
          setReviewItems(review);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load assessment results.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    const unsubscribe = subscribeToStudentRealtime(student.id, ['results'], load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [assessmentId, student]);

  const handleDownloadJsonReport = () => {
    if (!student || !result) return;
    const payload = {
      generated_at: new Date().toISOString(),
      student: {
        name: student.name,
        register_number: student.register_number,
        email: student.email,
        department: student.department,
        college: student.college,
        year_of_study: student.year_of_study,
      },
      result,
      recommendations,
      answer_review: reviewItems,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SKILLBRIDGE-Report-${student.register_number}-${result.assessment_id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <ClipboardCheck className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">No Assessment Results Yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          Complete an assessment first to view your evaluated scores, skill charts, and report.
        </p>
        <Link
          to="/assessment"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Start Assessment
        </Link>
      </div>
    );
  }

  const breakdown = Array.isArray(result.skill_breakdown) ? result.skill_breakdown : [];
  const barData = breakdown.map((item) => ({
    name: item.skill_tag.length > 16 ? `${item.skill_tag.slice(0, 15)}…` : item.skill_tag,
    fullSkill: item.skill_tag,
    score: Number(item.percentage),
    category: item.category,
  }));

  const radarData = breakdown.map((item) => ({
    skill: item.skill_tag.split(' ')[0],
    score: Number(item.percentage),
    fullMark: 100,
  }));

  return (
    <div className="space-y-6 print-full">
      {/* Report Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              SKILLBRIDGE AI • Official Student Assessment Report
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {student?.name} ({student?.register_number})
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {student?.department} • {student?.college} • Evaluated on{' '}
              {new Date(result.created_at).toLocaleString()}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadJsonReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <FileDown className="h-4 w-4" />
              Export Report JSON
            </button>
          </div>
        </div>

        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 border border-slate-100">
          {result.summary_feedback}
        </p>
      </div>

      {/* Score Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-100">
              Overall Score
            </span>
            <Award className="h-5 w-5 text-indigo-100" />
          </div>
          <p className="mt-3 text-4xl font-extrabold">{result.overall_score}%</p>
          <p className="mt-1 text-xs text-indigo-100">
            {result.total_points_earned} / {result.total_points_possible} total points
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Technical Score
            </span>
            <TrendingUp className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{result.technical_score}%</p>
          <div className="mt-2.5 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${result.technical_score}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Non-Technical Score
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{result.non_technical_score}%</p>
          <div className="mt-2.5 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${result.non_technical_score}%` }}
            />
          </div>
        </div>
      </div>

      {/* Strengths & Weak Skills */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Verified Strengths (≥ 75%)
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {result.strengths.length > 0 ? (
              result.strengths.map((s) => (
                <span
                  key={s}
                  className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                >
                  {s}
                </span>
              ))
            ) : (
              <p className="text-xs text-slate-500">
                No skills reached the 75% strength threshold yet. Focus on your learning roadmap below!
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-500" />
            Skill Gaps to Improve (&lt; 65%)
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {result.weak_skills.length > 0 ? (
              result.weak_skills.map((w) => (
                <span
                  key={w}
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-800"
                >
                  {w}
                </span>
              ))
            ) : (
              <p className="text-xs text-slate-500">
                Great work! No critical skill gaps below 65% were detected.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Charts */}
      {breakdown.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Skill Performance Breakdown</h2>
            <p className="text-xs text-slate-500 mb-4">Percentage earned across each assessed domain</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -15, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: number) => [`${val}%`, 'Score']}
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullSkill || ''}
                  />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                    {barData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          entry.score >= 75
                            ? '#10b981'
                            : entry.score >= 65
                              ? '#6366f1'
                              : '#f43f5e'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Competency Radar</h2>
            <p className="text-xs text-slate-500 mb-4">Visual balance across technical & soft skills</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#4f46e5"
                    fill="#6366f1"
                    fillOpacity={0.35}
                  />
                  <Tooltip formatter={(val: number) => [`${val}%`, 'Score']} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recommended Courses & Learning Resources */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              Recommended Courses & Resources
            </h2>
            <p className="text-xs text-slate-500">
              Tailored automatically from your assessment gaps and synced to your Learning Roadmap.
            </p>
          </div>
          <Link
            to="/roadmap"
            className="no-print text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Open Interactive Roadmap →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-indigo-200 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {rec.skill_tag}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      rec.priority === 1
                        ? 'bg-rose-100 text-rose-700'
                        : rec.priority === 2
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {rec.priority === 1 ? 'High Priority' : rec.priority === 2 ? 'Recommended' : 'Enrichment'}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-slate-900">{rec.title}</h3>
                <p className="mt-1 text-xs text-slate-600">{rec.reason}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-500">
                  {rec.provider} • ~{rec.estimated_hours}h
                </span>
                <a
                  href={rec.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Open Resource <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Answer Review */}
      {reviewItems.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Question-by-Question Evaluation</h2>
          <div className="space-y-4">
            {reviewItems.map((item, idx) => (
              <div
                key={item.question_id}
                className="rounded-xl border border-slate-200 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    Q{idx + 1} • {item.skill_tag}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.is_correct
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {item.is_correct ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {item.points_earned} / {item.max_points} pts
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{item.prompt}</p>
                <p className="text-xs text-slate-700">
                  <span className="font-semibold">Your answer:</span>{' '}
                  {item.question_type === 'single_choice'
                    ? item.options.find((o) => o.id === item.selected_option)?.text || 'No answer'
                    : item.answer_text || 'No answer'}
                </p>
                {item.question_type === 'single_choice' && item.correct_option && !item.is_correct && (
                  <p className="text-xs text-emerald-700">
                    <span className="font-semibold">Correct answer:</span>{' '}
                    {item.options.find((o) => o.id === item.correct_option)?.text}
                  </p>
                )}
                <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-2.5">
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
