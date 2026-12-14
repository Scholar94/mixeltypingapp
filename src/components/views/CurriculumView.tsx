import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Keyboard, Play, Sparkles, Volume2 } from 'lucide-react';
import { CURRICULUM_LEVELS } from '../../data/curriculum';
import { AppSettings, ChildProfile, CurriculumLesson, PracticeSession } from '../../types/mixel';
import { voiceCoach } from '../../utils/voiceCoach';
import { InteractiveKeyboard } from '../InteractiveKeyboard';
import { MixelMascot } from '../MixelMascot';
import { TypingEngine } from '../TypingEngine';

interface CurriculumViewProps {
  profile: ChildProfile;
  settings: AppSettings;
  onSessionComplete: (
    session: PracticeSession,
    keyDeltas: Record<string, { attempts: number; errors: number; totalTimeMs: number }>,
    wordDeltas: Record<string, { errors: number; attempts: number }>
  ) => void;
}

type LessonStage = 'EXPLAIN' | 'DEMO' | 'PRACTICE' | 'ASSESS';

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  profile,
  settings,
  onSessionComplete,
}) => {
  const [selectedLevelNum, setSelectedLevelNum] = useState<number>(1);
  const [activeLesson, setActiveLesson] = useState<CurriculumLesson | null>(null);
  const [stage, setStage] = useState<LessonStage>('EXPLAIN');
  const [demoCursor, setDemoCursor] = useState(0);

  // Animated keyboard demonstration loop
  useEffect(() => {
    if (!activeLesson || stage !== 'DEMO') return;
    setDemoCursor(0);
    const seq = activeLesson.demonstrationSequence;
    const t = window.setInterval(() => {
      setDemoCursor((prev) => (prev + 1) % Math.max(1, seq.length));
    }, 650);
    return () => window.clearInterval(t);
  }, [activeLesson, stage]);

  // Spoken instruction when viewing a lesson explanation
  useEffect(() => {
    if (!activeLesson || stage !== 'EXPLAIN') return;
    voiceCoach.speak(
      `${activeLesson.title}. ${activeLesson.subtitle}. ${activeLesson.explanation[0] || ''}`
    );
    return () => {
      voiceCoach.stop();
    };
  }, [activeLesson?.id, stage]);

  if (activeLesson) {
    const demoText = activeLesson.demonstrationSequence;
    const demoTarget = demoText[demoCursor] || 'f';

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div>
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Level {activeLesson.levelNumber} · Lesson {activeLesson.order}
            </p>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{activeLesson.title}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              {(
                [
                  { id: 'EXPLAIN', label: '1. Explain' },
                  { id: 'DEMO', label: '2. Demo' },
                  { id: 'PRACTICE', label: '3. Practice' },
                  { id: 'ASSESS', label: '4. Assessment' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStage(st.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    stage === st.id
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveLesson(null)}
              className="rounded-xl bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 whitespace-nowrap shrink-0"
            >
              All Lessons
            </button>
          </div>
        </div>

        {stage === 'EXPLAIN' && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <MixelMascot
              mood="coach"
              studentName={profile.name}
              tipLabel="Lesson Concept"
              message={activeLesson.subtitle}
            />
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">What You Will Learn</h2>
              {activeLesson.explanation.map((p, idx) => (
                <p key={idx} className="text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Helpful Tips</h3>
              <ul className="list-disc pl-5 text-sm text-slate-600 dark:text-slate-300 space-y-1">
                {activeLesson.tips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  voiceCoach.speak(
                    `${activeLesson.title}. ${activeLesson.explanation.join(' ')}`,
                    { force: true }
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
              >
                <Volume2 className="h-4 w-4" />
                Listen to Lesson
              </button>
              <button
                type="button"
                onClick={() => setStage('DEMO')}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                <Eye className="h-4 w-4" />
                Watch Animated Demonstration
              </button>
              <button
                type="button"
                onClick={() => setStage('PRACTICE')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Jump to Practice
              </button>
            </div>
          </div>
        )}

        {stage === 'DEMO' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Animated Finger & Key Demonstration
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Watch how each highlighted key pairs with the color-coded finger below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStage('PRACTICE')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
                >
                  Start Practice
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 font-mono-typing text-2xl text-center tracking-widest">
                {demoText.split('').map((ch, idx) => (
                  <span
                    key={idx}
                    className={
                      idx === demoCursor
                        ? 'bg-blue-600 text-white px-1.5 py-0.5 rounded-md'
                        : 'text-slate-400 dark:text-slate-500'
                    }
                  >
                    {ch === ' ' ? '␣' : ch}
                  </span>
                ))}
              </div>
            </div>

            <InteractiveKeyboard
              targetChar={demoTarget}
              layout={settings.keyboardLayout}
              showFingerGuides
            />
          </div>
        )}

        {stage === 'PRACTICE' && (
          <TypingEngine
            key={`${activeLesson.id}_practice`}
            profileId={profile.id}
            studentName={profile.name}
            title={`Practice: ${activeLesson.title}`}
            targetText={`${activeLesson.warmUpText} ${activeLesson.practiceText}`}
            mode="guided"
            targetWpm={Math.max(5, activeLesson.targetWpm - 2)}
            targetAccuracy={Math.max(82, activeLesson.targetAccuracy - 3)}
            settings={settings}
            onComplete={(sess, kd, wd) => {
              onSessionComplete(sess, kd, wd);
            }}
            onBack={() => setStage('ASSESS')}
          />
        )}

        {stage === 'ASSESS' && (
          <TypingEngine
            key={`${activeLesson.id}_assess`}
            profileId={profile.id}
            studentName={profile.name}
            title={`Assessment: ${activeLesson.title}`}
            targetText={activeLesson.assessmentText}
            mode="guided"
            lessonId={activeLesson.id}
            targetWpm={activeLesson.targetWpm}
            targetAccuracy={activeLesson.targetAccuracy}
            settings={settings}
            onComplete={onSessionComplete}
            onBack={() => setActiveLesson(null)}
          />
        )}
      </div>
    );
  }

  const currentLevel =
    CURRICULUM_LEVELS.find((l) => l.levelNumber === selectedLevelNum) || CURRICULUM_LEVELS[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          12-Level Typing Curriculum
        </h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Every lesson includes clear explanations, animated finger demonstrations, guided practice, and an assessment.
        </p>
      </div>

      {/* 12-Level Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {CURRICULUM_LEVELS.map((lvl) => {
          const completedCount = lvl.lessons.filter((ls) =>
            profile.completedLessonIds.includes(ls.id)
          ).length;
          const allDone = completedCount === lvl.lessons.length;
          const isSelected = lvl.levelNumber === selectedLevelNum;

          return (
            <button
              key={lvl.levelNumber}
              type="button"
              onClick={() => setSelectedLevelNum(lvl.levelNumber)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Level {lvl.levelNumber}</span>
                {allDone && <CheckCircle2 className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : 'text-emerald-500'}`} />}
              </div>
              <p className={`mt-1 text-xs font-bold line-clamp-2 ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                {lvl.title}
              </p>
              <p className={`mt-1.5 text-[11px] font-mono-typing tabular-nums ${isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {completedCount}/{lvl.lessons.length} done
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Level Lessons */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Level {currentLevel.levelNumber} · Badge Reward: {currentLevel.badgeTitle}
            </p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              {currentLevel.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-3xl">
              {currentLevel.description}
            </p>
          </div>
          <Sparkles className="h-6 w-6 text-amber-500 shrink-0" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentLevel.lessons.map((lesson) => {
            const done = profile.completedLessonIds.includes(lesson.id);
            return (
              <div
                key={lesson.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">
                      Lesson {lesson.order} · {lesson.row.toUpperCase()} row
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Passed
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {lesson.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lesson.subtitle}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-typing text-slate-500 dark:text-slate-400 tabular-nums">
                    Goal: {lesson.targetWpm} WPM · {lesson.targetAccuracy}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveLesson(lesson);
                      setStage('EXPLAIN');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    {done ? <Keyboard className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {done ? 'Review' : 'Start Lesson'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
