import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Hand,
  Keyboard,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { KeyboardLayoutId } from '../types/mixel';
import { soundEngine } from '../utils/soundEngine';
import { voiceCoach } from '../utils/voiceCoach';
import { InteractiveKeyboard } from './InteractiveKeyboard';
import { MixelMascot } from './MixelMascot';

interface HandPlacementTrainerProps {
  layout: KeyboardLayoutId;
  onStartHomeRowLesson?: () => void;
}

interface StageConfig {
  id: number;
  title: string;
  shortTitle: string;
  goal: string;
  coachTip: string;
  sequence: string[];
  highlightKeys: string[];
  checklist: Array<{ label: string; finger: string; keyLabel: string }>;
}

const STAGES: StageConfig[] = [
  {
    id: 1,
    title: 'Stage 1: Feel the Tactile Bumps on F & J',
    shortTitle: '1. Find F & J Bumps',
    goal: 'Place your left index finger on F and your right index finger on J using the tiny raised bumps.',
    coachTip:
      'Every standard keyboard has two small raised ridges on the F and J keys so your hands can find their home position without looking down!',
    sequence: ['f', 'j', 'f', 'j'],
    highlightKeys: ['f', 'j'],
    checklist: [
      { label: 'Left Index Finger', finger: 'Orange zone', keyLabel: 'F' },
      { label: 'Right Index Finger', finger: 'Teal zone', keyLabel: 'J' },
    ],
  },
  {
    id: 2,
    title: 'Stage 2: Seat Your Left Hand on A · S · D · F',
    shortTitle: '2. Left Hand (ASDF)',
    goal: 'Curve your left-hand fingers gently so each fingertip rests on its home key.',
    coachTip:
      'Keep your left index finger anchored on F while your Middle (D), Ring (S), and Pinky (A) line up naturally beside it.',
    sequence: ['a', 's', 'd', 'f'],
    highlightKeys: ['a', 's', 'd', 'f'],
    checklist: [
      { label: 'Left Pinky', finger: 'Purple zone', keyLabel: 'A' },
      { label: 'Left Ring', finger: 'Blue zone', keyLabel: 'S' },
      { label: 'Left Middle', finger: 'Green zone', keyLabel: 'D' },
      { label: 'Left Index', finger: 'Orange zone', keyLabel: 'F' },
    ],
  },
  {
    id: 3,
    title: 'Stage 3: Seat Your Right Hand on J · K · L · ;',
    shortTitle: '3. Right Hand (JKL;)',
    goal: 'Align your right-hand fingertips next to the J bump across J, K, L, and semicolon (;).',
    coachTip:
      'Let your shoulders drop and relax! Keep your fingers lightly curved like holding a soft tennis ball.',
    sequence: ['j', 'k', 'l', ';'],
    highlightKeys: ['j', 'k', 'l', ';'],
    checklist: [
      { label: 'Right Index', finger: 'Teal zone', keyLabel: 'J' },
      { label: 'Right Middle', finger: 'Indigo zone', keyLabel: 'K' },
      { label: 'Right Ring', finger: 'Rose zone', keyLabel: 'L' },
      { label: 'Right Pinky', finger: 'Amber zone', keyLabel: ';' },
    ],
  },
  {
    id: 4,
    title: 'Stage 4: Thumbs on Spacebar & Floating Wrists',
    shortTitle: '4. Thumbs & Posture',
    goal: 'Rest both thumbs lightly above the Spacebar and tap Space 3 times without dropping your wrists.',
    coachTip:
      'Hover your wrists gently in the air instead of pressing them hard on the desk—your fingers will move faster and stay comfortable.',
    sequence: [' ', ' ', ' '],
    highlightKeys: [' '],
    checklist: [
      { label: 'Left or Right Thumb', finger: 'Spacebar center', keyLabel: 'Space' },
      { label: 'Curved Fingertips', finger: 'Light touch', keyLabel: 'All 8 Anchor Keys' },
      { label: 'Floating Wrists', finger: 'Neutral straight line', keyLabel: 'No desk bend' },
    ],
  },
  {
    id: 5,
    title: 'Stage 5: Reach Up & Snap Back to Home Row',
    shortTitle: '5. Reach & Return',
    goal: 'Practise reaching one finger up to R, U, E, or I and immediately snapping back to F, J, D, or K.',
    coachTip:
      'Only ONE finger leaves the home row at a time! All other fingers stay lightly resting on A S D F and J K L ; so you never lose your place.',
    sequence: ['f', 'r', 'f', 'j', 'u', 'j', 'd', 'e', 'd', 'k', 'i', 'k'],
    highlightKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
    checklist: [
      { label: 'Left Index Reach', finger: 'F → R → F', keyLabel: 'R' },
      { label: 'Right Index Reach', finger: 'J → U → J', keyLabel: 'U' },
      { label: 'Middle Finger Reaches', finger: 'D → E → D & K → I → K', keyLabel: 'E / I' },
    ],
  },
];

export const HandPlacementTrainer: React.FC<HandPlacementTrainerProps> = ({
  layout,
  onStartHomeRowLesson,
}) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [completedStages, setCompletedStages] = useState<number[]>([]);
  const [pressedChar, setPressedChar] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);

  const stage = STAGES[stageIdx];
  const stageDone = stepIdx >= stage.sequence.length;
  const targetChar = stageDone ? undefined : stage.sequence[stepIdx];

  const handleKeyMatch = (incomingKey: string) => {
    if (stageDone) return;
    const expected = stage.sequence[stepIdx];
    const normalized = incomingKey === 'Spacebar' ? ' ' : incomingKey.toLowerCase();

    setPressedChar(normalized);
    window.setTimeout(() => setPressedChar(null), 180);

    if (normalized === expected.toLowerCase()) {
      soundEngine.playPop();
      const nextStep = stepIdx + 1;
      setStepIdx(nextStep);
      if (nextStep >= stage.sequence.length) {
        soundEngine.playSuccess();
        voiceCoach.speak(`Awesome! You completed ${stage.shortTitle}.`);
        setCompletedStages((prev) =>
          prev.includes(stage.id) ? prev : [...prev, stage.id]
        );
        setFeedback({
          type: 'ok',
          text: `Awesome! You completed ${stage.shortTitle}.`,
        });
      } else {
        voiceCoach.speakKeyPrompt(stage.sequence[nextStep], true, 250);
        setFeedback({
          type: 'ok',
          text: `Nice! Now press ${
            stage.sequence[nextStep] === ' ' ? 'SPACEBAR' : stage.sequence[nextStep].toUpperCase()
          }.`,
        });
      }
    } else if (normalized.length === 1) {
      soundEngine.playError();
      voiceCoach.speakKeyPrompt(expected, true, 700);
      setFeedback({
        type: 'hint',
        text: `You pressed ${normalized === ' ' ? 'SPACE' : normalized.toUpperCase()} — look at the highlighted finger and press ${
          expected === ' ' ? 'SPACEBAR' : expected.toUpperCase()
        }.`,
      });
    }
  };

  useEffect(() => {
    voiceCoach.speak(`${stage.title}. ${stage.goal}`);
    return () => {
      voiceCoach.stop();
    };
  }, [stage.id, stage.title, stage.goal]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Avoid intercepting when user is typing in another input/textarea
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === ' ') {
        e.preventDefault();
      }
      if (e.key.length === 1) {
        handleKeyMatch(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const selectStage = (idx: number) => {
    setStageIdx(idx);
    setStepIdx(0);
    setFeedback(null);
  };

  const allCompleted = useMemo(
    () => completedStages.length === STAGES.length,
    [completedStages]
  );

  return (
    <div className="space-y-5">
      {/* Stage Selector Strip */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Interactive Beginner Bootcamp · {completedStages.length}/{STAGES.length} Stages Complete
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              How to Place Your Hands on the Keyboard
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => voiceCoach.speak(`${stage.title}. ${stage.goal} ${stage.coachTip}`, { force: true })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Speak Guide
            </button>
            <button
              type="button"
              onClick={() => selectStage(stageIdx)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Stage
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {STAGES.map((st, idx) => {
            const done = completedStages.includes(st.id);
            const active = idx === stageIdx;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => selectStage(idx)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:border-blue-300'
                }`}
              >
                <span className="truncate">{st.shortTitle}</span>
                {done && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Stage Instruction & Live Key Sequence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{stage.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {stage.goal}
            </p>
          </div>

          {/* Live Sequence Tiles */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Press each glowing key on your keyboard (or tap keys below):</span>
              <span className="font-mono-typing font-semibold tabular-nums">
                {Math.min(stepIdx, stage.sequence.length)} / {stage.sequence.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {stage.sequence.map((ch, idx) => {
                const isDone = idx < stepIdx;
                const isCurrent = idx === stepIdx;
                return (
                  <div
                    key={idx}
                    className={`flex h-12 min-w-12 px-3 items-center justify-center rounded-xl border-2 font-mono-typing text-lg font-bold transition-all ${
                      isDone
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : isCurrent
                          ? 'border-blue-600 bg-blue-600 text-white scale-110 shadow-md'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {ch === ' ' ? 'SPACE' : ch.toUpperCase()}
                  </div>
                );
              })}
            </div>

            {feedback && (
              <p
                className={`text-center text-sm font-semibold ${
                  feedback.type === 'ok'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {feedback.text}
              </p>
            )}

            {stageDone && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {stageIdx < STAGES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => selectStage(stageIdx + 1)}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                  >
                    Next Stage: {STAGES[stageIdx + 1].shortTitle}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  onStartHomeRowLesson && (
                    <button
                      type="button"
                      onClick={onStartHomeRowLesson}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                    >
                      <Sparkles className="h-4 w-4" />
                      Start Level 1 Home Row Typing
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* Finger-to-Key Anchor Card */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Hand className="h-4 w-4 text-orange-500" />
              Finger Anchor Map
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Home Row Guide</span>
          </div>

          <div className="space-y-2.5">
            {stage.checklist.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{item.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.finger}</p>
                </div>
                <span className="inline-flex min-w-10 h-9 px-2.5 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-typing text-sm font-bold text-blue-600 dark:text-blue-400">
                  {item.keyLabel}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 p-3.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            <strong className="text-blue-700 dark:text-blue-300">Mixel’s Tip:</strong> {stage.coachTip}
          </div>
        </div>
      </div>

      {/* Live Visual Keyboard + Dual Animated Hands */}
      <InteractiveKeyboard
        targetChar={targetChar}
        pressedChar={pressedChar}
        highlightKeys={stage.highlightKeys}
        layout={layout}
        showFingerGuides
        onVirtualKeyClick={(k) => handleKeyMatch(k)}
      />

      {allCompleted && (
        <MixelMascot
          mood="celebrate"
          tipLabel="Hand Placement Mastered!"
          message="You placed every finger onto Home Row (ASDF & JKL;), anchored on F & J, and practised reaching and snapping back cleanly!"
          compact
        />
      )}

      {!allCompleted && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-blue-600" />
            Keep your eyes on the screen—let the raised bumps on F and J guide your hands!
          </span>
          {onStartHomeRowLesson && (
            <button
              type="button"
              onClick={onStartHomeRowLesson}
              className="font-bold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Skip to Level 1 Lesson →
            </button>
          )}
        </div>
      )}
    </div>
  );
};
