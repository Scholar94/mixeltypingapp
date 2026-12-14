import React, { useEffect, useRef, useState } from 'react';
import { Compass, Rocket, Flag, BookOpenCheck } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';
import { CommonGameProps, Difficulty, GameFrame, GamePhase, GameResult } from './ArcadeActionGames';

const RACE_WORDS = [
  'fast', 'zoom', 'dash', 'track', 'speed', 'wheel', 'turbo', 'spark', 'boost',
  'steady', 'finish', 'winner', 'rocket', 'sprint', 'silver', 'smooth', 'stride',
];

const SPACE_WORDS = [
  'orbit', 'comet', 'lunar', 'star', 'laser', 'nova', 'planet', 'meteor', 'galaxy',
  'saturn', 'shield', 'nebula', 'cosmic', 'voyage', 'photon', 'apollo',
];

const TREASURE_STAGES = [
  { name: 'Sunny Cove Gate', clue: 'Unlock the wooden pier gate', code: 'sand' },
  { name: 'Emerald Jungle Vine', clue: 'Cut the enchanted vine lock', code: 'forest' },
  { name: 'Silver River Bridge', clue: 'Raise the ancient stone drawbridge', code: 'bridge4' },
  { name: 'Crystal Echo Cavern', clue: 'Echo the cavern passkey', code: 'Crystal!' },
  { name: 'Golden Captain Vault', clue: 'Open Mixel’s grand chest', code: 'Gold#2026' },
];

const SENTENCE_PUZZLES: Array<{ before: string; answer: string; after: string; hint: string }> = [
  { before: 'Every morning, the bright', answer: 'sun', after: 'rises over the quiet hills.', hint: 'Warm star in the sky' },
  { before: 'Place your index fingers gently on F and', answer: 'J', after: 'to find the home row.', hint: 'Right-hand bump key' },
  { before: 'The curious silver', answer: 'fox', after: 'leaped cleanly over the wooden fence.', hint: 'Clever forest animal' },
  { before: 'Scientists gaze at distant galaxies through a', answer: 'telescope', after: 'on clear nights.', hint: 'Optical sky viewer' },
  { before: 'Steady daily practice builds lasting', answer: 'accuracy', after: 'and confidence.', hint: 'Typing with minimal mistakes' },
  { before: 'Always keep your wrists', answer: 'relaxed', after: 'and hovering slightly above the desk.', hint: 'Opposite of tense' },
  { before: 'Astronauts train inside a giant space', answer: 'station', after: 'orbiting high above Earth.', hint: 'Orbital outpost' },
  { before: 'Reading', answer: 'stories', after: 'improves both spelling and vocabulary.', hint: 'Plural of story' },
];

// GAME 2: MIXEL WORD RACE
export const MixelWordRace: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [playerPos, setPlayerPos] = useState(0);
  const [botAPos, setBotAPos] = useState(0);
  const [botBPos, setBotBPos] = useState(0);
  const [playerLaps, setPlayerLaps] = useState(1);
  const [botALaps, setBotALaps] = useState(1);
  const [currentWord, setCurrentWord] = useState('start');
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [wordsTyped, setWordsTyped] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishRace = (won: boolean, finalScore: number, totalWords: number, sec: number) => {
    const bonus = won ? 150 : 40;
    const total = finalScore + bonus;
    const wpm = Math.max(8, Math.round(totalWords / Math.max(0.25, sec / 60)));
    const res: GameResult = {
      gameId,
      score: total,
      wpm,
      accuracy: won ? 96 : 90,
      starsEarned: won ? 35 : 18,
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const startGame = () => {
    setPlayerPos(0);
    setBotAPos(0);
    setBotBPos(0);
    setPlayerLaps(1);
    setBotALaps(1);
    setCurrentWord(RACE_WORDS[Math.floor(Math.random() * RACE_WORDS.length)]);
    setTyped('');
    setScore(0);
    setWordsTyped(0);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const botSpeed = difficulty === 'Easy' ? 0.36 : difficulty === 'Medium' ? 0.56 : 0.78;
    const loop = window.setInterval(() => {
      setBotAPos((a) => {
        const next = a + botSpeed * (0.8 + Math.random() * 0.4);
        if (next >= 100) {
          setBotALaps((l) => l + 1);
          return next - 100;
        }
        return next;
      });
      setBotBPos((b) => {
        const next = b + botSpeed * (0.7 + Math.random() * 0.5);
        return next >= 100 ? next - 100 : next;
      });
    }, 200);
    return () => window.clearInterval(loop);
  }, [phase, difficulty]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((p) => Math.max(0, p - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      const won = playerLaps > botALaps || (playerLaps === botALaps && playerPos >= botAPos);
      finishRace(won, score, wordsTyped, 120);
    }
  }, [phase, timeLeft]);

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    const clean = val.trim().toLowerCase();
    if (clean === currentWord) {
      soundEngine.playCoin();
      const nextWords = wordsTyped + 1;
      let nextScore = score + currentWord.length * 20;
      const rawPos = playerPos + (difficulty === 'Easy' ? 14 : 12);
      if (rawPos >= 100) {
        nextScore += 120;
        setPlayerLaps((l) => l + 1);
        setPlayerPos(rawPos - 100);
      } else {
        setPlayerPos(rawPos);
      }
      setWordsTyped(nextWords);
      setScore(nextScore);
      setTyped('');
      setCurrentWord(RACE_WORDS[Math.floor(Math.random() * RACE_WORDS.length)]);
    } else {
      setTyped(val.toLowerCase());
    }
  };

  return (
    <GameFrame
      title="Mixel Word Race"
      subtitle="Type each race word quickly to propel Mixel’s rover across multi-lap races for 2 full minutes!"
      instructions={[
        'Look at the glowing prompt word above the input box.',
        'Type the word completely to surge forward and stack Lap Bonuses.',
        'Finish the 2-minute Grand Prix ahead of the rival clock-bots to win!',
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
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Your Lap: {playerLaps}</span>
          <span>Words Boosted: {wordsTyped}</span>
        </div>
        {/* 3-Lane Race Track */}
        <div className="space-y-4 rounded-2xl bg-slate-800 p-4 border border-slate-700">
          {[
            { label: `Mixel Rover (Lap ${playerLaps})`, pos: playerPos, color: 'bg-gradient-to-r from-blue-600 to-sky-400' },
            { label: `Spark Bot (Lap ${botALaps})`, pos: botAPos, color: 'bg-gradient-to-r from-orange-600 to-amber-400' },
            { label: 'Cog Bot', pos: botBPos, color: 'bg-gradient-to-r from-purple-600 to-fuchsia-400' },
          ].map((racer) => (
            <div key={racer.label} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-slate-200">
                <span>{racer.label}</span>
                <span className="font-mono-typing tabular-nums">{Math.round(racer.pos)}%</span>
              </div>
              <div className="relative h-9 w-full rounded-xl bg-slate-900 border border-dashed border-slate-600 overflow-hidden">
                <div
                  className={`h-full ${racer.color} transition-all duration-150 flex items-center justify-end pr-2.5 text-white text-xs font-bold shadow-md`}
                  style={{ width: `${Math.max(10, racer.pos)}%` }}
                >
                  <Flag className="h-4 w-4" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 text-center space-y-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Type this word to boost:</p>
          <p className="font-mono-typing text-3xl font-bold tracking-wider text-blue-600 dark:text-blue-400">
            {currentWord}
          </p>
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => handleType(e.target.value)}
            disabled={phase !== 'PLAYING'}
            placeholder="Type race word..."
            className="mx-auto block w-full max-w-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-center font-mono-typing text-lg focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>
    </GameFrame>
  );
};

// GAME 6: SPACE TYPING ADVENTURE
interface Asteroid {
  id: number;
  word: string;
  x: number;
  y: number;
  speed: number;
}

export const SpaceTypingAdventure: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [asteroids, setAsteroids] = useState<Asteroid[]>([]);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [cleared, setCleared] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishMission = (finalScore: number, count: number) => {
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(10, Math.round(count * 2.2)),
      accuracy: Math.min(100, 86 + Math.min(14, count)),
      starsEarned: Math.max(10, Math.min(35, Math.round(finalScore / 30))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const makeAsteroid = (diff: Difficulty): Asteroid => ({
    id: nextId.current++,
    word: SPACE_WORDS[Math.floor(Math.random() * SPACE_WORDS.length)],
    x: 15 + Math.random() * 70,
    y: 5,
    speed: diff === 'Easy' ? 0.45 : diff === 'Medium' ? 0.65 : 0.88,
  });

  const asteroidsRef = useRef<Asteroid[]>([]);

  const startGame = () => {
    const initial = [makeAsteroid(difficulty), makeAsteroid(difficulty)];
    asteroidsRef.current = initial;
    setAsteroids(initial);
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setCleared(0);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const loop = window.setInterval(() => {
      let hit = 0;
      const kept = asteroidsRef.current
        .map((a) => ({ ...a, y: a.y + a.speed }))
        .filter((a) => {
          if (a.y > 84) {
            hit++;
            return false;
          }
          return true;
        });
      if (kept.length < 4 && Math.random() < 0.1) kept.push(makeAsteroid(difficulty));
      asteroidsRef.current = kept;
      setAsteroids(kept);
      if (hit > 0) {
        soundEngine.playError();
        setLives((l) => Math.max(0, l - hit));
      }
    }, 60);
    return () => window.clearInterval(loop);
  }, [phase, difficulty]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((p) => Math.max(0, p - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && (lives === 0 || timeLeft === 0)) {
      finishMission(score, cleared);
    }
  }, [phase, lives, timeLeft]);

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    const clean = val.trim().toLowerCase();
    const match = asteroidsRef.current.find((a) => a.word === clean);
    if (match) {
      soundEngine.playLaser();
      const kept = asteroidsRef.current.filter((a) => a.id !== match.id);
      asteroidsRef.current = kept;
      setAsteroids(kept);
      setScore((s) => s + match.word.length * 25);
      setCleared((c) => c + 1);
      setTyped('');
    } else {
      setTyped(val.toLowerCase());
    }
  };

  return (
    <GameFrame
      title="Space Typing Adventure"
      subtitle="Defend Mixel’s starship by typing incoming asteroid codes to fire precision lasers!"
      instructions={[
        'Meteor words drift downward toward your spaceship shield.',
        'Type any meteor word to blast it cleanly out of orbit.',
        'Survive all 2 minutes to complete the space sector mission!',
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
        className="relative h-96 w-full overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950 text-white cursor-text"
      >
        <svg viewBox="0 0 800 384" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none opacity-75">
          <circle cx="95" cy="60" r="1.5" fill="#fff" />
          <circle cx="210" cy="110" r="2" fill="#93C5FD" />
          <circle cx="380" cy="48" r="1.5" fill="#fff" />
          <circle cx="520" cy="135" r="2" fill="#FDE047" />
          <circle cx="670" cy="70" r="28" fill="#6366F1" opacity="0.28" />
          <ellipse cx="670" cy="70" rx="48" ry="12" fill="none" stroke="#A5B4FC" strokeWidth="2.5" opacity="0.4" transform="rotate(-18 670 70)" />
        </svg>
        {asteroids.map((a) => (
          <div
            key={a.id}
            style={{ left: `${a.x}%`, top: `${a.y}%`, transform: 'translate(-50%, -50%)' }}
            className="absolute rounded-2xl border-2 border-amber-400/70 bg-gradient-to-b from-stone-700 to-stone-900 px-4 py-2 font-mono-typing text-sm font-bold text-amber-200 shadow-lg"
          >
            {a.word}
          </div>
        ))}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div className="rounded-full bg-gradient-to-b from-blue-500 to-indigo-700 p-3.5 shadow-xl border border-sky-300/40">
            <Rocket className="h-6 w-6 text-white" />
          </div>
          <span className="mt-1 text-[11px] font-mono-typing text-sky-300">Sector Shield Active</span>
        </div>
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => handleType(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type asteroid word to fire..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// GAME 7: TYPING TREASURE HUNT
export const TypingTreasureHunt: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [stageIdx, setStageIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [expedition, setExpedition] = useState(1);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishHunt = (won: boolean, finalScore: number) => {
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(10, Math.round((expedition * 5 + stageIdx + 1) * 4)),
      accuracy: won ? 97 : 90,
      starsEarned: Math.max(15, Math.min(40, Math.round(finalScore / 35))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const startGame = () => {
    setStageIdx(0);
    setExpedition(1);
    setTyped('');
    setScore(0);
    setTimeLeft(difficulty === 'Easy' ? 150 : 120);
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
      finishHunt(expedition > 1 || stageIdx >= 3, score);
    }
  }, [phase, timeLeft]);

  const currentStage = TREASURE_STAGES[stageIdx];

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    setTyped(val);
    if (val.trim() === currentStage.code) {
      soundEngine.playCoin();
      const isFinalInCycle = stageIdx + 1 >= TREASURE_STAGES.length;
      const nextScore = score + 100 + (isFinalInCycle ? 150 : 0);
      setScore(nextScore);
      setTyped('');
      if (isFinalInCycle) {
        setExpedition((ex) => ex + 1);
        setStageIdx(0);
      } else {
        setStageIdx((i) => i + 1);
      }
    }
  };

  return (
    <GameFrame
      title="Typing Treasure Hunt"
      subtitle="Solve all 5 island passkeys—including capitals, numbers, and symbols—to open the Golden Vault!"
      instructions={[
        'Follow Mixel’s 5-stop treasure map from Sunny Cove to the Golden Vault.',
        'Type each exact passkey (watch capital letters and symbols carefully on later chests!).',
        'Unlock all 5 stages before the island tide timer hits zero.',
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
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="grid grid-cols-5 gap-2">
          {TREASURE_STAGES.map((st, idx) => {
            const done = idx < stageIdx;
            const active = idx === stageIdx;
            return (
              <div
                key={st.name}
                className={`rounded-xl border p-3 text-center text-xs font-semibold transition-colors ${
                  done
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                    : active
                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-800 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                }`}
              >
                <Compass className="h-4 w-4 mx-auto mb-1" />
                Stage {idx + 1}
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-amber-50/70 dark:bg-slate-950 border border-amber-200 dark:border-slate-800 p-6 text-center space-y-3">
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            Island {expedition} · Stage {stageIdx + 1}: {currentStage.name}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">{currentStage.clue}</p>
          <p className="font-mono-typing text-3xl font-bold text-slate-900 dark:text-white tracking-wide">
            {currentStage.code}
          </p>
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => handleType(e.target.value)}
            disabled={phase !== 'PLAYING'}
            placeholder="Type exact passkey..."
            className="mx-auto block w-full max-w-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-center font-mono-typing text-lg focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>
    </GameFrame>
  );
};

// GAME 8: SENTENCE BUILDER
export const SentenceBuilder: React.FC<CommonGameProps> = ({ gameId, bestScore, onFinish, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const finishBuilder = (finalScore: number, solved: number) => {
    const res: GameResult = {
      gameId,
      score: finalScore,
      wpm: Math.max(12, Math.round(solved * 2.5)),
      accuracy: 95,
      starsEarned: Math.max(12, Math.min(40, Math.round(finalScore / 30))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  };

  const startGame = () => {
    setIndex(0);
    setTyped('');
    setScore(0);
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
      finishBuilder(score, index);
    }
  }, [phase, timeLeft]);

  const current = SENTENCE_PUZZLES[index % SENTENCE_PUZZLES.length];

  const handleType = (val: string) => {
    if (phase !== 'PLAYING') return;
    setTyped(val);
    if (val.trim() === current.answer) {
      soundEngine.playCoin();
      const roundComplete = (index + 1) % SENTENCE_PUZZLES.length === 0;
      const nextScore = score + current.answer.length * 25 + (roundComplete ? 100 : 0);
      setScore(nextScore);
      setTyped('');
      setIndex((i) => i + 1);
    }
  };

  return (
    <GameFrame
      title="Sentence Builder"
      subtitle="Complete meaningful sentences by typing the exact highlighted missing word!"
      instructions={[
        'Read each sentence carefully along with its meaning hint.',
        'Type the missing word (watch capital letters if shown!).',
        'Build as many story sentences as you can during the 2-minute round.',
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
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <BookOpenCheck className="h-4 w-4 text-purple-600" />
            Sentence {index + 1} (Round {Math.floor(index / SENTENCE_PUZZLES.length) + 1})
          </span>
          <span>Hint: {current.hint}</span>
        </div>

        <p className="text-xl sm:text-2xl leading-relaxed text-slate-900 dark:text-white">
          {current.before}{' '}
          <span className="inline-block rounded-lg border-2 border-dashed border-blue-500 bg-blue-50 dark:bg-blue-950/60 px-3 py-0.5 font-mono-typing font-bold text-blue-700 dark:text-blue-300">
            {difficulty === 'Hard' ? '_'.repeat(current.answer.length) : current.answer}
          </span>{' '}
          {current.after}
        </p>

        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleType(e.target.value)}
          disabled={phase !== 'PLAYING'}
          placeholder="Type the missing word here..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 font-mono-typing text-lg focus:border-blue-600 focus:outline-none"
        />
      </div>
    </GameFrame>
  );
};
