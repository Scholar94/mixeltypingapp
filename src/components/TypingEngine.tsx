import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, CheckCircle2, AlertTriangle, Clock, Volume2 } from 'lucide-react';
import { AppSettings, LearningMode, PracticeSession } from '../types/mixel';
import { calculateTypingMetrics, formatDuration } from '../utils/typingMetrics';
import { soundEngine } from '../utils/soundEngine';
import { voiceCoach } from '../utils/voiceCoach';
import { InteractiveKeyboard } from './InteractiveKeyboard';
import { MascotMood, MixelMascot } from './MixelMascot';

interface TypingEngineProps {
  profileId: string;
  studentName: string;
  title: string;
  targetText: string;
  mode: LearningMode;
  lessonId?: string;
  targetWpm?: number;
  targetAccuracy?: number;
  defaultDurationSec?: number; // 0 = untimed stopwatch
  allowDurationChange?: boolean;
  settings: AppSettings;
  onComplete: (
    session: PracticeSession,
    keyDeltas: Record<string, { attempts: number; errors: number; totalTimeMs: number }>,
    wordDeltas: Record<string, { errors: number; attempts: number }>
  ) => void;
  onBack?: () => void;
}

const DURATION_PRESETS = [
  { label: 'Untimed', sec: 0 },
  { label: '1 min', sec: 60 },
  { label: '2 min', sec: 120 },
  { label: '3 min', sec: 180 },
  { label: '5 min', sec: 300 },
  { label: '10 min', sec: 600 },
  { label: '15 min', sec: 900 },
];

export const TypingEngine: React.FC<TypingEngineProps> = ({
  profileId,
  studentName,
  title,
  targetText,
  mode,
  lessonId,
  targetWpm = 15,
  targetAccuracy = 90,
  defaultDurationSec = 0,
  allowDurationChange = true,
  settings,
  onComplete,
  onBack,
}) => {
  const [typed, setTyped] = useState('');
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [durationSecLimit, setDurationSecLimit] = useState(defaultDurationSec);
  const [customMinInput, setCustomMinInput] = useState('4');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [lastPressedChar, setLastPressedChar] = useState<string | null>(null);
  const [lastErrorFlash, setLastErrorFlash] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastTickRef = useRef<number | null>(null);
  const lastKeyTimeRef = useRef<number>(Date.now());
  const keyDeltasRef = useRef<Record<string, { attempts: number; errors: number; totalTimeMs: number }>>({});
  const wordDeltasRef = useRef<Record<string, { errors: number; attempts: number }>>({});
  const completedOnceRef = useRef(false);

  useEffect(() => {
    setDurationSecLimit(defaultDurationSec);
  }, [defaultDurationSec, targetText]);

  // Timer loop
  useEffect(() => {
    if (!isRunning || isPaused || isFinished) {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = lastTickRef.current ? now - lastTickRef.current : 200;
      lastTickRef.current = now;
      setElapsedMs((prev) => prev + delta);
    }, 200);
    return () => window.clearInterval(timer);
  }, [isRunning, isPaused, isFinished]);

  const metrics = useMemo(
    () =>
      calculateTypingMetrics({
        targetText,
        typedText: typed,
        totalKeystrokes,
        correctKeystrokes,
        elapsedMs,
      }),
    [targetText, typed, totalKeystrokes, correctKeystrokes, elapsedMs]
  );

  // Trigger completion when text ends or countdown hits 0
  const finishSession = (finalTyped: string, finalElapsedMs: number, finalTotalKeys: number, finalCorrectKeys: number) => {
    if (completedOnceRef.current) return;
    completedOnceRef.current = true;
    setIsFinished(true);
    setIsRunning(false);

    const finalSnap = calculateTypingMetrics({
      targetText,
      typedText: finalTyped,
      totalKeystrokes: finalTotalKeys,
      correctKeystrokes: finalCorrectKeys,
      elapsedMs: Math.max(1000, finalElapsedMs),
    });

    const accuracyPassed = finalSnap.accuracy >= targetAccuracy;
    const speedPassed = mode === 'accuracy' ? true : finalSnap.wpm >= Math.min(targetWpm, 8);
    const completionRatio = finalTyped.length / Math.max(1, targetText.length);
    const passed = accuracyPassed && speedPassed && (durationSecLimit > 0 ? finalSnap.totalWords >= 5 : completionRatio >= 0.95);

    if (passed) {
      soundEngine.playSuccess();
      voiceCoach.speak(`Great job ${studentName}! You finished at ${finalSnap.wpm} words per minute with ${finalSnap.accuracy} percent accuracy.`);
    } else {
      voiceCoach.speak(`Session complete. Keep focusing on accuracy to beat ${targetAccuracy} percent next round.`);
    }

    const session: PracticeSession = {
      id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      profileId,
      timestamp: new Date().toISOString(),
      mode,
      lessonId,
      title,
      wpm: finalSnap.wpm,
      grossWpm: finalSnap.grossWpm,
      cpm: finalSnap.cpm,
      accuracy: finalSnap.accuracy,
      errorRate: finalSnap.errorRate,
      correctChars: finalSnap.correctChars,
      incorrectChars: finalSnap.incorrectChars,
      totalWords: finalSnap.totalWords,
      durationSec: finalSnap.elapsedSeconds,
      passed,
    };

    onComplete(session, keyDeltasRef.current, wordDeltasRef.current);
  };

  useEffect(() => {
    if (durationSecLimit > 0 && isRunning && !isFinished && elapsedMs >= durationSecLimit * 1000) {
      finishSession(typed, durationSecLimit * 1000, totalKeystrokes, correctKeystrokes);
    }
  }, [elapsedMs, durationSecLimit, isRunning, isFinished]);

  const handleRestart = () => {
    setTyped('');
    setTotalKeystrokes(0);
    setCorrectKeystrokes(0);
    setElapsedMs(0);
    setIsRunning(false);
    setIsPaused(false);
    setIsFinished(false);
    setLastErrorFlash(false);
    completedOnceRef.current = false;
    keyDeltasRef.current = {};
    wordDeltasRef.current = {};
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  // Current word & next word indicator
  const { currentWord, nextWord } = useMemo(() => {
    const pos = typed.length;
    const words: Array<{ word: string; start: number; end: number }> = [];
    const regex = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(targetText)) !== null) {
      words.push({ word: m[0], start: m.index, end: m.index + m[0].length });
    }
    const idx = words.findIndex((w) => pos <= w.end);
    const activeIdx = idx === -1 ? Math.max(0, words.length - 1) : idx;
    return {
      currentWord: words[activeIdx]?.word || '',
      nextWord: words[activeIdx + 1]?.word || '',
    };
  }, [targetText, typed.length]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isPaused || isFinished) return;
    const nextVal = e.target.value;

    if (!isRunning && nextVal.length > 0) {
      setIsRunning(true);
      lastKeyTimeRef.current = Date.now();
    }

    // Detect addition vs backspace
    if (nextVal.length > typed.length) {
      const addedChar = nextVal[nextVal.length - 1];
      const expectedIndex = nextVal.length - 1;
      const expectedChar = targetText[expectedIndex] ?? '';
      const now = Date.now();
      const keyLatency = Math.min(3000, Math.max(30, now - lastKeyTimeRef.current));
      lastKeyTimeRef.current = now;

      setLastPressedChar(addedChar);
      setTimeout(() => setLastPressedChar(null), 160);

      const nextTotal = totalKeystrokes + 1;
      setTotalKeystrokes(nextTotal);

      const isCorrect = addedChar === expectedChar;
      const nextCorrect = isCorrect ? correctKeystrokes + 1 : correctKeystrokes;
      if (isCorrect) {
        setCorrectKeystrokes(nextCorrect);
        setLastErrorFlash(false);
        soundEngine.playKeyClick();
      } else {
        setLastErrorFlash(true);
        soundEngine.playError();
        if (expectedChar) {
          voiceCoach.speakKeyPrompt(expectedChar, true, 1600);
        }
      }

      // Record adaptive stats for expected character
      if (expectedChar) {
        const keyNorm = expectedChar.toLowerCase();
        const prevKey = keyDeltasRef.current[keyNorm] || { attempts: 0, errors: 0, totalTimeMs: 0 };
        keyDeltasRef.current[keyNorm] = {
          attempts: prevKey.attempts + 1,
          errors: prevKey.errors + (isCorrect ? 0 : 1),
          totalTimeMs: prevKey.totalTimeMs + keyLatency,
        };
      }

      if (currentWord) {
        const wNorm = currentWord.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (wNorm.length >= 2) {
          const prevWord = wordDeltasRef.current[wNorm] || { errors: 0, attempts: 0 };
          wordDeltasRef.current[wNorm] = {
            attempts: prevWord.attempts + (addedChar === ' ' ? 1 : 0),
            errors: prevWord.errors + (isCorrect ? 0 : 1),
          };
        }
      }

      // Enforce Accuracy Mode feedback gently & finish on full text
      setTyped(nextVal);
      if (nextVal.length >= targetText.length) {
        finishSession(nextVal, Math.max(1000, elapsedMs), nextTotal, nextCorrect);
      }
    } else {
      // Backspace allowed
      setTyped(nextVal);
    }
  };

  const nextRequiredChar = targetText[typed.length] || '';
  const progressPct = Math.min(100, Math.round((typed.length / Math.max(1, targetText.length)) * 100));
  const remainingSec =
    durationSecLimit > 0 ? Math.max(0, durationSecLimit - Math.floor(elapsedMs / 1000)) : 0;

  let mascotMood: MascotMood = 'happy';
  let mascotMsg = `Place your fingers on the home row and type calmly, ${studentName}.`;

  if (isFinished) {
    const passed = metrics.accuracy >= targetAccuracy;
    mascotMood = passed ? 'celebrate' : 'encourage';
    mascotMsg = passed
      ? `Fantastic work! You finished at ${metrics.wpm} WPM with ${metrics.accuracy}% accuracy!`
      : `Good effort! Try slowing down slightly to aim for ${targetAccuracy}% accuracy next round.`;
  } else if (lastErrorFlash) {
    mascotMood = 'encourage';
    mascotMsg = `Oops—check the glowing key on the keyboard (${
      nextRequiredChar === ' ' ? 'Spacebar' : nextRequiredChar
    }). Tap Backspace if needed and keep going!`;
  } else if (isRunning && metrics.accuracy >= 95 && typed.length > 15) {
    mascotMood = 'celebrate';
    mascotMsg = `Steady rhythm! You're holding ${metrics.accuracy}% accuracy at ${metrics.wpm} WPM.`;
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {mode.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())} · Target {targetWpm} WPM · {targetAccuracy}% Accuracy
          </p>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowDurationChange && !isRunning && !isFinished && (
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              {DURATION_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setDurationSecLimit(p.sec)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    durationSecLimit === p.sec
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <div className="flex items-center gap-1 pl-1">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={customMinInput}
                  onChange={(e) => setCustomMinInput(e.target.value)}
                  aria-label="Custom minutes"
                  className="w-11 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-xs text-center font-mono-typing"
                />
                <button
                  type="button"
                  onClick={() => {
                    const m = Math.max(1, Math.min(60, Number(customMinInput) || 1));
                    setDurationSecLimit(m * 60);
                  }}
                  className="px-2 py-1 text-xs font-medium rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 whitespace-nowrap shrink-0"
                >
                  Set min
                </button>
              </div>
            </div>
          )}

          {isRunning && !isFinished && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {isPaused ? 'Resume' : 'Pause'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (nextRequiredChar) {
                voiceCoach.speakKeyPrompt(nextRequiredChar, true, 0);
              }
            }}
            title="Hear which key and finger comes next"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Speak Key
          </button>

          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap shrink-0"
            >
              Back
            </button>
          )}
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Net WPM</p>
          <p className="text-xl font-bold font-mono-typing text-blue-600 dark:text-blue-400 tabular-nums">
            {metrics.wpm}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">CPM</p>
          <p className="text-xl font-bold font-mono-typing text-slate-900 dark:text-white tabular-nums">
            {metrics.cpm}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
          <p
            className={`text-xl font-bold font-mono-typing tabular-nums ${
              metrics.accuracy >= targetAccuracy
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-orange-600 dark:text-orange-400'
            }`}
          >
            {metrics.accuracy}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Error Rate</p>
          <p className="text-xl font-bold font-mono-typing text-slate-700 dark:text-slate-300 tabular-nums">
            {metrics.errorRate}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Correct / Errors</p>
          <p className="text-base font-bold font-mono-typing tabular-nums text-slate-900 dark:text-white">
            <span className="text-emerald-600 dark:text-emerald-400">{metrics.correctChars}</span>
            {' / '}
            <span className="text-rose-600 dark:text-rose-400">{metrics.incorrectChars}</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Words Typed</p>
          <p className="text-xl font-bold font-mono-typing text-purple-600 dark:text-purple-400 tabular-nums">
            {metrics.totalWords}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {durationSecLimit > 0 ? 'Countdown' : 'Stopwatch'}
          </p>
          <p className="text-xl font-bold font-mono-typing text-slate-900 dark:text-white tabular-nums">
            {durationSecLimit > 0
              ? formatDuration(remainingSec)
              : formatDuration(Math.floor(elapsedMs / 1000))}
          </p>
        </div>
      </div>

      {/* Progress Bar + Word Indicators */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-3">
            <span className="text-slate-500 dark:text-slate-400">
              Current word:{' '}
              <strong className="font-mono-typing text-blue-600 dark:text-blue-400">
                {currentWord || '—'}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              Next word:{' '}
              <strong className="font-mono-typing text-slate-800 dark:text-slate-200">
                {nextWord || 'Finish'}
              </strong>
            </span>
          </div>
          <span className="text-xs font-semibold font-mono-typing text-slate-600 dark:text-slate-300 tabular-nums">
            {progressPct}% complete
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 via-purple-600 to-emerald-500 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Prompt Text Display */}
        <div
          onClick={() => inputRef.current?.focus()}
          className="cursor-text rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 font-mono-typing text-lg sm:text-xl leading-relaxed tracking-wide select-none"
        >
          {targetText.split('').map((char, idx) => {
            const isTyped = idx < typed.length;
            const isCurrent = idx === typed.length;
            const isCorrect = isTyped && typed[idx] === char;

            let cls = 'text-slate-400 dark:text-slate-500';
            if (isTyped) {
              cls = isCorrect
                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 rounded-xs'
                : 'text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/70 underline decoration-2 decoration-rose-500 rounded-xs';
            } else if (isCurrent) {
              cls =
                'bg-blue-600 text-white rounded-xs px-0.5 ring-2 ring-blue-300 dark:ring-blue-700';
            }

            return (
              <span key={idx} className={cls}>
                {char === ' ' && isTyped && !isCorrect ? '␣' : char}
              </span>
            );
          })}
        </div>

        {/* Live Input Box */}
        <div className="relative">
          <textarea
            ref={inputRef}
            value={typed}
            onChange={handleInputChange}
            disabled={isPaused || isFinished}
            rows={2}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder={
              isPaused
                ? 'Paused — press Resume to continue typing...'
                : 'Click here and start typing the text above...'
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 font-mono-typing text-base text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
          />
          {isPaused && (
            <div className="mt-2 flex items-center gap-2 text-xs font-medium text-orange-600 dark:text-orange-400">
              <Pause className="h-3.5 w-3.5" />
              Timer paused. Click Resume whenever you are ready.
            </div>
          )}
        </div>

        {/* Completion Banner */}
        {isFinished && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {metrics.accuracy >= targetAccuracy ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-6 w-6 text-orange-500 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  {metrics.accuracy >= targetAccuracy
                    ? 'Session Complete — Great Job!'
                    : 'Session Complete — Keep Practising'}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                  Net WPM: <strong>{metrics.wpm}</strong> · Gross WPM: <strong>{metrics.grossWpm}</strong> · CPM: <strong>{metrics.cpm}</strong> · Accuracy: <strong>{metrics.accuracy}%</strong> · Time: <strong>{formatDuration(metrics.elapsedSeconds)}</strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* Mixel Mascot */}
      <MixelMascot mood={mascotMood} message={mascotMsg} studentName={studentName} compact />

      {/* Interactive Keyboard */}
      <InteractiveKeyboard
        targetChar={isFinished ? undefined : nextRequiredChar}
        pressedChar={lastPressedChar}
        layout={settings.keyboardLayout}
        showFingerGuides={settings.showFingerGuides}
      />
    </div>
  );
};
