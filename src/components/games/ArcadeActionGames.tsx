import React, { useEffect, useRef, useState } from 'react';
import { Heart, Pause, Play, RotateCcw, Star, Trophy, Volume2 } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';
import { getFingerGuideForChar, voiceCoach } from '../../utils/voiceCoach';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'OVER';

export interface GameResult {
  gameId: string;
  score: number;
  wpm: number;
  accuracy: number;
  starsEarned: number;
}

export interface CommonGameProps {
  gameId: string;
  bestScore: number;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const EASY_LETTERS = 'asdfjklqweruiopzxcvbnm'.split('');
const MEDIUM_WORDS = ['cat', 'sun', 'map', 'star', 'jump', 'book', 'play', 'tree', 'lamp', 'cake', 'frog', 'bird', 'wind', 'blue'];
const HARD_WORDS = ['planet', 'rocket', 'silver', 'garden', 'castle', 'bright', 'puzzle', 'orange', 'forest', 'ribbon', 'friend', 'pencil'];

const LANE_COLORS = [
  'bg-blue-500 border-blue-600 text-white',
  'bg-purple-500 border-purple-600 text-white',
  'bg-orange-500 border-orange-600 text-white',
  'bg-emerald-500 border-emerald-600 text-white',
];

function pickWord(diff: Difficulty): string {
  if (diff === 'Easy') return EASY_LETTERS[Math.floor(Math.random() * EASY_LETTERS.length)];
  if (diff === 'Medium') return MEDIUM_WORDS[Math.floor(Math.random() * MEDIUM_WORDS.length)];
  return HARD_WORDS[Math.floor(Math.random() * HARD_WORDS.length)];
}

export const GameFrame: React.FC<{
  title: string;
  subtitle: string;
  instructions: string[];
  phase: GamePhase;
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  score: number;
  lives?: number;
  maxLives?: number;
  timeLeft?: number;
  bestScore: number;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onExit: () => void;
  result?: GameResult | null;
  children: React.ReactNode;
}> = ({
  title,
  subtitle,
  instructions,
  phase,
  difficulty,
  setDifficulty,
  score,
  lives,
  maxLives = 5,
  timeLeft,
  bestScore,
  onStart,
  onTogglePause,
  onRestart,
  onExit,
  result,
  children,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mixel Arcade · Best Score: <span className="font-mono-typing font-semibold">{bestScore}</span>
          </p>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {phase !== 'TITLE' && (
            <>
              <div className="text-sm font-semibold font-mono-typing tabular-nums text-blue-600 dark:text-blue-400">
                Score: {score}
              </div>
              {typeof timeLeft === 'number' && (
                <div className="text-sm font-semibold font-mono-typing tabular-nums text-slate-700 dark:text-slate-200">
                  Time: {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                </div>
              )}
              {typeof lives === 'number' && (
                <div className="flex items-center gap-1" aria-label={`Lives: ${lives} of ${maxLives}`}>
                  {Array.from({ length: maxLives }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 ${
                        i < lives
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {(phase === 'PLAYING' || phase === 'PAUSED') && (
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
            >
              {phase === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {phase === 'PAUSED' ? 'Resume' : 'Pause'}
            </button>
          )}

          {phase !== 'TITLE' && (
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>
          )}

          <button
            type="button"
            onClick={onExit}
            className="rounded-xl bg-slate-900 dark:bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-900 whitespace-nowrap shrink-0"
          >
            All Games
          </button>
        </div>
      </div>

      {phase === 'TITLE' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
          <div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h3>
            <p className="mt-1 text-slate-600 dark:text-slate-300">{subtitle}</p>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">How to Play</h4>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
              {instructions.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-white block">
              Select Difficulty
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
              {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    difficulty === d
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-base font-bold text-white hover:bg-blue-700"
          >
            <Play className="h-4 w-4" />
            Start Game
          </button>
        </div>
      )}

      {(phase === 'PLAYING' || phase === 'PAUSED') && (
        <div className="relative">{children}</div>
      )}

      {phase === 'OVER' && result && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 max-w-xl mx-auto text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
            <Trophy className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Game Complete!</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Great typing reflexes on {difficulty} mode.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Final Score</p>
              <p className="text-xl font-bold font-mono-typing text-blue-600 dark:text-blue-400 tabular-nums">
                {result.score}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Speed</p>
              <p className="text-xl font-bold font-mono-typing text-slate-900 dark:text-white tabular-nums">
                {result.wpm} WPM
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Stars Earned</p>
              <p className="text-xl font-bold font-mono-typing text-amber-500 tabular-nums flex items-center justify-center gap-1">
                <Star className="h-4 w-4 fill-amber-500" />
                +{result.starsEarned}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Back to Games
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// GAME 1: MIXEL BALLOON POP
interface FloatingItem {
  id: number;
  text: string;
  x: number;
  y: number;
  speed: number;
  colorIdx: number;
}

export const MixelBalloonPop: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [items, setItems] = useState<FloatingItem[]>([]);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [hits, setHits] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishGame = (finalScore: number, finalHits: number, finalMistakes: number, elapsedSec: number) => {
    voiceCoach.stop();
    const acc = Math.max(0, Math.min(100, Math.round((finalHits / Math.max(1, finalHits + finalMistakes)) * 100)));
    const wpm = Math.max(5, Math.round((finalHits * (difficulty === 'Easy' ? 1 : 4)) / 5 / Math.max(0.25, elapsedSec / 60)));
    const starsEarned = Math.max(5, Math.min(35, Math.round(finalScore / 25)));
    const res: GameResult = { gameId, score: finalScore, wpm, accuracy: acc, starsEarned };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const itemsRef = useRef<FloatingItem[]>([]);

  const startGame = () => {
    const initial: FloatingItem[] = [
      { id: nextId.current++, text: pickWord(difficulty), x: 20, y: 82, speed: difficulty === 'Easy' ? 0.55 : difficulty === 'Medium' ? 0.72 : 0.9, colorIdx: 0 },
      { id: nextId.current++, text: pickWord(difficulty), x: 65, y: 92, speed: difficulty === 'Easy' ? 0.5 : difficulty === 'Medium' ? 0.68 : 0.85, colorIdx: 1 },
    ];
    itemsRef.current = initial;
    setItems(initial);
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setHits(0);
    setMistakes(0);
    setResult(null);
    setPhase('PLAYING');
    if (difficulty === 'Easy' && initial[0]) {
      voiceCoach.speakKeyPrompt(initial[0].text, true, 0);
    }
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    return () => {
      voiceCoach.stop();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const tick = window.setInterval(() => {
      let lost = 0;
      const moved = itemsRef.current
        .map((b) => ({ ...b, y: b.y - b.speed }))
        .filter((b) => {
          if (b.y < -8) {
            lost++;
            return false;
          }
          return true;
        });
      const maxCount = difficulty === 'Easy' ? 4 : 5;
      if (moved.length < maxCount && Math.random() < 0.14) {
        moved.push({
          id: nextId.current++,
          text: pickWord(difficulty),
          x: 10 + Math.random() * 76,
          y: 94,
          speed: (difficulty === 'Easy' ? 0.48 : difficulty === 'Medium' ? 0.65 : 0.85) + Math.random() * 0.25,
          colorIdx: Math.floor(Math.random() * 4),
        });
      }
      itemsRef.current = moved;
      setItems(moved);
      if (lost > 0) {
        soundEngine.playError();
        setMistakes((m) => m + lost);
        setLives((l) => Math.max(0, l - lost));
      }
    }, 55);
    return () => window.clearInterval(tick);
  }, [phase, difficulty]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && (lives === 0 || timeLeft === 0)) {
      finishGame(score, hits, mistakes, 120 - timeLeft);
    }
  }, [phase, lives, timeLeft]);

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    const clean = val.trim().toLowerCase();
    const match = itemsRef.current.find((b) => b.text === clean);
    if (match) {
      soundEngine.playPop();
      const kept = itemsRef.current.filter((b) => b.id !== match.id);
      itemsRef.current = kept;
      setItems(kept);
      setScore((s) => s + match.text.length * 20);
      setHits((h) => h + 1);
      setTyped('');
      if (difficulty === 'Easy' && kept[0]) {
        voiceCoach.speakKeyPrompt(kept[0].text, false, 650);
      }
    } else if (difficulty === 'Easy' && clean.length >= 1) {
      soundEngine.playError();
      setMistakes((m) => m + 1);
      setTyped('');
      if (itemsRef.current[0]) {
        voiceCoach.speakKeyPrompt(itemsRef.current[0].text, true, 1400);
      }
    } else {
      setTyped(val.toLowerCase());
    }
  };

  useEffect(() => {
    if (phase !== 'PLAYING' || difficulty !== 'Easy') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        e.preventDefault();
        handleType(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <GameFrame
      title="Mixel Balloon Pop"
      subtitle="Type the letters or words inside the floating balloons before they drift out of reach!"
      instructions={[
        'Watch the colorful balloons float up across the sky.',
        'Type the exact letter (Easy) or word (Medium/Hard) to pop each balloon.',
        'Pop balloons quickly before 5 escape!',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      lives={lives}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
      onRestart={startGame}
      onExit={onExit}
      result={result}
    >
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative h-96 w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-100 dark:from-slate-900 dark:via-sky-950 dark:to-slate-950 cursor-text"
      >
        {/* Illustrated Sky Sun & Fluffy Clouds */}
        <svg
          viewBox="0 0 800 384"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <circle cx="710" cy="64" r="36" fill="#FDE047" opacity="0.85" />
          <g fill="white" opacity="0.55">
            <ellipse cx="140" cy="78" rx="52" ry="20" />
            <ellipse cx="170" cy="72" rx="34" ry="22" />
            <ellipse cx="430" cy="110" rx="64" ry="22" />
            <ellipse cx="465" cy="100" rx="38" ry="24" />
          </g>
          <path d="M0 384 L0 330 Q180 285 400 335 T800 315 L800 384 Z" fill="#10B981" opacity="0.35" />
        </svg>

        {items.map((b) => {
          const isSingle = b.text.length === 1;
          const fingerGuide = isSingle ? getFingerGuideForChar(b.text) : null;
          const balloonHex = fingerGuide ? fingerGuide.hex : ['#2563EB', '#9333EA', '#EA580C', '#059669'][b.colorIdx];
          const isMatchPrefix = typed.length > 0 && b.text.startsWith(typed);
          return (
            <div
              key={b.id}
              style={{ left: `${b.x}%`, top: `${b.y}%`, transform: 'translate(-50%, -50%)' }}
              className="absolute flex flex-col items-center"
            >
              <div className="relative flex flex-col items-center">
                <div
                  style={{ background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.45), ${balloonHex} 58%)` }}
                  className={`flex min-w-16 h-20 flex-col items-center justify-center rounded-[50%_50%_48%_48%/54%_54%_46%_46%] border-2 px-4 font-mono-typing text-lg font-extrabold text-white shadow-lg ${
                    isMatchPrefix ? 'border-amber-300 scale-110' : 'border-white/50'
                  }`}
                >
                  <span className={isSingle ? 'text-2xl leading-none uppercase' : ''}>{b.text}</span>
                  {fingerGuide && (
                    <span className="mt-0.5 text-[9px] font-sans font-bold uppercase tracking-wider text-white/90">
                      {fingerGuide.shortLabel}
                    </span>
                  )}
                </div>
                <div style={{ borderTopColor: balloonHex }} className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent -mt-0.5" />
                <svg width="16" height="30" viewBox="0 0 16 30" aria-hidden="true">
                  <path d="M8 0 Q13 8 8 15 T8 30" fill="none" stroke="rgba(100,116,139,0.7)" strokeWidth="1.5" />
                </svg>
              </div>
            </div>
          );
        })}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              Game Paused
            </p>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleType(e.target.value)}
          disabled={phase !== 'PLAYING'}
          placeholder={difficulty === 'Easy' ? 'Press any letter key directly on your keyboard...' : 'Type balloon word here...'}
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
        />
        {items[0] && (
          <button
            type="button"
            onClick={() => voiceCoach.speakKeyPrompt(items[0].text, items[0].text.length === 1, 0)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-4 py-3 text-xs font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-4 w-4" />
            Speak Key
          </button>
        )}
      </div>
    </GameFrame>
  );
};

// GAME 3: KEYBOARD NINJA
interface DojoTarget {
  id: number;
  text: string;
  x: number;
  y: number;
  ttl: number; // ticks remaining
  maxTtl: number;
}

export const KeyboardNinja: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [targets, setTargets] = useState<DojoTarget[]>([]);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [hits, setHits] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishGame = (finalScore: number, finalHits: number) => {
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(8, Math.round((finalHits * 4) / 3)),
      accuracy: Math.min(100, 82 + Math.min(18, finalHits)),
      starsEarned: Math.max(5, Math.min(35, Math.round(finalScore / 30))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const spawnTarget = (diff: Difficulty): DojoTarget => {
    const maxTtl = diff === 'Easy' ? 75 : diff === 'Medium' ? 60 : 48;
    return {
      id: nextId.current++,
      text: pickWord(diff),
      x: 15 + Math.random() * 70,
      y: 20 + Math.random() * 62,
      ttl: maxTtl,
      maxTtl,
    };
  };

  const targetsRef = useRef<DojoTarget[]>([]);

  const startGame = () => {
    const initial = [spawnTarget(difficulty), spawnTarget(difficulty)];
    targetsRef.current = initial;
    setTargets(initial);
    setTyped('');
    setScore(0);
    setCombo(0);
    setLives(5);
    setTimeLeft(120);
    setHits(0);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const loop = window.setInterval(() => {
      let expired = 0;
      const kept = targetsRef.current
        .map((t) => ({ ...t, ttl: t.ttl - 1 }))
        .filter((t) => {
          if (t.ttl <= 0) {
            expired++;
            return false;
          }
          return true;
        });
      while (kept.length < (difficulty === 'Easy' ? 3 : 4)) {
        kept.push(spawnTarget(difficulty));
      }
      targetsRef.current = kept;
      setTargets(kept);
      if (expired > 0) {
        setCombo(0);
        soundEngine.playError();
        setLives((l) => Math.max(0, l - expired));
      }
    }, 90);
    return () => window.clearInterval(loop);
  }, [phase, difficulty]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && (lives === 0 || timeLeft === 0)) {
      finishGame(score, hits);
    }
  }, [phase, lives, timeLeft]);

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    const clean = val.trim().toLowerCase();
    const match = targetsRef.current.find((t) => t.text === clean);
    if (match) {
      soundEngine.playPop();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setHits((h) => h + 1);
      setScore((s) => s + 25 + nextCombo * 5);
      const nextTargets = [...targetsRef.current.filter((t) => t.id !== match.id), spawnTarget(difficulty)];
      targetsRef.current = nextTargets;
      setTargets(nextTargets);
      setTyped('');
    } else if (difficulty === 'Easy' && clean.length >= 1) {
      setCombo(0);
      soundEngine.playError();
      setTyped('');
    } else {
      setTyped(val.toLowerCase());
    }
  };

  return (
    <GameFrame
      title="Keyboard Ninja"
      subtitle="Slice appearing targets before their dojo timer ring runs down! Build streaks for combo points."
      instructions={[
        'Targets appear anywhere inside the dojo arena.',
        'Type the letter or word quickly to slice it before its countdown shrinks to zero.',
        'Consecutive slices increase your Combo multiplier.',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      lives={lives}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
      onRestart={startGame}
      onExit={onExit}
      result={result}
    >
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative h-96 w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-b from-stone-900 via-slate-900 to-amber-950 text-white cursor-text"
      >
        <svg viewBox="0 0 800 384" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 w-full h-full opacity-20 pointer-events-none">
          <circle cx="400" cy="192" r="130" fill="none" stroke="#F59E0B" strokeWidth="3" />
          <line x1="0" y1="320" x2="800" y2="320" stroke="#F59E0B" strokeWidth="2" />
        </svg>
        <div className="absolute top-3 left-4 text-xs font-mono-typing text-amber-400">
          Combo Streak: {combo}x
        </div>
        {targets.map((t) => {
          const pct = Math.round((t.ttl / t.maxTtl) * 100);
          return (
            <div
              key={t.id}
              style={{ left: `${t.x}%`, top: `${t.y}%`, transform: 'translate(-50%, -50%)' }}
              className="absolute flex flex-col items-center gap-1.5"
            >
              <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-slate-800 to-slate-950 px-5 py-2.5 font-mono-typing text-lg font-bold shadow-xl">
                {t.text}
              </div>
              <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-800 border border-slate-700">
                <div
                  className={`h-full transition-all ${pct > 40 ? 'bg-emerald-400' : 'bg-rose-500'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => handleType(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Slice targets by typing here..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// GAME 4: FALLING LETTERS
export const FallingLetters: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [tiles, setTiles] = useState<FloatingItem[]>([]);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [hits, setHits] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishGame = (finalScore: number, finalHits: number) => {
    voiceCoach.stop();
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(8, Math.round(finalHits * 1.4)),
      accuracy: Math.min(100, 85 + Math.min(15, finalHits)),
      starsEarned: Math.max(5, Math.min(35, Math.round(finalScore / 25))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const tilesRef = useRef<FloatingItem[]>([]);

  const startGame = () => {
    const initial: FloatingItem[] = [
      { id: nextId.current++, text: pickWord(difficulty), x: 25, y: 6, speed: 0.6, colorIdx: 0 },
      { id: nextId.current++, text: pickWord(difficulty), x: 70, y: 12, speed: 0.55, colorIdx: 2 },
    ];
    tilesRef.current = initial;
    setTiles(initial);
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setHits(0);
    setResult(null);
    setPhase('PLAYING');
    if (difficulty === 'Easy' && initial[0]) {
      voiceCoach.speakKeyPrompt(initial[0].text, true, 0);
    }
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    return () => {
      voiceCoach.stop();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const tick = window.setInterval(() => {
      let hitFloor = 0;
      const kept = tilesRef.current
        .map((item) => ({ ...item, y: item.y + item.speed }))
        .filter((item) => {
          if (item.y > 92) {
            hitFloor++;
            return false;
          }
          return true;
        });
      if (kept.length < 5 && Math.random() < 0.13) {
        kept.push({
          id: nextId.current++,
          text: pickWord(difficulty),
          x: 12 + Math.random() * 76,
          y: 4,
          speed: (difficulty === 'Easy' ? 0.55 : difficulty === 'Medium' ? 0.72 : 0.92) + Math.random() * 0.2,
          colorIdx: Math.floor(Math.random() * 4),
        });
      }
      tilesRef.current = kept;
      setTiles(kept);
      if (hitFloor > 0) {
        soundEngine.playError();
        setLives((l) => Math.max(0, l - hitFloor));
      }
    }, 55);
    return () => window.clearInterval(tick);
  }, [phase, difficulty]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && (lives === 0 || timeLeft === 0)) {
      finishGame(score, hits);
    }
  }, [phase, lives, timeLeft]);

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    const clean = val.trim().toLowerCase();
    const match = tilesRef.current.find((t) => t.text === clean);
    if (match) {
      soundEngine.playCoin();
      const nextTiles = tilesRef.current.filter((t) => t.id !== match.id);
      tilesRef.current = nextTiles;
      setTiles(nextTiles);
      setScore((s) => s + match.text.length * 20);
      setHits((h) => h + 1);
      setTyped('');
      if (difficulty === 'Easy' && nextTiles[0]) {
        voiceCoach.speakKeyPrompt(nextTiles[0].text, false, 650);
      }
    } else if (difficulty === 'Easy' && clean.length >= 1) {
      soundEngine.playError();
      setTyped('');
      const lowest = [...tilesRef.current].sort((a, b) => b.y - a.y)[0];
      if (lowest) {
        voiceCoach.speakKeyPrompt(lowest.text, true, 1400);
      }
    } else {
      setTyped(val.toLowerCase());
    }
  };

  useEffect(() => {
    if (phase !== 'PLAYING' || difficulty !== 'Easy') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        e.preventDefault();
        handleType(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <GameFrame
      title="Falling Letters"
      subtitle="Clear falling letter and word blocks before they touch the floor shield!"
      instructions={[
        'Blocks cascade gently from the top of the screen.',
        'Type any falling letter or word to clear it for points.',
        'Protect all 5 shield hearts until the timer finishes!',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      lives={lives}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
      onRestart={startGame}
      onExit={onExit}
      result={result}
    >
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative h-96 w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-b from-slate-50 to-indigo-50 dark:from-slate-950 dark:to-slate-900"
      >
        {tiles.map((t) => {
          const isSingle = t.text.length === 1;
          const fingerGuide = isSingle ? getFingerGuideForChar(t.text) : null;
          return (
            <div
              key={t.id}
              style={{
                left: `${t.x}%`,
                top: `${t.y}%`,
                transform: 'translate(-50%, -50%)',
                ...(fingerGuide ? { backgroundColor: fingerGuide.hex, borderColor: 'rgba(255,255,255,0.55)' } : {}),
              }}
              className={`absolute flex flex-col items-center rounded-xl border-2 px-3.5 py-2 font-mono-typing text-lg font-bold shadow-md text-white ${
                fingerGuide ? '' : LANE_COLORS[t.colorIdx]
              }`}
            >
              <span className={isSingle ? 'text-xl uppercase leading-none' : ''}>{t.text}</span>
              {fingerGuide && (
                <span className="mt-0.5 text-[9px] font-sans font-bold uppercase tracking-wider text-white/90">
                  {fingerGuide.shortLabel}
                </span>
              )}
            </div>
          );
        })}
        <div className="absolute bottom-0 inset-x-0 h-3 bg-emerald-500/80" />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleType(e.target.value)}
          disabled={phase !== 'PLAYING'}
          placeholder={difficulty === 'Easy' ? 'Press any letter key directly on your keyboard...' : 'Type falling word...'}
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
        />
        {tiles[0] && (
          <button
            type="button"
            onClick={() => voiceCoach.speakKeyPrompt(tiles[0].text, tiles[0].text.length === 1, 0)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-4 py-3 text-xs font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-4 w-4" />
            Speak Key
          </button>
        )}
      </div>
    </GameFrame>
  );
};

// GAME 5: WORD CATCHER
export const WordCatcher: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [drops, setDrops] = useState<FloatingItem[]>([]);
  const [basketX, setBasketX] = useState(50);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [caught, setCaught] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishGame = (finalScore: number, finalCaught: number) => {
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(10, Math.round(finalCaught * 2)),
      accuracy: Math.min(100, 86 + Math.min(14, finalCaught)),
      starsEarned: Math.max(5, Math.min(35, Math.round(finalScore / 30))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const makeDrop = (diff: Difficulty): FloatingItem => {
    const laneX = [16, 38, 62, 84][Math.floor(Math.random() * 4)];
    const wordPool = diff === 'Easy' ? ['cat', 'dog', 'sun', 'hat', 'cup', 'red'] : diff === 'Medium' ? MEDIUM_WORDS : HARD_WORDS;
    return {
      id: nextId.current++,
      text: wordPool[Math.floor(Math.random() * wordPool.length)],
      x: laneX,
      y: 8,
      speed: diff === 'Easy' ? 0.52 : diff === 'Medium' ? 0.72 : 0.92,
      colorIdx: Math.floor(Math.random() * 4),
    };
  };

  const dropsRef = useRef<FloatingItem[]>([]);

  const startGame = () => {
    const initial = [makeDrop(difficulty)];
    dropsRef.current = initial;
    setDrops(initial);
    setBasketX(50);
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setCaught(0);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const tick = window.setInterval(() => {
      let missed = 0;
      const kept = dropsRef.current
        .map((d) => ({ ...d, y: d.y + d.speed }))
        .filter((d) => {
          if (d.y > 86) {
            missed++;
            return false;
          }
          return true;
        });
      if (kept.length < 3 && Math.random() < 0.08) {
        kept.push(makeDrop(difficulty));
      }
      dropsRef.current = kept;
      setDrops(kept);
      if (missed > 0) {
        soundEngine.playError();
        setLives((l) => Math.max(0, l - missed));
      }
    }, 60);
    return () => window.clearInterval(tick);
  }, [phase, difficulty]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && (lives === 0 || timeLeft === 0)) {
      finishGame(score, caught);
    }
  }, [phase, lives, timeLeft]);

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    const clean = val.trim().toLowerCase();
    const match = dropsRef.current.find((d) => d.text === clean);
    if (match) {
      soundEngine.playCoin();
      setBasketX(match.x);
      const nextDrops = dropsRef.current.filter((d) => d.id !== match.id);
      dropsRef.current = nextDrops;
      setDrops(nextDrops);
      setScore((s) => s + match.text.length * 25);
      setCaught((c) => c + 1);
      setTyped('');
    } else {
      setTyped(val.toLowerCase());
    }
  };

  return (
    <GameFrame
      title="Word Catcher"
      subtitle="Type falling words cleanly to steer Mixel’s basket and catch every word mid-air!"
      instructions={[
        'Words parachute down across four sky lanes.',
        'Type the full word accurately—Mixel’s basket zooms directly under it to catch it!',
        'Catch as many words as possible before the timer ends.',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      lives={lives}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
      onRestart={startGame}
      onExit={onExit}
      result={result}
    >
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative h-96 w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-b from-sky-200 via-purple-50 to-emerald-100 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 cursor-text"
      >
        <svg viewBox="0 0 800 384" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none opacity-45">
          <path d="M0 384 L0 345 Q220 310 420 345 T800 330 L800 384 Z" fill="#10B981" />
        </svg>
        {drops.map((d) => (
          <div
            key={d.id}
            style={{ left: `${d.x}%`, top: `${d.y}%`, transform: 'translate(-50%, -50%)' }}
            className="absolute flex flex-col items-center"
          >
            <svg width="36" height="18" viewBox="0 0 36 18" aria-hidden="true" className="-mb-1">
              <path d="M2 16 Q18 -4 34 16 Z" fill="#A855F7" opacity="0.85" />
              <line x1="6" y1="16" x2="14" y2="18" stroke="#64748B" strokeWidth="1.2" />
              <line x1="30" y1="16" x2="22" y2="18" stroke="#64748B" strokeWidth="1.2" />
            </svg>
            <div className="rounded-xl border-2 border-purple-500 bg-white dark:bg-slate-800 px-3.5 py-1.5 font-mono-typing text-base font-bold text-slate-900 dark:text-white shadow-md">
              {d.text}
            </div>
          </div>
        ))}
        {/* Moving Woven Basket */}
        <div
          style={{ left: `${basketX}%`, transform: 'translateX(-50%)' }}
          className="absolute bottom-3 w-32 rounded-b-2xl rounded-t-md border-2 border-amber-700 bg-gradient-to-b from-amber-400 to-orange-500 py-2 text-center text-xs font-extrabold text-white shadow-lg transition-all duration-150"
        >
          Mixel Basket
        </div>
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => handleType(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type word to catch..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};
