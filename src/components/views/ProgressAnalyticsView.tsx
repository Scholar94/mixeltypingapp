import React, { useMemo, useState } from 'react';
import { Award, Flame, Gamepad2, Target, TrendingUp } from 'lucide-react';
import { ALL_LESSONS } from '../../data/curriculum';
import { ChildProfile } from '../../types/mixel';
import { analyzeProfileAdaptively } from '../../utils/adaptiveEngine';
import { formatDuration } from '../../utils/typingMetrics';

interface ProgressAnalyticsViewProps {
  profile: ChildProfile;
}

export const ProgressAnalyticsView: React.FC<ProgressAnalyticsViewProps> = ({ profile }) => {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const adaptive = analyzeProfileAdaptively(profile);

  const chartPoints = useMemo(() => {
    const sessions = [...profile.sessions].slice(-12);
    if (sessions.length === 0) return [];

    if (timeframe === 'daily') {
      return sessions.map((s, idx) => ({
        label: `#${idx + 1}`,
        wpm: s.wpm,
        accuracy: s.accuracy,
      }));
    }

    // Group by week or month
    const buckets = new Map<string, { wpmSum: number; accSum: number; count: number }>();
    profile.sessions.forEach((s) => {
      const d = new Date(s.timestamp);
      const key =
        timeframe === 'weekly'
          ? `W${Math.ceil(d.getDate() / 7)} ${d.toLocaleString('en-US', { month: 'short' })}`
          : d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const prev = buckets.get(key) || { wpmSum: 0, accSum: 0, count: 0 };
      buckets.set(key, {
        wpmSum: prev.wpmSum + s.wpm,
        accSum: prev.accSum + s.accuracy,
        count: prev.count + 1,
      });
    });

    return Array.from(buckets.entries())
      .slice(-8)
      .map(([label, b]) => ({
        label,
        wpm: Math.round(b.wpmSum / b.count),
        accuracy: Math.round(b.accSum / b.count),
      }));
  }, [profile.sessions, timeframe]);

  const maxWpmChart = Math.max(40, ...chartPoints.map((p) => p.wpm), 10);
  const gamesCompleted = Object.values(profile.gameScores).reduce((sum, g) => sum + g.plays, 0);
  const testsCompleted = profile.sessions.filter((s) => s.mode === 'examination').length;
  const lessonPct = Math.round((profile.completedLessonIds.length / ALL_LESSONS.length) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            My Progress & Analytics
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Track typing speed, accuracy trends, completed lessons, and adaptive key diagnostics for {profile.name}.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start">
          {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize whitespace-nowrap shrink-0 ${
                timeframe === tf
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* 8-Metric Comprehensive Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {[
          { label: 'Current Speed', value: `${profile.currentWpm} WPM`, sub: `Average: ${profile.averageWpm} WPM`, icon: TrendingUp },
          { label: 'Best Speed', value: `${profile.bestWpm} WPM`, sub: `Current Accuracy: ${profile.currentAccuracy}%`, icon: Target },
          { label: 'Total Practice Time', value: formatDuration(profile.totalPracticeSeconds), sub: `${profile.streakDays}-day learning streak`, icon: Flame },
          { label: 'Curriculum & Arcade', value: `${profile.completedLessonIds.length}/${ALL_LESSONS.length}`, sub: `${gamesCompleted} game runs · ${testsCompleted} tests`, icon: Gamepad2 },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>{card.label}</span>
                <Icon className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-bold font-mono-typing text-slate-900 dark:text-white tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Visual Charts: Speed & Accuracy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* WPM Bar Chart */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Typing Speed Improvement (WPM)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">{timeframe} view</span>
          </div>

          {chartPoints.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Complete a lesson or practice session to populate your speed chart.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-48 pt-6 border-b border-slate-200 dark:border-slate-800 pb-2">
              {chartPoints.map((pt, i) => {
                const heightPct = Math.max(8, Math.round((pt.wpm / maxWpmChart) * 100));
                return (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
                    <span className="text-[11px] font-mono-typing font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                      {pt.wpm}
                    </span>
                    <div
                      className="w-full max-w-10 rounded-t-lg bg-blue-600/90 transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[10px] font-mono-typing text-slate-500 dark:text-slate-400 truncate max-w-full">
                      {pt.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Accuracy Bar Chart */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Accuracy Consistency (%)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Target: {profile.goals.targetAccuracy}%</span>
          </div>

          {chartPoints.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Complete a session to track your accuracy trend.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-48 pt-6 border-b border-slate-200 dark:border-slate-800 pb-2">
              {chartPoints.map((pt, i) => (
                <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[11px] font-mono-typing font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {pt.accuracy}%
                  </span>
                  <div
                    className={`w-full max-w-10 rounded-t-lg transition-all ${
                      pt.accuracy >= 90 ? 'bg-emerald-500' : 'bg-orange-500'
                    }`}
                    style={{ height: `${Math.max(10, pt.accuracy)}%` }}
                  />
                  <span className="text-[10px] font-mono-typing text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {pt.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Curriculum Completion & Adaptive Key Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Lesson Completion & Badges
            </h2>
            <span className="text-xs font-mono-typing font-bold text-blue-600 tabular-nums">
              {lessonPct}% Complete
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-blue-600 to-purple-600 rounded-full" style={{ width: `${lessonPct}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 text-sm">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500">Achievements Unlocked</p>
              <p className="text-lg font-bold font-mono-typing tabular-nums text-slate-900 dark:text-white flex items-center gap-1.5 mt-0.5">
                <Award className="h-4 w-4 text-amber-500" />
                {profile.unlockedAchievementIds.length} / 12
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500">Certificates Earned</p>
              <p className="text-lg font-bold font-mono-typing tabular-nums text-slate-900 dark:text-white mt-0.5">
                {profile.certificates.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Adaptive Key & Row Diagnostics (Offline)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Keys Needing Extra Care
              </p>
              {adaptive.weakKeys.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  No weak keys detected yet—great accuracy!
                </p>
              ) : (
                <div className="space-y-1.5">
                  {adaptive.weakKeys.map((k) => (
                    <div key={k.key} className="flex justify-between font-mono-typing text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        Key “{k.key.toUpperCase()}”
                      </span>
                      <span className="text-orange-600 dark:text-orange-400 tabular-nums">
                        {k.errorRate}% error rate
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Row Accuracy Breakdown
              </p>
              {adaptive.weakRows.length === 0 ? (
                <p className="text-xs text-slate-500">Practise more lessons to gather row data.</p>
              ) : (
                <div className="space-y-1.5">
                  {adaptive.weakRows.map((r) => (
                    <div key={r.row} className="flex justify-between text-xs">
                      <span className="capitalize font-semibold text-slate-800 dark:text-slate-200">
                        {r.row} row
                      </span>
                      <span className="font-mono-typing tabular-nums text-slate-600 dark:text-slate-300">
                        {r.accuracy}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Learning History Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Learning History</h2>
        {profile.sessions.length === 0 ? (
          <p className="text-sm text-slate-500">No sessions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Activity</th>
                  <th className="py-2 pr-4 font-semibold">Mode</th>
                  <th className="py-2 pr-4 font-semibold">WPM</th>
                  <th className="py-2 pr-4 font-semibold">Accuracy</th>
                  <th className="py-2 pr-4 font-semibold">Time</th>
                  <th className="py-2 font-semibold">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {[...profile.sessions].reverse().slice(0, 12).map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{s.title}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {s.mode.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-typing font-semibold text-blue-600 dark:text-blue-400">
                      {s.wpm}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-typing">{s.accuracy}%</td>
                    <td className="py-2.5 pr-4 font-mono-typing text-slate-500">
                      {formatDuration(s.durationSec)}
                    </td>
                    <td className="py-2.5 text-xs font-semibold">
                      <span className={s.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-orange-600'}>
                        {s.passed ? 'Passed' : 'Practised'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
