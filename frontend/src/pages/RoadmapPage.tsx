import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Loader2,
  Map,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchAllRecommendations,
  fetchLearningProgress,
  subscribeToStudentRealtime,
  updateLearningStepStatus,
} from '../services/portalService';
import type {
  LearningProgressItem,
  LearningStatus,
  Recommendation,
} from '../types/database';

export function RoadmapPage() {
  const { student } = useAuth();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [steps, setSteps] = useState<LearningProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filterSkill, setFilterSkill] = useState<string>('all');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) return;
    let active = true;

    const loadRoadmap = () => {
      Promise.all([fetchAllRecommendations(student.id), fetchLearningProgress(student.id)])
        .then(([recs, prog]) => {
          if (!active) return;
          setRecommendations(recs);
          setSteps(prog);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Failed to load learning roadmap.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadRoadmap();
    const unsubscribe = subscribeToStudentRealtime(student.id, ['learning_progress'], loadRoadmap);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [student]);

  const handleStatusChange = async (stepId: string, status: LearningStatus) => {
    setUpdatingId(stepId);
    try {
      const updated = await updateLearningStepStatus(stepId, status);
      setSteps((prev) => prev.map((s) => (s.id === stepId ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update progress.');
    } finally {
      setUpdatingId(null);
    }
  };

  // Deduplicate recommendations by resource/title using latest result first
  const uniqueRecommendations = useMemo(() => {
    const seen = new Set<string>();
    return recommendations.filter((r) => {
      const key = `${r.skill_tag}-${r.title}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [recommendations]);

  const skills = useMemo(
    () => Array.from(new Set(uniqueRecommendations.map((r) => r.skill_tag))),
    [uniqueRecommendations]
  );

  const visibleRecs = useMemo(() => {
    if (filterSkill === 'all') return uniqueRecommendations;
    return uniqueRecommendations.filter((r) => r.skill_tag === filterSkill);
  }, [uniqueRecommendations, filterSkill]);

  const totalSteps = steps.length;
  const completedSteps = steps.filter((s) => s.status === 'completed').length;
  const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
              <Map className="h-6 w-6 text-indigo-600" />
              Personalized Learning Roadmap
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Generated directly from your assessment results. Track each learning milestone in real time.
            </p>
          </div>

          <div className="rounded-xl bg-indigo-50 px-4 py-3 text-right">
            <p className="text-xs font-semibold text-indigo-700">Roadmap Completion</p>
            <p className="text-2xl font-extrabold text-indigo-900">{progressPct}%</p>
            <p className="text-[11px] text-indigo-700">
              {completedSteps} of {totalSteps} steps completed
            </p>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterSkill('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                filterSkill === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Skills ({uniqueRecommendations.length})
            </button>
            {skills.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => setFilterSkill(skill)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  filterSkill === skill
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {skill}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {uniqueRecommendations.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <Sparkles className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">Your Roadmap Will Appear Here</h2>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Complete your skill assessment first so SKILLBRIDGE AI can identify your skill gaps and curate learning steps.
          </p>
          <Link
            to="/assessment"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Take Assessment
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleRecs.map((rec) => {
            const recSteps = steps.filter((s) => s.recommendation_id === rec.id);
            const recDone = recSteps.filter((s) => s.status === 'completed').length;

            return (
              <section
                key={rec.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {rec.skill_tag}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
                        {rec.resource_type} • ~{rec.estimated_hours} hrs
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-slate-900">{rec.title}</h2>
                    <p className="mt-0.5 text-xs text-slate-600">{rec.reason}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold text-slate-500">
                      {recDone}/{recSteps.length} done
                    </span>
                    <a
                      href={rec.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      {rec.provider}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/50">
                  {recSteps.map((step) => (
                    <div
                      key={step.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          disabled={updatingId === step.id}
                          onClick={() =>
                            handleStatusChange(
                              step.id,
                              step.status === 'completed' ? 'not_started' : 'completed'
                            )
                          }
                          className="mt-0.5 text-indigo-600 cursor-pointer disabled:opacity-50"
                          title="Toggle completed"
                        >
                          {step.status === 'completed' ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : step.status === 'in_progress' ? (
                            <Clock className="h-5 w-5 text-amber-500" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-300 hover:text-indigo-500" />
                          )}
                        </button>
                        <div>
                          <p
                            className={`text-sm font-medium ${
                              step.status === 'completed'
                                ? 'line-through text-slate-400'
                                : 'text-slate-800'
                            }`}
                          >
                            {step.step_title}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {(['not_started', 'in_progress', 'completed'] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            disabled={updatingId === step.id}
                            onClick={() => handleStatusChange(step.id, status)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                              step.status === status
                                ? status === 'completed'
                                  ? 'bg-emerald-600 text-white'
                                  : status === 'in_progress'
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-slate-700 text-white'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {status.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
