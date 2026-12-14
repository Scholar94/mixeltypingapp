import React, { useEffect, useState } from 'react';
import { BookA, CheckCircle2, Command, Hand, Monitor, Search, Sparkles } from 'lucide-react';
import { TYPING_DICTIONARY, WINDOWS_SHORTCUTS } from '../../data/storiesAndDictionary';
import { AppSettings } from '../../types/mixel';
import { soundEngine } from '../../utils/soundEngine';
import { HandPlacementTrainer } from '../HandPlacementTrainer';
import { InteractiveKeyboard } from '../InteractiveKeyboard';
import { MixelMascot } from '../MixelMascot';

interface KeyboardAcademyViewProps {
  settings: AppSettings;
  onPracticeWord: (word: string) => void;
  onStartHomeRowLesson?: () => void;
}

type AcademyTab = 'hands' | 'demonstrations' | 'posture' | 'shortcuts' | 'dictionary';

export const KeyboardAcademyView: React.FC<KeyboardAcademyViewProps> = ({
  settings,
  onPracticeWord,
  onStartHomeRowLesson,
}) => {
  const [tab, setTab] = useState<AcademyTab>('hands');
  const [demoMode, setDemoMode] = useState<'homerow' | 'topreach' | 'shift'>('homerow');
  const [demoStep, setDemoStep] = useState(0);
  const [postureImgError, setPostureImgError] = useState(false);

  // Shortcut Academy state
  const [activeShortcutIdx, setActiveShortcutIdx] = useState(0);
  const [completedShortcuts, setCompletedShortcuts] = useState<string[]>([]);
  const [shortcutNotice, setShortcutNotice] = useState('');

  // Dictionary search
  const [dictQuery, setDictQuery] = useState('');
  const [dictDifficulty, setDictDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Challenging'>('All');

  const demoSequences = {
    homerow: { title: 'Home Row Finger Placement', chars: 'asdfjkl;' },
    topreach: { title: 'Upward Reach & Snap Back', chars: 'fqjwdekilp' },
    shift: { title: 'Opposite-Hand Shift Capitals', chars: 'AaSsJjKkPp' },
  };

  useEffect(() => {
    if (tab !== 'demonstrations') return;
    setDemoStep(0);
    const seq = demoSequences[demoMode].chars;
    const t = window.setInterval(() => {
      setDemoStep((s) => (s + 1) % seq.length);
    }, 700);
    return () => window.clearInterval(t);
  }, [tab, demoMode]);

  const activeShortcut = WINDOWS_SHORTCUTS[activeShortcutIdx];

  useEffect(() => {
    if (tab !== 'shortcuts') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const needsCtrl = activeShortcut.combo.includes('Control');
      const needsAlt = activeShortcut.combo.includes('Alt');
      const targetKey = activeShortcut.combo[activeShortcut.combo.length - 1].toLowerCase();

      if (
        ((needsCtrl && e.ctrlKey) || !needsCtrl) &&
        ((needsAlt && e.altKey) || !needsAlt) &&
        e.key.toLowerCase() === targetKey
      ) {
        e.preventDefault();
        soundEngine.playSuccess();
        setCompletedShortcuts((prev) =>
          prev.includes(activeShortcut.id) ? prev : [...prev, activeShortcut.id]
        );
        setShortcutNotice(`Awesome! You triggered ${activeShortcut.display}.`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, activeShortcut]);

  const filteredWords = TYPING_DICTIONARY.filter((w) => {
    const matchesDiff = dictDifficulty === 'All' || w.difficulty === dictDifficulty;
    const q = dictQuery.trim().toLowerCase();
    const matchesQ =
      !q || w.word.includes(q) || w.definition.toLowerCase().includes(q);
    return matchesDiff && matchesQ;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Keyboard Academy
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Learn proper hand placement, typing technique, ergonomic posture, shortcuts, and English vocabulary.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start">
          {(
            [
              { id: 'hands', label: 'Hand Placement', icon: Hand },
              { id: 'demonstrations', label: 'Technique Demos', icon: Sparkles },
              { id: 'posture', label: 'Posture Training', icon: Monitor },
              { id: 'shortcuts', label: 'Shortcut Academy', icon: Command },
              { id: 'dictionary', label: 'Typing Dictionary', icon: BookA },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 0. Interactive Hand Placement Bootcamp */}
      {tab === 'hands' && (
        <HandPlacementTrainer
          layout={settings.keyboardLayout}
          onStartHomeRowLesson={onStartHomeRowLesson}
        />
      )}

      {/* A. Typing Tutor Demonstrations */}
      {tab === 'demonstrations' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Animated Typing Tutor Demonstrations
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Watch how fingers move cleanly from home row to target keys and back.
                </p>
              </div>
              <div className="flex gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                {(
                  [
                    { id: 'homerow', label: 'Home Row' },
                    { id: 'topreach', label: 'Row Reaches' },
                    { id: 'shift', label: 'Shift Capitals' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDemoMode(m.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
                      demoMode === m.id
                        ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-center py-3">
              {demoSequences[demoMode].chars.split('').map((ch, idx) => (
                <span
                  key={idx}
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border font-mono-typing text-lg font-bold ${
                    idx === demoStep
                      ? 'bg-blue-600 text-white border-blue-700 scale-110'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>

          <InteractiveKeyboard
            targetChar={demoSequences[demoMode].chars[demoStep]}
            layout={settings.keyboardLayout}
            showFingerGuides
          />
        </div>
      )}

      {/* B. Ergonomic Posture Training */}
      {tab === 'posture' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-center">
            {!postureImgError ? (
              <img
                src="/src/assets/images/posture_guide_diagram_1797243620464.jpg"
                alt="Proper computer sitting posture guide showing straight back, 90 degree elbows, neutral wrists, and flat feet"
                referrerPolicy="no-referrer"
                onError={() => setPostureImgError(true)}
                className="w-full max-h-96 object-contain rounded-xl"
              />
            ) : (
              <div className="p-8 text-center text-slate-500">
                Ergonomic Posture Diagram
              </div>
            )}
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              6-Point Healthy Typing Posture Checklist
            </h2>
            <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
              {[
                { title: '1. Straight, Supported Back', detail: 'Sit back comfortably against your chair instead of slouching forward toward the laptop.' },
                { title: '2. Feet Flat on the Floor', detail: 'Keep both feet flat (or on a small footrest) with knees bent comfortably around 90 degrees.' },
                { title: '3. Elbows at 90 Degrees', detail: 'Relax your shoulders and keep your elbows close to your sides at roughly a right angle.' },
                { title: '4. Neutral Floating Wrists', detail: 'Hover your wrists gently above the keyboard—never bend them sharply upward or rest hard on sharp edges.' },
                { title: '5. Curved Finger Tips', detail: 'Curve your fingers lightly like holding a small bubble, touching keys with your fingertips.' },
                { title: '6. Screen at Eye Level', detail: 'Keep the top of your screen near eye height and take a 20-second eye break every 20 minutes.' },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
                  <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* C. Windows Shortcut Academy */}
      {tab === 'shortcuts' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white px-2 pt-1">
                Windows Productivity Shortcuts ({completedShortcuts.length}/{WINDOWS_SHORTCUTS.length} practiced)
              </h2>
              {WINDOWS_SHORTCUTS.map((sc, idx) => {
                const done = completedShortcuts.includes(sc.id);
                const active = idx === activeShortcutIdx;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setActiveShortcutIdx(idx);
                      setShortcutNotice('');
                    }}
                    className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                        : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="font-mono-typing text-sm font-bold">{sc.display}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{sc.name}</p>
                    </div>
                    {done && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                  Interactive Shortcut Trainer
                </p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {activeShortcut.display} — {activeShortcut.name}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeShortcut.description}
                </p>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono-typing text-sm font-semibold text-blue-600 dark:text-blue-400">
                    Try it now: {activeShortcut.practicePrompt}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSuccess();
                      setCompletedShortcuts((prev) =>
                        prev.includes(activeShortcut.id) ? prev : [...prev, activeShortcut.id]
                      );
                      setShortcutNotice(`Verified ${activeShortcut.display} demonstration!`);
                    }}
                    className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    Mark Practised
                  </button>
                </div>
                {shortcutNotice && (
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {shortcutNotice}
                  </p>
                )}
              </div>

              <InteractiveKeyboard
                highlightShortcut={activeShortcut.combo}
                layout={settings.keyboardLayout}
                showFingerGuides
              />
            </div>
          </div>
        </div>
      )}

      {/* D. Typing Dictionary */}
      {tab === 'dictionary' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dictQuery}
                onChange={(e) => setDictQuery(e.target.value)}
                placeholder="Search offline English typing words..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start">
              {(['All', 'Easy', 'Medium', 'Challenging'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDictDifficulty(d)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
                    dictDifficulty === d
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredWords.map((entry) => (
              <div
                key={entry.word}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{entry.partOfSpeech}</span>
                    <span>{entry.difficulty}</span>
                  </div>
                  <h3 className="mt-1 text-xl font-bold font-mono-typing text-slate-900 dark:text-white">
                    {entry.word}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{entry.definition}</p>
                  <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">
                    “{entry.example}”
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onPracticeWord(entry.example)}
                  className="mt-4 w-full rounded-xl border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                >
                  Practise Sentence
                </button>
              </div>
            ))}
          </div>

          {filteredWords.length === 0 && (
            <MixelMascot
              mood="encourage"
              message="No dictionary words matched your search. Try clearing the search box to browse all words!"
              compact
            />
          )}
        </div>
      )}
    </div>
  );
};
