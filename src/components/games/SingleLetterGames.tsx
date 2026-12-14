import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';
import { getFingerGuideForChar, voiceCoach } from '../../utils/voiceCoach';
import { CommonGameProps, Difficulty, GameFrame, GamePhase, GameResult } from './ArcadeActionGames';

// Shared 8-finger lane mapping (0..7)
const FINGER_LANES = [
  { label: 'L Pinky', short: 'L1', hex: '#7C3AED', home: 'A' },
  { label: 'L Ring', short: 'L2', hex: '#2563EB', home: 'S' },
  { label: 'L Middle', short: 'L3', hex: '#059669', home: 'D' },
  { label: 'L Index', short: 'L4', hex: '#EA580C', home: 'F' },
  { label: 'R Index', short: 'R4', hex: '#0D9488', home: 'J' },
  { label: 'R Middle', short: 'R3', hex: '#4F46E5', home: 'K' },
  { label: 'R Ring', short: 'R2', hex: '#E11D48', home: 'L' },
  { label: 'R Pinky', short: 'R1', hex: '#D97706', home: ';' },
];

const CHAR_TO_LANE: Record<string, number> = {
  q: 0, a: 0, z: 0,
  w: 1, s: 1, x: 1,
  e: 2, d: 2, c: 2,
  r: 3, f: 3, v: 3, t: 3, g: 3, b: 3,
  y: 4, h: 4, n: 4, u: 4, j: 4, m: 4,
  i: 5, k: 5,
  o: 6, l: 6,
  p: 7, ';': 7,
};

function getPoolForDifficulty(diff: Difficulty): string[] {
  if (diff === 'Easy') return ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
  if (diff === 'Medium') {
    return ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
  }
  return 'abcdefghijklmnopqrstuvwxyz'.split('');
}

// =============================================================================
// GAME 21: KEYSTROKE RHYTHM STUDIO (8-Lane Finger-Zone Single-Letter Canvas)
// =============================================================================
interface RhythmNote {
  id: number;
  char: string;
  lane: number;
  y: number;
  speed: number;
  announced: boolean;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  radius: number;
  hex: string;
}

interface FloatingJudge {
  x: number;
  y: number;
  text: string;
  hex: string;
  alpha: number;
}

export const KeystrokeSymphony: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [combo, setCombo] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [voiceCallouts, setVoiceCallouts] = useState(true);
  const [nextHint, setNextHint] = useState<{ char: string; finger: string; hex: string } | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    notes: [] as RhythmNote[],
    particles: [] as BurstParticle[],
    judges: [] as FloatingJudge[],
    laneFlash: new Array(8).fill(0) as number[],
    laneError: new Array(8).fill(0) as number[],
    nextId: 1,
    spawnTimer: 0,
    score: 0,
    lives: 5,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    mistakes: 0,
    lastSpokenNoteId: -1,
    lastTime: 0,
  });

  const completeGame = useCallback(
    (finalScore: number, hitsCount: number, mistakesCount: number, elapsedSec: number) => {
      voiceCoach.stop();
      const total = Math.max(1, hitsCount + mistakesCount);
      const acc = Math.max(0, Math.min(100, Math.round((hitsCount / total) * 100)));
      const wpm = Math.max(6, Math.round(hitsCount / 5 / Math.max(0.25, elapsedSec / 60)));
      const starsEarned = Math.max(10, Math.min(45, Math.round(finalScore / 35)));
      const res: GameResult = {
        gameId,
        score: finalScore,
        wpm,
        accuracy: acc,
        starsEarned,
      };
      setResult(res);
      setPhase('OVER');
      soundEngine.playAchievement();
      voiceCoach.speak(`Rhythm session complete! You scored ${finalScore} points with ${acc} percent accuracy.`);
      onFinish(res);
    },
    [gameId, onFinish]
  );

  const spawnNote = useCallback((diff: Difficulty, initialY = -28): RhythmNote => {
    const pool = getPoolForDifficulty(diff);
    const char = pool[Math.floor(Math.random() * pool.length)];
    const lane = CHAR_TO_LANE[char] ?? 4;
    const baseSpeed = diff === 'Easy' ? 92 : diff === 'Medium' ? 124 : 156;
    return {
      id: stateRef.current.nextId++,
      char,
      lane,
      y: initialY,
      speed: baseSpeed + Math.random() * 18,
      announced: false,
    };
  }, []);

  const syncNextHint = useCallback(() => {
    const sorted = [...stateRef.current.notes].sort((a, b) => b.y - a.y);
    const front = sorted[0];
    if (!front) {
      setNextHint(null);
      return;
    }
    const info = getFingerGuideForChar(front.char);
    setNextHint({ char: front.char, finger: info.label, hex: info.hex });
  }, []);

  const startGame = () => {
    const first = spawnNote(difficulty, 60);
    const second = spawnNote(difficulty, -60);
    stateRef.current = {
      notes: [first, second],
      particles: [],
      judges: [],
      laneFlash: new Array(8).fill(0),
      laneError: new Array(8).fill(0),
      nextId: stateRef.current.nextId,
      spawnTimer: 0,
      score: 0,
      lives: 5,
      combo: 0,
      maxCombo: 0,
      hits: 0,
      mistakes: 0,
      lastSpokenNoteId: -1,
      lastTime: performance.now(),
    };
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setCombo(0);
    setAccuracy(100);
    setResult(null);
    setPhase('PLAYING');
    syncNextHint();

    if (voiceCallouts) {
      voiceCoach.speakKeyPrompt(first.char, difficulty === 'Easy', 0);
      stateRef.current.lastSpokenNoteId = first.id;
    }
  };

  useEffect(() => {
    return () => {
      voiceCoach.stop();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && (timeLeft === 0 || lives === 0)) {
      const s = stateRef.current;
      completeGame(s.score, s.hits, s.mistakes, 120 - timeLeft);
    }
  }, [phase, timeLeft, lives, completeGame]);

  const handleLetterInput = useCallback(
    (rawKey: string) => {
      if (phase !== 'PLAYING') return;
      const key = rawKey.toLowerCase();
      if (key.length !== 1 || !/[a-z;]/.test(key)) return;

      const s = stateRef.current;
      // Pick lowest matching note in its column
      const candidates = s.notes
        .filter((n) => n.char === key)
        .sort((a, b) => b.y - a.y);

      const canvasW = 820;
      const laneW = canvasW / 8;

      if (candidates.length > 0) {
        const hitNote = candidates[0];
        const cx = hitNote.lane * laneW + laneW / 2;
        const strikeY = 326;
        const dist = Math.abs(hitNote.y - strikeY);
        const isPerfect = dist <= 52;
        const nextCombo = s.combo + 1;
        const mult = Math.min(4, 1 + Math.floor(nextCombo / 8));
        const pts = (isPerfect ? 60 : 35) * mult;

        s.notes = s.notes.filter((n) => n.id !== hitNote.id);
        s.combo = nextCombo;
        s.maxCombo = Math.max(s.maxCombo, nextCombo);
        s.hits += 1;
        s.score += pts;
        s.laneFlash[hitNote.lane] = 1;

        const laneHex = FINGER_LANES[hitNote.lane].hex;
        for (let i = 0; i < (isPerfect ? 18 : 11); i++) {
          const ang = (Math.PI * 2 * i) / (isPerfect ? 18 : 11) + Math.random() * 0.25;
          const spd = 70 + Math.random() * 140;
          s.particles.push({
            x: cx,
            y: Math.min(strikeY + 12, hitNote.y),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 30,
            alpha: 1,
            radius: isPerfect ? 4.5 : 3.5,
            hex: isPerfect ? '#FBBF24' : laneHex,
          });
        }
        s.judges.push({
          x: cx,
          y: Math.min(300, hitNote.y - 12),
          text: isPerfect ? `PERFECT +${pts}` : `GREAT +${pts}`,
          hex: isPerfect ? '#FBBF24' : '#34D399',
          alpha: 1,
        });

        soundEngine.playPop();
        setScore(s.score);
        setCombo(nextCombo);
        setAccuracy(Math.round((s.hits / Math.max(1, s.hits + s.mistakes)) * 100));
        syncNextHint();

        if (voiceCallouts) {
          if (nextCombo > 0 && nextCombo % 12 === 0) {
            voiceCoach.speak(`${nextCombo} streak!`, { interrupt: true, rate: 1.08 });
          } else {
            const nextFront = [...s.notes].sort((a, b) => b.y - a.y)[0];
            if (nextFront && nextFront.id !== s.lastSpokenNoteId) {
              s.lastSpokenNoteId = nextFront.id;
              voiceCoach.speakKeyPrompt(nextFront.char, false, 360);
            }
          }
        }
      } else {
        // Missed keystroke
        const lane = CHAR_TO_LANE[key] ?? 0;
        s.laneError[lane] = 1;
        s.combo = 0;
        s.mistakes += 1;
        soundEngine.playError();
        setCombo(0);
        setAccuracy(Math.round((s.hits / Math.max(1, s.hits + s.mistakes)) * 100));

        const front = [...s.notes].sort((a, b) => b.y - a.y)[0];
        if (front) {
          s.judges.push({
            x: front.lane * laneW + laneW / 2,
            y: Math.max(50, front.y - 16),
            text: `TRY "${front.char.toUpperCase()}"`,
            hex: '#FB7185',
            alpha: 1,
          });
          if (voiceCallouts) {
            voiceCoach.speakKeyPrompt(front.char, true, 1200);
          }
        }
      }
    },
    [phase, voiceCallouts, syncNextHint]
  );

  // Instant zero-input-box keyboard listener
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.repeat) return;
      const k = e.key;
      if (k.length === 1 && /[a-zA-Z;]/.test(k)) {
        e.preventDefault();
        handleLetterInput(k);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleLetterInput]);

  // 60fps Canvas Loop
  useEffect(() => {
    if (phase !== 'PLAYING' && phase !== 'PAUSED') return;
    let rafId = 0;
    stateRef.current.lastTime = performance.now();

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const s = stateRef.current;
      const dt = Math.min(0.05, (now - s.lastTime) / 1000);
      s.lastTime = now;

      if (phase === 'PLAYING') {
        const spawnEvery = difficulty === 'Easy' ? 1.15 : difficulty === 'Medium' ? 0.85 : 0.68;
        const maxOnScreen = difficulty === 'Easy' ? 4 : difficulty === 'Medium' ? 5 : 6;
        s.spawnTimer += dt;
        if (s.spawnTimer >= spawnEvery && s.notes.length < maxOnScreen) {
          s.spawnTimer = 0;
          const note = spawnNote(difficulty, -24);
          s.notes.push(note);
          syncNextHint();
        }

        let lostLives = 0;
        const kept: RhythmNote[] = [];
        for (const n of s.notes) {
          const ny = n.y + n.speed * dt;
          if (ny > 382) {
            lostLives += 1;
          } else {
            kept.push({ ...n, y: ny });
          }
        }
        s.notes = kept;

        if (lostLives > 0) {
          s.combo = 0;
          s.mistakes += lostLives;
          s.lives = Math.max(0, s.lives - lostLives);
          soundEngine.playError();
          setCombo(0);
          setLives(s.lives);
          setAccuracy(Math.round((s.hits / Math.max(1, s.hits + s.mistakes)) * 100));
          syncNextHint();
        }

        // Speak lowest unannounced note occasionally if nothing was spoken recently
        const front = [...s.notes].sort((a, b) => b.y - a.y)[0];
        if (voiceCallouts && front && front.id !== s.lastSpokenNoteId && front.y > 40) {
          s.lastSpokenNoteId = front.id;
          voiceCoach.speakKeyPrompt(front.char, difficulty === 'Easy', 950);
        }

        for (let i = 0; i < 8; i++) {
          s.laneFlash[i] = Math.max(0, s.laneFlash[i] - dt * 3.8);
          s.laneError[i] = Math.max(0, s.laneError[i] - dt * 3.4);
        }

        s.particles = s.particles
          .map((p) => ({
            ...p,
            x: p.x + p.vx * dt,
            y: p.y + p.vy * dt,
            vy: p.vy + 220 * dt,
            alpha: p.alpha - dt * 2.1,
          }))
          .filter((p) => p.alpha > 0);

        s.judges = s.judges
          .map((j) => ({ ...j, y: j.y - 42 * dt, alpha: j.alpha - dt * 1.35 }))
          .filter((j) => j.alpha > 0);
      }

      // Render Background
      const W = 820;
      const H = 400;
      const laneW = W / 8;
      const strikeY = 326;

      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#090D1C');
      bgGrad.addColorStop(0.75, '#0F172A');
      bgGrad.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Lane tracks
      for (let i = 0; i < 8; i++) {
        const lane = FINGER_LANES[i];
        const x = i * laneW;
        if (s.laneFlash[i] > 0) {
          ctx.fillStyle = `rgba(52, 211, 153, ${s.laneFlash[i] * 0.24})`;
          ctx.fillRect(x, 0, laneW, H);
        } else if (s.laneError[i] > 0) {
          ctx.fillStyle = `rgba(244, 63, 94, ${s.laneError[i] * 0.28})`;
          ctx.fillRect(x, 0, laneW, H);
        } else if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.02)';
          ctx.fillRect(x, 0, laneW, H);
        }

        // Subtle colored top accent
        ctx.fillStyle = lane.hex;
        ctx.fillRect(x + 6, 6, laneW - 12, 3);

        // Divider line
        if (i > 0) {
          ctx.strokeStyle = i === 4 ? 'rgba(255,255,255,0.22)' : 'rgba(148,163,184,0.12)';
          ctx.lineWidth = i === 4 ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, H);
          ctx.stroke();
        }
      }

      // Strike zone bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(0, strikeY - 24, W, 48);
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, strikeY - 24);
      ctx.lineTo(W, strikeY - 24);
      ctx.moveTo(0, strikeY + 24);
      ctx.lineTo(W, strikeY + 24);
      ctx.stroke();

      // Target receptor rings & lane labels
      for (let i = 0; i < 8; i++) {
        const lane = FINGER_LANES[i];
        const cx = i * laneW + laneW / 2;
        ctx.strokeStyle = s.laneFlash[i] > 0 ? '#34D399' : lane.hex;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, strikeY, 21, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(lane.home, cx, strikeY + 4);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.88)';
        ctx.font = '600 10px system-ui, sans-serif';
        ctx.fillText(lane.label, cx, 386);
      }

      // Highlight lowest priority note
      const frontId = [...s.notes].sort((a, b) => b.y - a.y)[0]?.id;

      // Notes
      for (const n of s.notes) {
        const cx = n.lane * laneW + laneW / 2;
        const laneHex = FINGER_LANES[n.lane].hex;
        const isFront = n.id === frontId;

        if (isFront) {
          ctx.save();
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, n.y, 28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const orbGrad = ctx.createRadialGradient(cx - 6, n.y - 8, 4, cx, n.y, 24);
        orbGrad.addColorStop(0, '#FFFFFF');
        orbGrad.addColorStop(0.28, laneHex);
        orbGrad.addColorStop(1, '#0F172A');

        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(cx, n.y, 23, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isFront ? '#FDE047' : 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 20px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.char.toUpperCase(), cx, n.y + 1);
      }
      ctx.textBaseline = 'alphabetic';

      // Particles
      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.hex;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating judges
      for (const j of s.judges) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, j.alpha);
        ctx.fillStyle = j.hex;
        ctx.font = '800 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(j.text, j.x, j.y);
        ctx.restore();
      }

      // Top HUD on Canvas
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(14, 14, 210, 32);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 12px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`COMBO ${s.combo}x · ACC ${Math.round((s.hits / Math.max(1, s.hits + s.mistakes)) * 100)}%`, 24, 34);

      if (phase === 'PAUSED') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 26px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RHYTHM PAUSED', W / 2, H / 2);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [phase, difficulty, spawnNote, syncNextHint, voiceCallouts]);

  return (
    <GameFrame
      title="Keystroke Rhythm Studio"
      subtitle="8-lane finger-guided single-letter rhythm arena with instant keystroke capture and spoken callouts!"
      instructions={[
        'Just press keys directly on your keyboard—no text box needed!',
        'Each vertical lane matches one finger zone and home key color.',
        'Hit glowing orbs right inside the Strike Bar for PERFECT bonus points and streak multipliers.',
      ]}
      phase={phase}
      difficulty={difficulty}
      setDifficulty={setDifficulty}
      score={score}
      lives={lives}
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
      <div className="space-y-3">
        {/* Live Telemetry & Voice Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Keyboard className="h-4 w-4 text-blue-500" />
              Direct Keyboard Capture Active
            </span>
            {nextHint && (
              <span className="font-mono-typing text-slate-900 dark:text-white">
                Target:{' '}
                <strong style={{ color: nextHint.hex }} className="text-sm uppercase">
                  {nextHint.char}
                </strong>{' '}
                · {nextHint.finger}
              </span>
            )}
            <span className="font-mono-typing text-emerald-600 dark:text-emerald-400 tabular-nums">
              {combo}x Streak · {accuracy}% Acc
            </span>
          </div>

          <div className="flex items-center gap-2">
            {nextHint && (
              <button
                type="button"
                onClick={() => voiceCoach.speakKeyPrompt(nextHint.char, true, 0)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Speak Target
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const next = !voiceCallouts;
                setVoiceCallouts(next);
                if (!next) voiceCoach.stop();
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                voiceCallouts
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {voiceCallouts ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              Voice Callouts {voiceCallouts ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        {/* 60fps Canvas Arena */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-lg">
          <canvas
            ref={canvasRef}
            width={820}
            height={400}
            className="w-full h-auto block select-none"
          />
        </div>

        {/* Quick Touch / Click Home-Row Pads for Easy Touch Play */}
        {difficulty === 'Easy' && (
          <div className="grid grid-cols-8 gap-2">
            {FINGER_LANES.map((lane) => (
              <button
                key={lane.home}
                type="button"
                onClick={() => handleLetterInput(lane.home)}
                style={{ borderColor: lane.hex }}
                className="rounded-xl border-2 bg-white dark:bg-slate-900 py-2 text-center hover:brightness-95 active:scale-95 transition"
              >
                <div className="font-mono-typing text-base font-extrabold text-slate-900 dark:text-white">
                  {lane.home}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {lane.label}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </GameFrame>
  );
};

// =============================================================================
// GAME 22: ALPHA PULSE (Precision Single-Letter Reflex & A-Z Mastery Canvas)
// =============================================================================
const QWERTY_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export const AlphaPulseArena: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [streak, setStreak] = useState(0);
  const [wavesCleared, setWavesCleared] = useState(0);
  const [voiceCallouts, setVoiceCallouts] = useState(true);
  const [targetChar, setTargetChar] = useState('f');
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef({
    target: 'f',
    pool: [] as string[],
    mastered: new Set<string>(),
    wrongFlashKey: '',
    wrongFlashTtl: 0,
    successFlashTtl: 0,
    ringTime: 0,
    ringMax: 4.5,
    particles: [] as BurstParticle[],
    bannerText: 'READY!',
    bannerHex: '#38BDF8',
    bannerTtl: 0,
    score: 0,
    hits: 0,
    mistakes: 0,
    streak: 0,
    waves: 0,
    lastTime: 0,
  });

  const buildWavePool = useCallback((diff: Difficulty): string[] => {
    const base =
      diff === 'Easy'
        ? ['a', 's', 'd', 'f', 'j', 'k', 'l']
        : 'abcdefghijklmnopqrstuvwxyz'.split('');
    // Fisher-Yates shuffle
    const arr = [...base];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, []);

  const ringSecondsForDiff = (diff: Difficulty) =>
    diff === 'Easy' ? 6.0 : diff === 'Medium' ? 4.2 : 2.9;

  const completeGame = useCallback(
    (finalScore: number, hitsCount: number, mistakesCount: number, elapsedSec: number) => {
      voiceCoach.stop();
      const total = Math.max(1, hitsCount + mistakesCount);
      const acc = Math.max(0, Math.min(100, Math.round((hitsCount / total) * 100)));
      const wpm = Math.max(6, Math.round(hitsCount / 5 / Math.max(0.25, elapsedSec / 60)));
      const starsEarned = Math.max(10, Math.min(45, Math.round(finalScore / 35)));
      const res: GameResult = {
        gameId,
        score: finalScore,
        wpm,
        accuracy: acc,
        starsEarned,
      };
      setResult(res);
      setPhase('OVER');
      soundEngine.playAchievement();
      voiceCoach.speak(`Alpha Pulse complete! ${hitsCount} letters cleared with ${acc} percent accuracy.`);
      onFinish(res);
    },
    [gameId, onFinish]
  );

  const pickNextTarget = useCallback(
    (diff: Difficulty, speakNow: boolean) => {
      const p = pulseRef.current;
      if (p.pool.length === 0) {
        p.waves += 1;
        p.score += 150;
        p.mastered.clear();
        p.pool = buildWavePool(diff);
        p.bannerText = `WAVE ${p.waves} CLEARED! +150`;
        p.bannerHex = '#FBBF24';
        p.bannerTtl = 1.6;
        setWavesCleared(p.waves);
        setScore(p.score);
        soundEngine.playCoin();
      }
      const next = p.pool.shift() || 'f';
      p.target = next;
      p.ringMax = ringSecondsForDiff(diff);
      p.ringTime = p.ringMax;
      setTargetChar(next);

      if (speakNow) {
        voiceCoach.speakKeyPrompt(next, diff === 'Easy', 260);
      }
    },
    [buildWavePool]
  );

  const startGame = () => {
    const pool = buildWavePool(difficulty);
    const first = pool.shift() || 'f';
    const rMax = ringSecondsForDiff(difficulty);
    pulseRef.current = {
      target: first,
      pool,
      mastered: new Set<string>(),
      wrongFlashKey: '',
      wrongFlashTtl: 0,
      successFlashTtl: 0,
      ringTime: rMax,
      ringMax: rMax,
      particles: [],
      bannerText: difficulty === 'Easy' ? 'HOME ROW FOCUS' : 'A–Z REFLEX SWEEP',
      bannerHex: '#38BDF8',
      bannerTtl: 1.4,
      score: 0,
      hits: 0,
      mistakes: 0,
      streak: 0,
      waves: 0,
      lastTime: performance.now(),
    };
    setTargetChar(first);
    setScore(0);
    setStreak(0);
    setWavesCleared(0);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');

    if (voiceCallouts) {
      voiceCoach.speakKeyPrompt(first, difficulty === 'Easy', 0);
    }
  };

  useEffect(() => {
    return () => {
      voiceCoach.stop();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      const p = pulseRef.current;
      completeGame(p.score, p.hits, p.mistakes, 120);
    }
  }, [phase, timeLeft, completeGame]);

  const handleKeyPress = useCallback(
    (raw: string) => {
      if (phase !== 'PLAYING') return;
      const ch = raw.toLowerCase();
      if (ch.length !== 1 || !/[a-z]/.test(ch)) return;

      const p = pulseRef.current;
      if (ch === p.target) {
        soundEngine.playPop();
        const speedBonus = Math.round((p.ringTime / Math.max(0.1, p.ringMax)) * 30);
        const nextStreak = p.streak + 1;
        const pts = 30 + speedBonus + Math.min(40, nextStreak * 2);

        p.streak = nextStreak;
        p.hits += 1;
        p.score += pts;
        p.mastered.add(ch);
        p.successFlashTtl = 0.35;
        p.bannerText = nextStreak >= 5 ? `${nextStreak}x STREAK! +${pts}` : `CLEAN HIT +${pts}`;
        p.bannerHex = '#34D399';
        p.bannerTtl = 0.85;

        const finger = getFingerGuideForChar(ch);
        for (let i = 0; i < 20; i++) {
          const ang = (Math.PI * 2 * i) / 20;
          const spd = 95 + Math.random() * 145;
          p.particles.push({
            x: 410,
            y: 128,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            alpha: 1,
            radius: 3.5 + Math.random() * 2,
            hex: i % 2 === 0 ? finger.hex : '#FDE047',
          });
        }

        setScore(p.score);
        setStreak(nextStreak);
        pickNextTarget(difficulty, voiceCallouts);
      } else {
        soundEngine.playError();
        p.streak = 0;
        p.mistakes += 1;
        p.wrongFlashKey = ch;
        p.wrongFlashTtl = 0.55;
        p.bannerText = `PRESSED "${ch.toUpperCase()}" · EXPECTED "${p.target.toUpperCase()}"`;
        p.bannerHex = '#FB7185';
        p.bannerTtl = 1.1;
        setStreak(0);

        if (voiceCallouts) {
          voiceCoach.speakKeyPrompt(p.target, true, 1100);
        }
      }
    },
    [phase, difficulty, voiceCallouts, pickNextTarget]
  );

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        e.preventDefault();
        handleKeyPress(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleKeyPress]);

  // 60fps Instrument Canvas
  useEffect(() => {
    if (phase !== 'PLAYING' && phase !== 'PAUSED') return;
    let rafId = 0;
    pulseRef.current.lastTime = performance.now();

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const p = pulseRef.current;
      const dt = Math.min(0.05, (now - p.lastTime) / 1000);
      p.lastTime = now;

      if (phase === 'PLAYING') {
        p.ringTime -= dt;
        if (p.ringTime <= 0) {
          // Gentle timeout miss -> cycle to next key
          p.streak = 0;
          p.mistakes += 1;
          p.bannerText = `TIMED OUT ON "${p.target.toUpperCase()}"`;
          p.bannerHex = '#F59E0B';
          p.bannerTtl = 1.0;
          setStreak(0);
          soundEngine.playError();
          pickNextTarget(difficulty, voiceCallouts);
        }
        p.wrongFlashTtl = Math.max(0, p.wrongFlashTtl - dt);
        p.successFlashTtl = Math.max(0, p.successFlashTtl - dt);
        p.bannerTtl = Math.max(0, p.bannerTtl - dt);
        p.particles = p.particles
          .map((pt) => ({ ...pt, x: pt.x + pt.vx * dt, y: pt.y + pt.vy * dt, alpha: pt.alpha - dt * 1.9 }))
          .filter((pt) => pt.alpha > 0);
      }

      const W = 820;
      const H = 400;
      const cx = W / 2;
      const cy = 128;
      const finger = getFingerGuideForChar(p.target);

      // Background
      const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 460);
      bg.addColorStop(0, '#13203C');
      bg.addColorStop(1, '#070B16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Precision radar rings
      ctx.strokeStyle = 'rgba(148,163,184,0.1)';
      ctx.lineWidth = 1;
      for (const rad of [96, 138, 180]) {
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Left / Right Telemetry sidebars
      const accPct = Math.round((p.hits / Math.max(1, p.hits + p.mistakes)) * 100);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('ACCURACY', 26, 36);
      ctx.fillStyle = '#34D399';
      ctx.font = '800 22px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`${accPct}%`, 26, 62);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('STREAK', 26, 94);
      ctx.fillStyle = '#FBBF24';
      ctx.font = '800 20px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`${p.streak}x`, 26, 118);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('WAVES CLEARED', W - 26, 36);
      ctx.fillStyle = '#38BDF8';
      ctx.font = '800 22px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`${p.waves}`, W - 26, 62);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('FINGER ZONE', W - 26, 94);
      ctx.fillStyle = finger.hex;
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.fillText(finger.label.toUpperCase(), W - 26, 116);

      // Orbital countdown arc
      const pct = Math.max(0, Math.min(1, p.ringTime / Math.max(0.1, p.ringMax)));
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 68, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = p.wrongFlashTtl > 0 ? '#FB7185' : finger.hex;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, 68, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();

      // Core Target Disc
      const coreGrad = ctx.createRadialGradient(cx - 12, cy - 16, 6, cx, cy, 56);
      coreGrad.addColorStop(0, '#FFFFFF');
      coreGrad.addColorStop(0.24, finger.hex);
      coreGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 54, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = p.successFlashTtl > 0 ? '#34D399' : 'rgba(255,255,255,0.75)';
      ctx.lineWidth = p.successFlashTtl > 0 ? 4 : 2;
      ctx.stroke();

      // Target Letter
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 46px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.target.toUpperCase(), cx, cy + 2);
      ctx.textBaseline = 'alphabetic';

      // Finger Callout Pill below Orb
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(cx - 125, 198, 250, 26);
      ctx.strokeStyle = finger.hex;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 125, 198, 250, 26);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(`${finger.label} · Home Key ${finger.homeKey}`, cx, 215);

      // Banner feedback
      if (p.bannerTtl > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.bannerTtl * 1.4);
        ctx.fillStyle = p.bannerHex;
        ctx.font = '800 13px system-ui, sans-serif';
        ctx.fillText(p.bannerText, cx, 36);
        ctx.restore();
      }

      // Particles
      for (const pt of p.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = pt.hex;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Live A-Z QWERTY Mastery Strip at bottom
      const keyW = 48;
      const keyH = 38;
      const gap = 8;
      const rowStartY = 248;

      QWERTY_ROWS.forEach((row, rIdx) => {
        const totalRowW = row.length * keyW + (row.length - 1) * gap;
        const startX = (W - totalRowW) / 2;
        const y = rowStartY + rIdx * (keyH + 8);

        row.forEach((k, kIdx) => {
          const x = startX + kIdx * (keyW + gap);
          const isTarget = k === p.target;
          const isMastered = p.mastered.has(k);
          const isWrong = p.wrongFlashTtl > 0 && k === p.wrongFlashKey;
          const kGuide = getFingerGuideForChar(k);

          ctx.fillStyle = isWrong
            ? '#E11D48'
            : isTarget
              ? kGuide.hex
              : isMastered
                ? 'rgba(16, 185, 129, 0.25)'
                : 'rgba(30, 41, 59, 0.85)';

          ctx.beginPath();
          ctx.roundRect(x, y, keyW, keyH, 8);
          ctx.fill();

          ctx.strokeStyle = isTarget
            ? '#FDE047'
            : isMastered
              ? '#10B981'
              : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = isTarget ? 2.5 : 1.2;
          ctx.stroke();

          ctx.fillStyle = isTarget || isWrong ? '#FFFFFF' : isMastered ? '#6EE7B7' : '#CBD5E1';
          ctx.font = '800 15px ui-monospace, SFMono-Regular, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(k.toUpperCase(), x + keyW / 2, y + keyH / 2 + 1);
          ctx.textBaseline = 'alphabetic';
        });
      });

      if (phase === 'PAUSED') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 26px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ALPHA PULSE PAUSED', cx, H / 2);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [phase, difficulty, voiceCallouts, pickNextTarget]);

  const activeGuide = getFingerGuideForChar(targetChar);

  return (
    <GameFrame
      title="Alpha Pulse: Single-Letter Reflexes"
      subtitle="High-precision single-letter radar with live QWERTY mastery tracking, finger zones, and spoken callouts!"
      instructions={[
        'Strike each highlighted letter directly on your keyboard—no typing box needed.',
        'Watch the live QWERTY strip below light up in emerald as you clear each letter in a wave.',
        'Listen to spoken letter & finger instructions, or toggle Voice Callouts anytime.',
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
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <span className="font-mono-typing text-slate-900 dark:text-white">
              Target:{' '}
              <strong style={{ color: activeGuide.hex }} className="text-sm uppercase">
                {targetChar}
              </strong>{' '}
              · {activeGuide.label}
            </span>
            <span className="font-mono-typing text-amber-600 dark:text-amber-400 tabular-nums">
              {streak}x Streak · {wavesCleared} Waves
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => voiceCoach.speakKeyPrompt(targetChar, true, 0)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Speak Letter
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !voiceCallouts;
                setVoiceCallouts(next);
                if (!next) voiceCoach.stop();
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                voiceCallouts
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {voiceCallouts ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              Voice Callouts {voiceCallouts ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-lg">
          <canvas
            ref={canvasRef}
            width={820}
            height={400}
            className="w-full h-auto block select-none"
          />
        </div>
      </div>
    </GameFrame>
  );
};
