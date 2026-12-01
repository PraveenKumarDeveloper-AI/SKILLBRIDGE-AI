import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  Loader2,
  PlusCircle,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import {
  createNewAssessment,
  fetchStudentAssessments,
  subscribeToStudentRealtime,
} from '../services/portalService';
import type { AssessmentResult, AssessmentWithResult } from '../types/database';

function getResult(a: AssessmentWithResult): AssessmentResult | null {
  if (!a.results) return null;
  return Array.isArray(a.results) ? a.results[0] ?? null : a.results;
}

export function HistoryPage() {
  const { student } = useAuth();
  const navigate = useNavigate();

  const [attempts, setAttempts] = useState<AssessmentWithResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) return;
    let active = true;

    const loadHistory = () => {
      fetchStudentAssessments(student.id)
        .then((list) => {
          if (active) setAttempts(list);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Unable to fetch assessment history.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadHistory();
    const unsubscribe = subscribeToStudentRealtime(
      student.id,
      ['assessments', 'results'],
      loadHistory
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [student]);

  const handleStartNew = async () => {
    if (!student) return;
    setCreating(true);
    try {
      const created = await createNewAssessment(student.id);
      navigate(`/assessment/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create assessment.');
      setCreating(false);
    }
  };

  const completedWithResults = attempts
    .filter((a) => a.status === 'completed')
    .map((a) => ({ attempt: a, result: getResult(a) }))
    .filter((item): item is { attempt: AssessmentWithResult; result: AssessmentResult } => Boolean(item.result))
    .reverse();

  const trendData = completedWithResults.map(({ attempt, result }, idx) => ({
    attempt: `Attempt ${idx + 1}`,
    date: new Date(attempt.completed_at || attempt.created_at).toLocaleDateString(),
    overall: Number(result.overall_score),
    technical: Number(result.technical_score),
    nonTechnical: Number(result.non_technical_score),
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <History className="h-6 w-6 text-indigo-600" />
            Assessment History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review all previous assessment attempts, scores, dates, and detailed reports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartNew}
          disabled={creating}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          {creating ? 'Starting...' : 'New Assessment'}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {trendData.length >= 2 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-1">Score Progression Over Time</h2>
          <p className="text-xs text-slate-500 mb-4">
            Compare your technical, non-technical, and overall scores across attempts
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 16, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="attempt" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="overall" name="Overall %" stroke="#4f46e5" strokeWidth={2.5} />
                <Line type="monotone" dataKey="technical" name="Technical %" stroke="#0ea5e9" strokeWidth={2} />
                <Line type="monotone" dataKey="nonTechnical" name="Non-Technical %" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {attempts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <ClipboardCheck className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No Assessments Recorded</h2>
          <p className="mt-1 text-sm text-slate-500">
            Start your first assessment to track your skill development over time.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Assessment
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Date
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Status
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Technical
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Non-Technical
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Overall
                  </th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {attempts.map((a) => {
                  const res = getResult(a);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-semibold text-slate-900">{a.title}</td>
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {new Date(a.completed_at || a.started_at).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {a.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5" /> In Progress
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {res ? `${res.technical_score}%` : '—'}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {res ? `${res.non_technical_score}%` : '—'}
                      </td>
                      <td className="px-6 py-4 font-bold text-indigo-700">
                        {res ? `${res.overall_score}%` : '—'}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {a.status === 'completed' ? (
                          <Link
                            to={`/results/${a.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            View Results <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <Link
                            to={`/assessment/${a.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            Resume <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
