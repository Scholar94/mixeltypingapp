import React, { useEffect, useRef, useState } from 'react';
import { Award, Calculator, SpellCheck, Sparkles, Volume2 } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';
import { getFingerGuideForChar, voiceCoach } from '../../utils/voiceCoach';
import { CommonGameProps, Difficulty, GameFrame, GamePhase, GameResult } from './ArcadeActionGames';

const ALPHABET_ROUNDS = [
  'abcdefghijklmnopqrstuvwxyz',
  'zyxwvutsrqponmlkjihgfedcba',
  'a s d f j k l q w e r t y u i o p',
  'z x c v b n m a e i o u',
];

const SPELLING_ITEMS: Array<{ clue: string; word: string; phonetic: string }> = [
  { clue: 'A gentle, steady pattern of keystrokes or music', word: 'rhythm', phonetic: 'RITH-um' },
  { clue: 'The panel of keys used to type on a computer', word: 'keyboard', phonetic: 'KEE-bord' },
  { clue: 'How close your typing is to 100% mistake-free', word: 'accuracy', phonetic: 'AK-yuh-ruh-see' },
  { clue: 'An official award paper for passing a typing test', word: 'certificate', phonetic: 'ser-TIF-ih-kit' },
  { clue: 'Sitting straight with relaxed shoulders and wrists', word: 'posture', phonetic: 'POS-chur' },
  { clue: 'A friend who learns and explores alongside you', word: 'companion', phonetic: 'kum-PAN-yun' },
  { clue: 'A bright curved arc of seven colours after rain', word: 'rainbow', phonetic: 'RAYN-boh' },
  { clue: 'A place filled with books and quiet reading desks', word: 'library', phonetic: 'LY-brer-ee' },
  { clue: 'A small round fruit or bright citrus colour', word: 'orange', phonetic: 'OR-inj' },
  { clue: 'An exciting journey full of discovery', word: 'adventure', phonetic: 'ad-VEN-chur' },
];

const CHAMPIONSHIP_PROMPTS = [
  'quick silver rockets zoom past bright golden planets and quiet moons',
  'calm steady fingers glide across every keyboard row with crisp precision',
  'curious learners practise daily to master letters, numbers, and symbols',
];

// GAME 9: ALPHABET CHALLENGE
export const AlphabetChallenge: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [roundIdx, setRoundIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [errors, setErrors] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sequence = ALPHABET_ROUNDS[roundIdx % ALPHABET_ROUNDS.length];

  const finishChallenge = (finalScore: number, finalErrors: number, charsDone: number) => {
    voiceCoach.stop();
    const acc = Math.max(50, Math.round((charsDone / Math.max(1, charsDone + finalErrors)) * 100));
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(10, Math.round(charsDone / 5 / 2)),
      accuracy: acc,
      starsEarned: Math.max(10, Math.min(40, Math.round(finalScore / 35))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const startGame = () => {
    const startRound = difficulty === 'Easy' ? 0 : difficulty === 'Medium' ? 2 : 1;
    setRoundIdx(startRound);
    setTyped('');
    setScore(0);
    setErrors(0);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    const firstKey = ALPHABET_ROUNDS[startRound % ALPHABET_ROUNDS.length][0];
    if (firstKey) {
      voiceCoach.speakKeyPrompt(firstKey, true, 0);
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
    const t = window.setInterval(() => {
      setTimeLeft((p) => Math.max(0, p - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      finishChallenge(score, errors, typed.length + roundIdx * 20);
    }
  }, [phase, timeLeft]);

  const handleSingleKey = (ch: string) => {
    if (phase !== 'PLAYING') return;
    const expectedNext = sequence[typed.length];
    const normalized = ch.toLowerCase();
    if (normalized === expectedNext) {
      soundEngine.playKeyClick();
      const nextTyped = typed + normalized;
      setTyped(nextTyped);
      const nextScore = score + 15;
      setScore(nextScore);
      if (nextTyped.length >= sequence.length) {
        soundEngine.playCoin();
        setScore(nextScore + 100);
        setTyped('');
        const nextRound = roundIdx + 1;
        setRoundIdx(nextRound);
        const firstNext = ALPHABET_ROUNDS[nextRound % ALPHABET_ROUNDS.length][0];
        if (firstNext) voiceCoach.speakKeyPrompt(firstNext, false, 300);
      } else {
        voiceCoach.speakKeyPrompt(sequence[nextTyped.length], false, 480);
      }
    } else {
      soundEngine.playError();
      setErrors((e) => e + 1);
      if (expectedNext) {
        voiceCoach.speakKeyPrompt(expectedNext, true, 1200);
      }
    }
  };

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    if (val.length > typed.length) {
      handleSingleKey(val[val.length - 1]);
    }
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key.length === 1) {
        e.preventDefault();
        handleSingleKey(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const activeChar = sequence[typed.length] || 'a';
  const activeGuide = getFingerGuideForChar(activeChar);

  return (
    <GameFrame
      title="Alphabet Challenge"
      subtitle="Master A-Z, reverse Z-A, and mixed row letter sprints with live finger cues and voice callouts!"
      instructions={[
        'Type each glowing letter in order—no need to click an input box.',
        'Wrong keys are blocked gently and the voice coach tells you which finger to use.',
        'Complete as many alphabet combinations as possible in 2 minutes!',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => {
        voiceCoach.stop();
        setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
      }}
      onRestart={startGame}
      onExit={() => {
        voiceCoach.stop();
        onExit();
      }}
      result={result}
    >
      <div
        onClick={() => inputRef.current?.focus()}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Round {roundIdx + 1} · Mistakes: {errors}</span>
          <span className="font-mono-typing text-slate-900 dark:text-white">
            Next:{' '}
            <strong style={{ color: activeGuide.hex }} className="uppercase text-sm">
              {activeChar === ' ' ? 'Space' : activeChar}
            </strong>{' '}
            · {activeGuide.label} (Home {activeGuide.homeKey})
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              voiceCoach.speakKeyPrompt(activeChar, true, 0);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Speak Letter
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 justify-center py-4">
          {sequence.split('').map((ch, idx) => {
            const done = idx < typed.length;
            const current = idx === typed.length;
            const chGuide = getFingerGuideForChar(ch);
            return (
              <span
                key={idx}
                style={current ? { backgroundColor: chGuide.hex, borderColor: chGuide.hex } : undefined}
                className={`inline-flex h-11 min-w-9 items-center justify-center rounded-lg border px-2 font-mono-typing text-lg font-bold transition-transform ${
                  done
                    ? 'bg-emerald-500 text-white border-emerald-600'
                    : current
                    ? 'text-white scale-110 shadow-md ring-2 ring-amber-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {ch === ' ' ? '␣' : ch}
              </span>
            );
          })}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleType(e.target.value)}
          disabled={phase !== 'PLAYING'}
          placeholder="Press the highlighted letter directly on your keyboard..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-center font-mono-typing text-lg focus:border-blue-600 focus:outline-none"
        />
      </div>
    </GameFrame>
  );
};

// GAME 10: NUMBER CHALLENGE
interface MathPrompt {
  display: string;
  expected: string;
  kind: 'exact' | 'solve';
}

function makeNumberPrompt(diff: Difficulty): MathPrompt {
  if (diff === 'Easy') {
    const seq = `${Math.floor(100 + Math.random() * 900)}`;
    return { display: `Type number: ${seq}`, expected: seq, kind: 'exact' };
  }
  const a = Math.floor(2 + Math.random() * (diff === 'Medium' ? 15 : 40));
  const b = Math.floor(2 + Math.random() * (diff === 'Medium' ? 12 : 25));
  const ops = diff === 'Medium' ? ['+', '-'] : ['+', '-', '*'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const x = op === '-' && b > a ? b : a;
  const y = op === '-' && b > a ? a : b;
  const ans = op === '+' ? x + y : op === '-' ? x - y : x * y;
  return { display: `${x} ${op} ${y} = ?`, expected: String(ans), kind: 'solve' };
}

export const NumberChallenge: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [prompt, setPrompt] = useState<MathPrompt>(() => makeNumberPrompt('Easy'));
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishNumbers = (finalScore: number, count: number) => {
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(8, Math.round(count * 1.5)),
      accuracy: 96,
      starsEarned: Math.max(10, Math.min(40, Math.round(finalScore / 35))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const startGame = () => {
    setPrompt(makeNumberPrompt(difficulty));
    setTyped('');
    setScore(0);
    setSolved(0);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((p) => Math.max(0, p - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      finishNumbers(score, solved);
    }
  }, [phase, timeLeft]);

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    setTyped(val);
    if (val.trim() === prompt.expected) {
      soundEngine.playCoin();
      setScore((s) => s + 35);
      setSolved((c) => c + 1);
      setTyped('');
      setPrompt(makeNumberPrompt(difficulty));
    }
  };

  return (
    <GameFrame
      title="Number Challenge"
      subtitle="Train top-row numbers and numeric keypad speed with digits and quick math!"
      instructions={[
        'Easy mode builds pure number-row accuracy with 3-digit sequences.',
        'Medium & Hard modes ask you to solve and type math answers rapidly!',
        'Use either the top number row or the right-hand Numeric Keypad.',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
      onRestart={startGame}
      onExit={onExit}
      result={result}
    >
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
          <Calculator className="h-4 w-4" />
          Solved: {solved}
        </div>
        <p className="font-mono-typing text-4xl font-bold text-slate-900 dark:text-white">
          {prompt.display}
        </p>
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleType(e.target.value)}
          disabled={phase !== 'PLAYING'}
          placeholder="Type digits..."
          className="mx-auto block w-full max-w-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-center font-mono-typing text-2xl focus:border-blue-600 focus:outline-none"
        />
      </div>
    </GameFrame>
  );
};

// GAME 11: SPELLING CHALLENGE
export const SpellingChallenge: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const item = SPELLING_ITEMS[idx % SPELLING_ITEMS.length];

  const finishSpelling = (finalScore: number, solvedWords: number, totalAttempts: number) => {
    const acc = Math.max(60, Math.round((Math.max(1, solvedWords) / Math.max(1, totalAttempts)) * 100));
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(10, Math.round(solvedWords * 1.8)),
      accuracy: acc,
      starsEarned: Math.max(10, Math.min(40, Math.round(finalScore / 35))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const startGame = () => {
    setIdx(0);
    setTyped('');
    setScore(0);
    setAttempts(0);
    setTimeLeft(120);
    setFeedback(null);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((p) => Math.max(0, p - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      finishSpelling(score, idx, attempts);
    }
  }, [phase, timeLeft]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'PLAYING') return;
    const clean = typed.trim().toLowerCase();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (clean === item.word) {
      soundEngine.playCoin();
      const roundBonus = (idx + 1) % SPELLING_ITEMS.length === 0 ? 75 : 0;
      const nextScore = score + item.word.length * 25 + roundBonus;
      setScore(nextScore);
      setTyped('');
      setFeedback('Spot on!');
      setIdx((i) => i + 1);
    } else {
      soundEngine.playError();
      setFeedback(`Not quite—check your spelling! Starts with "${item.word[0].toUpperCase()}" (${item.word.length} letters).`);
    }
  };

  return (
    <GameFrame
      title="Spelling Challenge"
      subtitle="Read the definition and phonetic clue, then type as many correctly spelled words as you can in 2 minutes!"
      instructions={[
        'Read each child-friendly definition and pronunciation guide.',
        'Type the word accurately and press Enter to submit.',
        'Easy mode shows first & last letters; Hard mode tests pure spelling recall!',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
      onRestart={startGame}
      onExit={onExit}
      result={result}
    >
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <SpellCheck className="h-4 w-4 text-emerald-600" />
            Word {idx + 1} · Solved: {idx}
          </span>
          <span className="font-mono-typing">Pronounced: {item.phonetic}</span>
        </div>

        <div className="space-y-2">
          <p className="text-xl font-semibold text-slate-900 dark:text-white">{item.clue}</p>
          <p className="font-mono-typing text-sm text-slate-500 dark:text-slate-400">
            Pattern:{' '}
            {difficulty === 'Easy'
              ? `${item.word[0]}${'_'.repeat(item.word.length - 2)}${item.word[item.word.length - 1]}`
              : difficulty === 'Medium'
              ? `${item.word[0]}${'_'.repeat(item.word.length - 1)}`
              : `${item.word.length} letters`}
          </p>
        </div>

        <div className="flex gap-3">
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={phase !== 'PLAYING'}
            placeholder="Type spelling and press Enter..."
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 font-mono-typing text-lg focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Check Word
          </button>
        </div>

        {feedback && (
          <p className="text-sm font-medium text-orange-600 dark:text-orange-400">{feedback}</p>
        )}
      </form>
    </GameFrame>
  );
};

// GAME 12: TYPING CHAMPIONSHIP (vs Personal Best Ghost)
export const TypingChampionship: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [promptIdx, setPromptIdx] = useState(0);
  const [promptText, setPromptText] = useState(CHAMPIONSHIP_PROMPTS[0]);
  const [typed, setTyped] = useState('');
  const [ghostPct, setGhostPct] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [totalChars, setTotalChars] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [roundsBeatGhost, setRoundsBeatGhost] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const ghostWpm = difficulty === 'Easy' ? 18 : difficulty === 'Medium' ? 28 : 40;

  const finishChamp = (finalScore: number, charsCount: number, errCount: number) => {
    const wpm = Math.max(5, Math.round(charsCount / 5 / 2));
    const acc = Math.max(0, Math.min(100, Math.round(((charsCount - errCount) / Math.max(1, charsCount)) * 100)));
    const totalScore = finalScore + wpm * 6;
    const res: GameResult = {
      gameId,
      score: totalScore,
      wpm,
      accuracy: acc,
      starsEarned: Math.max(15, Math.min(45, 18 + roundsBeatGhost * 6)),
    };
    setScore(totalScore);
    setResult(res);
    setPhase('OVER');
    soundEngine.playAchievement();
    onFinish(res);
  };

  const startGame = () => {
    const idx = difficulty === 'Easy' ? 0 : difficulty === 'Medium' ? 1 : 2;
    setPromptIdx(idx);
    setPromptText(CHAMPIONSHIP_PROMPTS[idx]);
    setTyped('');
    setGhostPct(0);
    setScore(0);
    setTimeLeft(120);
    setTotalChars(0);
    setElapsedMs(0);
    setMistakes(0);
    setRoundsBeatGhost(0);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((p) => Math.max(0, p - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      finishChamp(score, totalChars + typed.length, mistakes);
    }
  }, [phase, timeLeft]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const charsPerSec = (ghostWpm * 5) / 60;
    const tick = window.setInterval(() => {
      setElapsedMs((ms) => {
        const nextMs = ms + 100;
        const ghostChars = (nextMs / 1000) * charsPerSec;
        setGhostPct(Math.min(100, (ghostChars / promptText.length) * 100));
        return nextMs;
      });
    }, 100);
    return () => window.clearInterval(tick);
  }, [phase, ghostWpm, promptText.length]);

  const playerPct = Math.min(100, Math.round((typed.length / promptText.length) * 100));

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    if (val.length > typed.length) {
      const idx = val.length - 1;
      if (val[idx] === promptText[idx]) {
        soundEngine.playKeyClick();
        setScore((s) => s + 5);
      } else {
        soundEngine.playError();
        setMistakes((m) => m + 1);
      }
    }
    setTyped(val);
    if (val.length >= promptText.length) {
      const beatGhost = ghostPct < 100;
      soundEngine.playCoin();
      if (beatGhost) setRoundsBeatGhost((b) => b + 1);
      setScore((s) => s + 150 + (beatGhost ? 100 : 0));
      setTotalChars((c) => c + val.length);
      const nextIdx = (promptIdx + 1) % CHAMPIONSHIP_PROMPTS.length;
      setPromptIdx(nextIdx);
      setPromptText(CHAMPIONSHIP_PROMPTS[nextIdx]);
      setTyped('');
      setElapsedMs(0);
      setGhostPct(0);
    }
  };

  return (
    <GameFrame
      title="Typing Championship"
      subtitle="Race head-to-head for 2 minutes against a live Championship Pace Ghost across endless passages!"
      instructions={[
        `Outrun the Championship Ghost pacing at ${ghostWpm} WPM on every passage.`,
        'Finishing a passage awards a 150-point clear bonus and starts the next round.',
        'Cross 100% ahead of the ghost for an extra 100-point Trophy Bonus!',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      timeLeft={timeLeft}
      bestScore={bestScore}
      onStart={startGame}
      onTogglePause={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
      onRestart={startGame}
      onExit={onExit}
      result={result}
    >
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                <Award className="h-3.5 w-3.5" /> Your Progress
              </span>
              <span className="font-mono-typing tabular-nums">{playerPct}%</span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-blue-600 transition-all duration-100" style={{ width: `${playerPct}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-purple-600 dark:text-purple-400 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" /> Champion Ghost ({ghostWpm} WPM)
              </span>
              <span className="font-mono-typing tabular-nums">{Math.round(ghostPct)}%</span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-purple-500 transition-all duration-100" style={{ width: `${ghostPct}%` }} />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 font-mono-typing text-lg leading-relaxed">
          {promptText.split('').map((ch, idx) => {
            const isTyped = idx < typed.length;
            const ok = isTyped && typed[idx] === ch;
            return (
              <span
                key={idx}
                className={
                  isTyped
                    ? ok
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 bg-rose-100 dark:bg-rose-950'
                    : idx === typed.length
                    ? 'bg-blue-600 text-white px-0.5 rounded-xs'
                    : 'text-slate-400 dark:text-slate-500'
                }
              >
                {ch}
              </span>
            );
          })}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleType(e.target.value)}
          disabled={phase !== 'PLAYING'}
          placeholder="Type championship sentence..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
        />
      </div>
    </GameFrame>
  );
};
