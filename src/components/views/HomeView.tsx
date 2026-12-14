import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  Clock,
  Flame,
  Gamepad2,
  GraduationCap,
  Hand,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { ALL_LESSONS } from '../../data/curriculum';
import { ChildProfile, LearningMode, NavSection } from '../../types/mixel';
import { analyzeProfileAdaptively, generateDailyPracticePlanner } from '../../utils/adaptiveEngine';
import { getIsoWeekKey, getTodayPracticeSeconds } from '../../utils/storage';
import { formatDuration } from '../../utils/typingMetrics';
import { MixelMascot } from '../MixelMascot';

interface HomeViewProps {
  profile: ChildProfile;
  onNavigate: (section: NavSection) => void;
  onStartMode: (mode: LearningMode, customTitle?: string, customText?: string, lessonId?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ profile, onNavigate, onStartMode }) => {
  const [heroImgError, setHeroImgError] = useState(false);

  const adaptive = analyzeProfileAdaptively(profile);
  const dailyPlan = generateDailyPracticePlanner(profile);
  const todaySec = getTodayPracticeSeconds(profile);
  const goalSec = Math.max(60, profile.goals.dailyMinutesTarget * 60);
  const goalPct = Math.min(100, Math.round((todaySec / goalSec) * 100));
  const lessonsPct = Math.round((profile.completedLessonIds.length / ALL_LESSONS.length) * 100);
  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyChallengeDone = profile.dailyChallengeCompletedDate === todayIso;
  const weeklyChallengeDone = profile.weeklyChallengeCompletedWeek === getIsoWeekKey();

  return (
    <div className="space-y-8">
      {/* 2-Column Balanced Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <div className="space-y-4">
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
              Welcome back, {profile.name} · Level: {profile.learningLevel} · Offline Library Ready
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
              Learn to Type. Play to Improve. Master the Keyboard.
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {adaptive.explanation}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4" />
              Continue Learning
            </button>
            <button
              type="button"
              onClick={() =>
                onStartMode(
                  'revision',
                  adaptive.customDrillTitle,
                  adaptive.customDrillText
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Target className="h-4 w-4 text-orange-500" />
              Start Smart Drill
            </button>
            <button
              type="button"
              onClick={() => onNavigate('academy')}
              className="inline-flex items-center gap-2 rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/40 px-5 py-3 text-sm font-semibold text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-950/70 whitespace-nowrap shrink-0"
            >
              <Hand className="h-4 w-4 text-orange-500" />
              Learn Hand Placement
            </button>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="h-4 w-4 text-purple-600" />
              Play Typing Games
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {!heroImgError ? (
            <img
              src="/src/assets/images/mixel_hero_banner_1797243616411.jpg"
              alt="Sunny study desk with colorful mechanical keyboard for MIXEL TYPING APP"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="h-64 lg:h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-64 lg:h-full w-full flex-col items-center justify-center bg-gradient-to-br from-blue-600 via-purple-600 to-orange-500 p-6 text-white text-center">
              <GraduationCap className="h-12 w-12 mb-3" />
              <p className="font-display text-xl font-bold">MIXEL TYPING STUDIO</p>
            </div>
          )}
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Current / Best Speed</span>
            <Sparkles className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-typing text-slate-900 dark:text-white tabular-nums">
            {profile.currentWpm} <span className="text-sm font-normal text-slate-500">WPM</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Personal Best: {profile.bestWpm} WPM · Goal: {profile.goals.targetWpm} WPM
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Typing Accuracy</span>
            <Target className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-typing text-emerald-600 dark:text-emerald-400 tabular-nums">
            {profile.currentAccuracy}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Target: {profile.goals.targetAccuracy}% · {profile.sessions.length} sessions logged
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Daily Practice Target</span>
            <Clock className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-typing text-slate-900 dark:text-white tabular-nums">
            {goalPct}%
          </p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${goalPct}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatDuration(todaySec)} of {profile.goals.dailyMinutesTarget}m today
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Curriculum & Streak</span>
            <Flame className="h-4 w-4 text-purple-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-typing text-slate-900 dark:text-white tabular-nums">
            {lessonsPct}% <span className="text-sm font-normal text-slate-500">lessons</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {profile.streakDays}-day streak · {profile.stars} stars earned
          </p>
        </div>
      </section>

      {/* Mixel Mascot Encouragement */}
      <MixelMascot
        mood={adaptive.priorityFocus === 'accuracy' ? 'coach' : 'happy'}
        studentName={profile.name}
        tipLabel="Mixel’s Adaptive Coach"
        message={`${adaptive.headline} Recommended lesson: "${adaptive.recommendedLesson.title}" (Level ${adaptive.recommendedLesson.levelNumber}).`}
      />

      {/* Daily Practice Planner + Daily Challenge & Parent Tasks */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Daily Practice Planner
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Age-tailored daily routine built offline for age {profile.age}.
              </p>
            </div>
            <CalendarCheck className="h-5 w-5 text-blue-600" />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dailyPlan.map((item, idx) => (
              <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {idx + 1}. {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.subtitle} · ~{item.durationMin} min
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.actionSection)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Daily & Weekly Challenges Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Daily & Weekly Challenges</h2>
              <Award className="h-5 w-5 text-amber-500" />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {dailyChallengeDone
                ? 'Daily Challenge complete! Try the Weekly Endurance Challenge or replay anytime.'
                : 'Complete today’s Daily Challenge (90%+ acc) or this week’s Weekly Challenge for bonus stars.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onStartMode('daily_challenge')}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 whitespace-nowrap shrink-0"
              >
                {dailyChallengeDone ? 'Replay Daily' : 'Start Daily Challenge'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onStartMode(
                    'timed',
                    'Weekly Challenge: Endurance Sprint',
                    'Across quiet mountain valleys and sunlit coastal towns, steady typists build confidence one clean word at a time. Keep your shoulders relaxed, keep your wrists light, and let accuracy guide every single sentence from beginning to end.'
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                {weeklyChallengeDone ? 'Weekly Complete (Replay)' : 'Start Weekly Challenge'}
              </button>
            </div>
          </div>

          {/* Parent-Assigned Tasks */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Parent & Teacher Assignments
              </h2>
              <BookOpen className="h-5 w-5 text-purple-600" />
            </div>
            {profile.assignedTasks.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No extra lessons assigned yet. Parents can assign lessons inside the Parent Dashboard.
              </p>
            ) : (
              <div className="space-y-2">
                {profile.assignedTasks.slice(0, 3).map((task) => {
                  const lesson = ALL_LESSONS.find((l) => l.id === task.lessonId);
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {task.completed ? 'Completed' : `Goal: ${task.targetWpm} WPM · ${task.targetAccuracy}%`}
                        </p>
                      </div>
                      {!task.completed && lesson && (
                        <button
                          type="button"
                          onClick={() =>
                            onStartMode('parent_assigned', lesson.title, lesson.assessmentText, lesson.id)
                          }
                          className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-700 whitespace-nowrap shrink-0"
                        >
                          Start
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
