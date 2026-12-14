import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../utils/soundEngine';
import { CommonGameProps, Difficulty, GameFrame, GamePhase, GameResult } from './ArcadeActionGames';

const CANVAS_W = 820;
const CANVAS_H = 400;

const WORD_POOLS: Record<Difficulty, string[]> = {
  Easy: [
    'sky', 'jet', 'sun', 'star', 'fast', 'cook', 'fish', 'wave', 'gear', 'bolt',
    'fire', 'gold', 'road', 'race', 'flag', 'cake', 'pie', 'ship', 'dive', 'king',
  ],
  Medium: [
    'cloud', 'pilot', 'laser', 'burger', 'pizza', 'cheese', 'ocean', 'coral', 'sonar',
    'turbo', 'track', 'knight', 'arrow', 'shield', 'robot', 'spark', 'metal', 'engine',
  ],
  Hard: [
    'squadron', 'afterburn', 'pancakes', 'smoothie', 'submarine', 'treasure', 'speedway',
    'champion', 'fortress', 'catapult', 'assembly', 'hydraulic', 'blueprint', 'velocity',
  ],
};

function randomWord(diff: Difficulty, avoid: Set<string>): string {
  const pool = WORD_POOLS[diff];
  for (let i = 0; i < 12; i++) {
    const candidate = pool[Math.floor(Math.random() * pool.length)];
    if (!avoid.has(candidate)) return candidate;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function setupHiDpiCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWordBadge(
  ctx: CanvasRenderingContext2D,
  word: string,
  typed: string,
  cx: number,
  cy: number,
  bgColor = 'rgba(15, 23, 42, 0.92)',
  borderColor = '#38bdf8'
) {
  ctx.font = 'bold 16px "JetBrains Mono", monospace';
  const textWidth = ctx.measureText(word).width;
  const padX = 12;
  const bw = Math.max(46, textWidth + padX * 2);
  const bh = 28;
  const bx = cx - bw / 2;
  const by = cy - bh / 2;

  const isPrefix = typed.length > 0 && word.startsWith(typed);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  drawRoundedRect(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.lineWidth = isPrefix ? 2.5 : 1.5;
  ctx.strokeStyle = isPrefix ? '#fbbf24' : borderColor;
  ctx.stroke();
  ctx.restore();

  ctx.font = 'bold 16px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const startX = cx - textWidth / 2;
  if (isPrefix) {
    const matched = word.slice(0, typed.length);
    const rest = word.slice(typed.length);
    const matchedW = ctx.measureText(matched).width;
    ctx.fillStyle = '#34d399';
    ctx.fillText(matched, startX, cy + 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(rest, startX + matchedW, cy + 0.5);
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(word, startX, cy + 0.5);
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

// Helper hook so typing works whether the input box is focused or the user clicks/types on the canvas
function useCanvasTypingInput(
  phase: GamePhase,
  inputRef: React.RefObject<HTMLInputElement | null>,
  onProcessInput: (nextVal: string) => void,
  typed: string
) {
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        onProcessInput(typed.slice(0, -1));
      } else if (e.key.length === 1 && /[a-zA-Z0-9-]/.test(e.key)) {
        e.preventDefault();
        onProcessInput(typed + e.key.toLowerCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, inputRef, onProcessInput, typed]);
}

// ============================================================================
// GAME 13: SKY SQUADRON DEFENDER
// ============================================================================
interface Drone {
  id: number;
  word: string;
  x: number;
  y: number;
  speed: number;
  wobbleOffset: number;
  color: string;
}
interface LaserBolt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

export const SkySquadronDefender: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef('');
  const stateRef = useRef({
    jetX: CANVAS_W / 2,
    targetJetX: CANVAS_W / 2,
    drones: [] as Drone[],
    lasers: [] as LaserBolt[],
    particles: [] as Particle[],
    popups: [] as FloatingText[],
    clouds: Array.from({ length: 7 }, (_, i) => ({
      x: (i * 140) % CANVAS_W,
      y: 30 + (i * 55) % 240,
      w: 75 + (i % 3) * 28,
      speed: 0.25 + (i % 3) * 0.15,
    })),
    nextId: 1,
    score: 0,
    lives: 5,
    hits: 0,
    mistakes: 0,
    elapsed: 0,
    finished: false,
  });

  const completeGame = useCallback(() => {
    const st = stateRef.current;
    if (st.finished) return;
    st.finished = true;
    const totalTries = Math.max(1, st.hits + st.mistakes);
    const acc = Math.max(60, Math.min(100, Math.round((st.hits / totalTries) * 100)));
    const wpm = Math.max(10, Math.round((st.hits * 4.5) / 5 / Math.max(0.25, st.elapsed / 60)));
    const res: GameResult = {
      gameId,
      score: st.score,
      wpm,
      accuracy: acc,
      starsEarned: Math.max(8, Math.min(35, Math.round(st.score / 28))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  }, [gameId, onFinish]);

  const spawnDrone = useCallback((diff: Difficulty) => {
    const st = stateRef.current;
    const used = new Set(st.drones.map((d) => d.word));
    const palette = ['#ef4444', '#f97316', '#a855f7', '#ec4899'];
    st.drones.push({
      id: st.nextId++,
      word: randomWord(diff, used),
      x: 85 + Math.random() * (CANVAS_W - 170),
      y: -25,
      speed: (diff === 'Easy' ? 0.48 : diff === 'Medium' ? 0.72 : 0.98) + Math.random() * 0.22,
      wobbleOffset: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
    });
  }, []);

  const startGame = () => {
    stateRef.current = {
      ...stateRef.current,
      jetX: CANVAS_W / 2,
      targetJetX: CANVAS_W / 2,
      drones: [],
      lasers: [],
      particles: [],
      popups: [],
      nextId: 1,
      score: 0,
      lives: 5,
      hits: 0,
      mistakes: 0,
      elapsed: 0,
      finished: false,
    };
    spawnDrone(difficulty);
    spawnDrone(difficulty);
    typedRef.current = '';
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    let raf = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;

      // Update clouds
      for (const c of st.clouds) {
        c.y += c.speed * (dt * 60);
        if (c.y > CANVAS_H + 40) {
          c.y = -40;
          c.x = Math.random() * CANVAS_W;
        }
      }

      // Move jet smoothly
      st.jetX += (st.targetJetX - st.jetX) * Math.min(1, dt * 10);

      // Move drones
      let breachCount = 0;
      st.drones = st.drones.filter((d) => {
        d.y += d.speed * (dt * 60);
        if (d.y > CANVAS_H - 58) {
          breachCount++;
          for (let i = 0; i < 12; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = 1 + Math.random() * 3;
            st.particles.push({
              x: d.x,
              y: CANVAS_H - 55,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp,
              life: 1,
              maxLife: 1,
              color: '#f87171',
              size: 4,
            });
          }
          return false;
        }
        return true;
      });

      if (breachCount > 0) {
        soundEngine.playError();
        st.lives = Math.max(0, st.lives - breachCount);
        setLives(st.lives);
        if (st.lives === 0) {
          completeGame();
          return;
        }
      }

      const maxDrones = difficulty === 'Easy' ? 3 : difficulty === 'Medium' ? 4 : 5;
      if (st.drones.length < maxDrones && Math.random() < 0.03) {
        spawnDrone(difficulty);
      }

      // Update lasers, particles, popups
      st.lasers = st.lasers
        .map((l) => ({ ...l, life: l.life - dt * 4 }))
        .filter((l) => l.life > 0);
      st.particles = st.particles
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt * 60,
          y: p.y + p.vy * dt * 60,
          life: p.life - dt * 2,
        }))
        .filter((p) => p.life > 0);
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - dt * 35, life: p.life - dt * 1.4 }))
        .filter((p) => p.life > 0);

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          // Sky gradient
          const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
          grad.addColorStop(0, '#0f172a');
          grad.addColorStop(0.55, '#1e3a8a');
          grad.addColorStop(1, '#38bdf8');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

          // Distant horizon mountains
          ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.beginPath();
          ctx.moveTo(0, CANVAS_H);
          ctx.lineTo(0, 325);
          ctx.lineTo(130, 275);
          ctx.lineTo(270, 330);
          ctx.lineTo(430, 265);
          ctx.lineTo(610, 320);
          ctx.lineTo(740, 280);
          ctx.lineTo(CANVAS_W, 315);
          ctx.lineTo(CANVAS_W, CANVAS_H);
          ctx.closePath();
          ctx.fill();

          // Fluffy clouds
          ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
          for (const c of st.clouds) {
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.w * 0.25, 0, Math.PI * 2);
            ctx.arc(c.x + c.w * 0.22, c.y - 8, c.w * 0.3, 0, Math.PI * 2);
            ctx.arc(c.x + c.w * 0.48, c.y, c.w * 0.24, 0, Math.PI * 2);
            ctx.fill();
          }

          // Lasers
          for (const l of st.lasers) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, l.life);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(l.x1, l.y1);
            ctx.lineTo(l.x2, l.y2);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(l.x1, l.y1);
            ctx.lineTo(l.x2, l.y2);
            ctx.stroke();
            ctx.restore();
          }

          // Drones
          const timeSec = now / 1000;
          for (const d of st.drones) {
            const dx = d.x + Math.sin(timeSec * 2.5 + d.wobbleOffset) * 14;
            const dy = d.y;

            // Rotor wings
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(dx - 32, dy - 16);
            ctx.lineTo(dx + 32, dy - 16);
            ctx.stroke();

            // Saucer dome
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.ellipse(dx, dy - 8, 22, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = d.color;
            ctx.beginPath();
            ctx.arc(dx, dy - 14, 10, Math.PI, 0);
            ctx.fill();

            // Glowing lights
            ctx.fillStyle = '#fde047';
            for (let lx = -12; lx <= 12; lx += 12) {
              ctx.beginPath();
              ctx.arc(dx + lx, dy - 7, 2.5, 0, Math.PI * 2);
              ctx.fill();
            }

            drawWordBadge(ctx, d.word, typedRef.current, dx, dy + 18, 'rgba(15, 23, 42, 0.92)', d.color);
          }

          // Player Fighter Jet
          const jx = st.jetX;
          const jy = CANVAS_H - 42;
          // Engine afterburner
          const flameH = 14 + Math.sin(timeSec * 30) * 5;
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(jx - 8, jy + 16);
          ctx.lineTo(jx + 8, jy + 16);
          ctx.lineTo(jx, jy + 16 + flameH);
          ctx.closePath();
          ctx.fill();

          // Wings
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(jx, jy - 26);
          ctx.lineTo(jx + 34, jy + 12);
          ctx.lineTo(jx + 10, jy + 16);
          ctx.lineTo(jx - 10, jy + 16);
          ctx.lineTo(jx - 34, jy + 12);
          ctx.closePath();
          ctx.fill();

          // Fuselage stripe & cockpit
          ctx.fillStyle = '#2563eb';
          ctx.beginPath();
          ctx.moveTo(jx, jy - 26);
          ctx.lineTo(jx + 9, jy + 16);
          ctx.lineTo(jx - 9, jy + 16);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.ellipse(jx, jy - 5, 5, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          // Particles
          for (const p of st.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Floating popups
          for (const pop of st.popups) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 16px "Outfit", sans-serif';
            ctx.fillStyle = pop.color;
            ctx.textAlign = 'center';
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, difficulty, spawnDrone, completeGame]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      completeGame();
    }
  }, [phase, timeLeft, completeGame]);

  const processInput = useCallback(
    (val: string) => {
      if (phase !== 'PLAYING') return;
      const clean = val.trim().toLowerCase();
      typedRef.current = clean;
      setTyped(clean);

      const st = stateRef.current;
      // Aim jet at prefix match
      if (clean.length > 0) {
        const prefixTarget = st.drones.find((d) => d.word.startsWith(clean));
        if (prefixTarget) {
          st.targetJetX = prefixTarget.x;
        }
      }

      const match = st.drones.find((d) => d.word === clean);
      if (match) {
        soundEngine.playLaser();
        st.targetJetX = match.x;
        st.lasers.push({
          x1: st.jetX,
          y1: CANVAS_H - 64,
          x2: match.x,
          y2: match.y,
          life: 1,
        });
        for (let i = 0; i < 16; i++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = 1.5 + Math.random() * 3.5;
          st.particles.push({
            x: match.x,
            y: match.y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            life: 1,
            maxLife: 1,
            color: i % 2 === 0 ? '#fbbf24' : '#38bdf8',
            size: 3 + Math.random() * 3,
          });
        }
        const pts = match.word.length * 25;
        st.popups.push({ x: match.x, y: match.y - 18, text: `+${pts}`, life: 1, color: '#fde047' });
        st.drones = st.drones.filter((d) => d.id !== match.id);
        st.score += pts;
        st.hits += 1;
        setScore(st.score);
        typedRef.current = '';
        setTyped('');
        spawnDrone(difficulty);
      } else if (clean.length > 0 && !st.drones.some((d) => d.word.startsWith(clean))) {
        st.mistakes += 1;
      }
    },
    [phase, difficulty, spawnDrone]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Sky Squadron Defender"
      subtitle="Pilot Mixel’s fighter jet through high-altitude clouds and blast enemy drones by typing their sky codes!"
      instructions={[
        'Enemy saucer drones descend over the mountain horizon.',
        'Start typing a drone’s word to lock your fighter jet onto its path.',
        'Finish typing the word to fire twin plasma lasers and score bonus points!',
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
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 cursor-text"
      >
        <canvas
          ref={canvasRef}
          className="block w-full h-auto aspect-[820/400]"
        />
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              Flight Paused
            </p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => processInput(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type drone word to lock & fire..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// ============================================================================
// GAME 14: MIXEL KITCHEN CHEF
// ============================================================================
interface FoodOrder {
  id: number;
  slot: number;
  dish: 'burger' | 'pizza' | 'taco' | 'pancake' | 'smoothie';
  word: string;
  patience: number; // 0..100
  customerColor: string;
}

export const MixelKitchenChef: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef('');
  const stateRef = useRef({
    orders: [] as FoodOrder[],
    steam: [] as Particle[],
    popups: [] as FloatingText[],
    nextId: 1,
    score: 0,
    lives: 5,
    served: 0,
    elapsed: 0,
    finished: false,
  });

  const completeGame = useCallback(() => {
    const st = stateRef.current;
    if (st.finished) return;
    st.finished = true;
    const wpm = Math.max(10, Math.round((st.served * 4.5) / 5 / Math.max(0.25, st.elapsed / 60)));
    const res: GameResult = {
      gameId,
      score: st.score,
      wpm,
      accuracy: Math.min(100, 88 + Math.min(12, st.served)),
      starsEarned: Math.max(8, Math.min(35, Math.round(st.score / 30))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  }, [gameId, onFinish]);

  const spawnOrder = useCallback((diff: Difficulty, forceSlot?: number) => {
    const st = stateRef.current;
    const takenSlots = new Set(st.orders.map((o) => o.slot));
    const freeSlots = [0, 1, 2, 3].filter((s) => !takenSlots.has(s));
    if (freeSlots.length === 0) return;
    const slot = forceSlot ?? freeSlots[Math.floor(Math.random() * freeSlots.length)];
    const dishes: FoodOrder['dish'][] = ['burger', 'pizza', 'taco', 'pancake', 'smoothie'];
    const colors = ['#2563eb', '#059669', '#d97706', '#9333ea', '#e11d48'];
    const used = new Set(st.orders.map((o) => o.word));
    st.orders.push({
      id: st.nextId++,
      slot,
      dish: dishes[Math.floor(Math.random() * dishes.length)],
      word: randomWord(diff, used),
      patience: 100,
      customerColor: colors[Math.floor(Math.random() * colors.length)],
    });
  }, []);

  const startGame = () => {
    stateRef.current = {
      orders: [],
      steam: [],
      popups: [],
      nextId: 1,
      score: 0,
      lives: 5,
      served: 0,
      elapsed: 0,
      finished: false,
    };
    spawnOrder(difficulty, 0);
    spawnOrder(difficulty, 2);
    typedRef.current = '';
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    let raf = 0;
    let lastTs = performance.now();

    const drawDish = (ctx: CanvasRenderingContext2D, dish: FoodOrder['dish'], x: number, y: number) => {
      // Plate
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(x, y + 10, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (dish === 'burger') {
        ctx.fillStyle = '#d97706';
        drawRoundedRect(ctx, x - 20, y - 4, 40, 10, 5);
        ctx.fill();
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x - 22, y - 8, 44, 5);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x - 20, y - 13, 40, 6);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(x, y - 13, 20, Math.PI, 0);
        ctx.fill();
      } else if (dish === 'pizza') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(x - 20, y + 5);
        ctx.lineTo(x + 22, y - 18);
        ctx.lineTo(x + 12, y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(x + 3, y - 4, 4, 0, Math.PI * 2);
        ctx.arc(x + 11, y - 9, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (dish === 'taco') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(x, y + 4, 22, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x - 16, y - 6, 32, 5);
      } else if (dish === 'pancake') {
        for (let py = 0; py < 3; py++) {
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.ellipse(x, y + 2 - py * 6, 20, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x - 5, y - 16, 10, 5);
      } else {
        ctx.fillStyle = '#ec4899';
        drawRoundedRect(ctx, x - 12, y - 22, 24, 28, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 13, y - 25, 26, 5);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 4, y - 24);
        ctx.lineTo(x + 12, y - 36);
        ctx.stroke();
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;

      const drainRate = difficulty === 'Easy' ? 4.5 : difficulty === 'Medium' ? 6.8 : 9.2;
      let expired = 0;
      st.orders = st.orders.filter((o) => {
        o.patience -= drainRate * dt;
        if (o.patience <= 0) {
          expired++;
          return false;
        }
        return true;
      });

      if (expired > 0) {
        soundEngine.playError();
        st.lives = Math.max(0, st.lives - expired);
        setLives(st.lives);
        if (st.lives === 0) {
          completeGame();
          return;
        }
      }

      if (st.orders.length < 3 && Math.random() < 0.03) {
        spawnOrder(difficulty);
      }

      // Ambient steam
      if (Math.random() < 0.18) {
        st.steam.push({
          x: 120 + Math.random() * 580,
          y: 295,
          vx: (Math.random() - 0.5) * 0.4,
          vy: -0.7 - Math.random() * 0.5,
          life: 1,
          maxLife: 1,
          color: 'rgba(255,255,255,0.45)',
          size: 4 + Math.random() * 5,
        });
      }

      st.steam = st.steam
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt * 60,
          y: p.y + p.vy * dt * 60,
          life: p.life - dt * 1.1,
        }))
        .filter((p) => p.life > 0);
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - dt * 35, life: p.life - dt * 1.3 }))
        .filter((p) => p.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          // Warm diner wall
          const wallGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
          wallGrad.addColorStop(0, '#fffbeb');
          wallGrad.addColorStop(1, '#fef3c7');
          ctx.fillStyle = wallGrad;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

          // Diner tile lines
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.14)';
          ctx.lineWidth = 1;
          for (let tx = 0; tx < CANVAS_W; tx += 48) {
            ctx.beginPath();
            ctx.moveTo(tx, 0);
            ctx.lineTo(tx, 260);
            ctx.stroke();
          }
          for (let ty = 48; ty < 260; ty += 48) {
            ctx.beginPath();
            ctx.moveTo(0, ty);
            ctx.lineTo(CANVAS_W, ty);
            ctx.stroke();
          }

          // Top order rail
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(0, 18, CANVAS_W, 8);

          // Diner counter
          ctx.fillStyle = '#78350f';
          ctx.fillRect(0, 265, CANVAS_W, 135);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(0, 255, CANVAS_W, 18);

          // Sizzling Grill Zone on counter
          ctx.fillStyle = '#334155';
          drawRoundedRect(ctx, 60, 295, CANVAS_W - 120, 75, 12);
          ctx.fill();
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Customers & Dishes in 4 counter slots
          for (const o of st.orders) {
            const cx = 115 + o.slot * 195;

            // Customer character
            ctx.fillStyle = o.customerColor;
            ctx.beginPath();
            ctx.arc(cx, 195, 34, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(cx, 145, 24, 0, Math.PI * 2);
            ctx.fill();
            // Eyes & smile
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.arc(cx - 8, 142, 3, 0, Math.PI * 2);
            ctx.arc(cx + 8, 142, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx, 148, 8, 0.1 * Math.PI, 0.9 * Math.PI);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#1e293b';
            ctx.stroke();

            // Order Ticket hanging from rail
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, cx - 54, 28, 108, 60, 8);
            ctx.fill();
            ctx.strokeStyle = o.patience > 35 ? '#cbd5e1' : '#ef4444';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Patience bar inside ticket
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(cx - 42, 74, 84, 6);
            ctx.fillStyle = o.patience > 45 ? '#10b981' : o.patience > 25 ? '#f59e0b' : '#ef4444';
            ctx.fillRect(cx - 42, 74, Math.max(0, (o.patience / 100) * 84), 6);

            drawWordBadge(ctx, o.word, typedRef.current, cx, 50, '#0f172a', o.customerColor);
            drawDish(ctx, o.dish, cx, 242);
          }

          // Steam particles
          for (const p of st.steam) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life * 0.6);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Popups
          for (const pop of st.popups) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 17px "Outfit", sans-serif';
            ctx.fillStyle = pop.color;
            ctx.textAlign = 'center';
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, difficulty, spawnOrder, completeGame]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      completeGame();
    }
  }, [phase, timeLeft, completeGame]);

  const processInput = useCallback(
    (val: string) => {
      if (phase !== 'PLAYING') return;
      const clean = val.trim().toLowerCase();
      typedRef.current = clean;
      setTyped(clean);

      const st = stateRef.current;
      const match = st.orders.find((o) => o.word === clean);
      if (match) {
        soundEngine.playCoin();
        const cx = 115 + match.slot * 195;
        for (let i = 0; i < 14; i++) {
          st.steam.push({
            x: cx + (Math.random() - 0.5) * 35,
            y: 220,
            vx: (Math.random() - 0.5) * 1.5,
            vy: -1.2 - Math.random(),
            life: 1,
            maxLife: 1,
            color: i % 2 === 0 ? '#fbbf24' : '#34d399',
            size: 5,
          });
        }
        const pts = match.word.length * 25 + Math.round(match.patience * 0.5);
        st.popups.push({ x: cx, y: 120, text: `Served! +${pts}`, life: 1, color: '#059669' });
        st.orders = st.orders.filter((o) => o.id !== match.id);
        st.score += pts;
        st.served += 1;
        setScore(st.score);
        typedRef.current = '';
        setTyped('');
        spawnOrder(difficulty);
      }
    },
    [phase, difficulty, spawnOrder]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Mixel Kitchen Chef"
      subtitle="Cook sizzling diner dishes and serve hungry customers before their order tickets expire!"
      instructions={[
        'Check the hanging food tickets above each diner customer.',
        'Type the word on any ticket to cook and slide the plate across the counter.',
        'Faster service earns extra speed bonus points!',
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
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-amber-50 cursor-text"
      >
        <canvas ref={canvasRef} className="block w-full h-auto aspect-[820/400]" />
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              Kitchen Paused
            </p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => processInput(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type order word to cook & serve..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// ============================================================================
// GAME 15: OCEAN SUBMARINE EXPLORER
// ============================================================================
interface SeaTarget {
  id: number;
  kind: 'fish' | 'chest' | 'jelly';
  word: string;
  x: number;
  y: number;
  speed: number;
  color: string;
}

export const OceanSubmarineExplorer: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef('');
  const stateRef = useRef({
    subY: 200,
    targetSubY: 200,
    targets: [] as SeaTarget[],
    sonarRings: [] as Array<{ x: number; y: number; r: number; life: number }>,
    bubbles: Array.from({ length: 18 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      r: 2 + Math.random() * 5,
      vy: 0.4 + Math.random() * 0.7,
    })),
    popups: [] as FloatingText[],
    nextId: 1,
    score: 0,
    lives: 5,
    scanned: 0,
    elapsed: 0,
    finished: false,
  });

  const completeGame = useCallback(() => {
    const st = stateRef.current;
    if (st.finished) return;
    st.finished = true;
    const wpm = Math.max(10, Math.round((st.scanned * 4.5) / 5 / Math.max(0.25, st.elapsed / 60)));
    const res: GameResult = {
      gameId,
      score: st.score,
      wpm,
      accuracy: Math.min(100, 88 + Math.min(12, st.scanned)),
      starsEarned: Math.max(8, Math.min(35, Math.round(st.score / 28))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  }, [gameId, onFinish]);

  const spawnSeaTarget = useCallback((diff: Difficulty) => {
    const st = stateRef.current;
    const used = new Set(st.targets.map((t) => t.word));
    const kinds: SeaTarget['kind'][] = ['fish', 'jelly', 'chest'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const colors = ['#fb923c', '#f472b6', '#34d399', '#fbbf24'];
    st.targets.push({
      id: st.nextId++,
      kind,
      word: randomWord(diff, used),
      x: CANVAS_W + 40,
      y: 75 + Math.random() * (CANVAS_H - 165),
      speed: (diff === 'Easy' ? 0.65 : diff === 'Medium' ? 0.95 : 1.28) + Math.random() * 0.35,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }, []);

  const startGame = () => {
    stateRef.current = {
      ...stateRef.current,
      subY: 200,
      targetSubY: 200,
      targets: [],
      sonarRings: [],
      popups: [],
      nextId: 1,
      score: 0,
      lives: 5,
      scanned: 0,
      elapsed: 0,
      finished: false,
    };
    spawnSeaTarget(difficulty);
    spawnSeaTarget(difficulty);
    typedRef.current = '';
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    let raf = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;

      st.subY += (st.targetSubY - st.subY) * Math.min(1, dt * 7);

      let missed = 0;
      st.targets = st.targets.filter((t) => {
        t.x -= t.speed * (dt * 60);
        if (t.x < 75) {
          missed++;
          return false;
        }
        return true;
      });
      if (missed > 0) {
        soundEngine.playError();
        st.lives = Math.max(0, st.lives - missed);
        setLives(st.lives);
        if (st.lives === 0) {
          completeGame();
          return;
        }
      }

      if (st.targets.length < 4 && Math.random() < 0.03) {
        spawnSeaTarget(difficulty);
      }

      for (const b of st.bubbles) {
        b.y -= b.vy * (dt * 60);
        if (b.y < -10) {
          b.y = CANVAS_H - 25;
          b.x = Math.random() * CANVAS_W;
        }
      }

      st.sonarRings = st.sonarRings
        .map((r) => ({ ...r, r: r.r + dt * 240, life: r.life - dt * 1.6 }))
        .filter((r) => r.life > 0);
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - dt * 32, life: p.life - dt * 1.4 }))
        .filter((p) => p.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          const seaGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
          seaGrad.addColorStop(0, '#0284c7');
          seaGrad.addColorStop(0.55, '#0369a1');
          seaGrad.addColorStop(1, '#0f172a');
          ctx.fillStyle = seaGrad;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

          // Sunbeam rays
          ctx.fillStyle = 'rgba(186, 230, 253, 0.09)';
          for (let sx = 60; sx < CANVAS_W; sx += 180) {
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx + 75, 0);
            ctx.lineTo(sx + 165, CANVAS_H);
            ctx.lineTo(sx + 40, CANVAS_H);
            ctx.closePath();
            ctx.fill();
          }

          // Sandy sea floor & swaying kelp
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(0, CANVAS_H - 28, CANVAS_W, 28);
          const timeSec = now / 1000;
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 6;
          for (let kx = 50; kx < CANVAS_W; kx += 130) {
            ctx.beginPath();
            ctx.moveTo(kx, CANVAS_H - 24);
            ctx.quadraticCurveTo(
              kx + Math.sin(timeSec * 2 + kx) * 16,
              CANVAS_H - 65,
              kx + Math.cos(timeSec * 2 + kx) * 12,
              CANVAS_H - 105
            );
            ctx.stroke();
          }

          // Bubbles
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
          ctx.lineWidth = 1.5;
          for (const b of st.bubbles) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Sonar rings
          for (const sr of st.sonarRings) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, sr.life);
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Mixel Yellow Submarine
          const sy = st.subY;
          // Propeller
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(34, sy - 4, 14, 8);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(32, sy - 14 + Math.sin(timeSec * 25) * 4, 5, 28);
          // Periscope
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(85, sy - 18);
          ctx.lineTo(85, sy - 34);
          ctx.lineTo(98, sy - 34);
          ctx.stroke();
          // Hull
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.ellipse(85, sy, 42, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Portholes
          ctx.fillStyle = '#38bdf8';
          for (const px of [72, 95]) {
            ctx.beginPath();
            ctx.arc(px, sy, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Targets
          for (const t of st.targets) {
            const ty = t.y + Math.sin(timeSec * 3 + t.id) * 6;
            if (t.kind === 'fish') {
              ctx.fillStyle = t.color;
              ctx.beginPath();
              ctx.ellipse(t.x, ty, 22, 13, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(t.x + 20, ty);
              ctx.lineTo(t.x + 34, ty - 11);
              ctx.lineTo(t.x + 34, ty + 11);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#0f172a';
              ctx.beginPath();
              ctx.arc(t.x - 10, ty - 3, 2.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (t.kind === 'jelly') {
              ctx.fillStyle = '#f472b6';
              ctx.beginPath();
              ctx.arc(t.x, ty - 4, 18, Math.PI, 0);
              ctx.fill();
              ctx.strokeStyle = '#fbcfe8';
              ctx.lineWidth = 2;
              for (let lx = -10; lx <= 10; lx += 7) {
                ctx.beginPath();
                ctx.moveTo(t.x + lx, ty - 4);
                ctx.lineTo(t.x + lx + Math.sin(timeSec * 5 + lx) * 4, ty + 14);
                ctx.stroke();
              }
            } else {
              // Sunken chest
              ctx.fillStyle = '#b45309';
              drawRoundedRect(ctx, t.x - 20, ty - 12, 40, 24, 5);
              ctx.fill();
              ctx.fillStyle = '#fbbf24';
              ctx.fillRect(t.x - 20, ty - 2, 40, 5);
            }
            drawWordBadge(ctx, t.word, typedRef.current, t.x, ty + 28, 'rgba(15, 23, 42, 0.9)', '#38bdf8');
          }

          for (const pop of st.popups) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 16px "Outfit", sans-serif';
            ctx.fillStyle = pop.color;
            ctx.textAlign = 'center';
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, difficulty, spawnSeaTarget, completeGame]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      completeGame();
    }
  }, [phase, timeLeft, completeGame]);

  const processInput = useCallback(
    (val: string) => {
      if (phase !== 'PLAYING') return;
      const clean = val.trim().toLowerCase();
      typedRef.current = clean;
      setTyped(clean);

      const st = stateRef.current;
      if (clean.length > 0) {
        const prefixMatch = st.targets.find((t) => t.word.startsWith(clean));
        if (prefixMatch) st.targetSubY = prefixMatch.y;
      }

      const match = st.targets.find((t) => t.word === clean);
      if (match) {
        soundEngine.playPop();
        st.targetSubY = match.y;
        st.sonarRings.push({ x: 115, y: st.subY, r: 12, life: 1 });
        st.sonarRings.push({ x: match.x, y: match.y, r: 8, life: 1 });
        const pts = match.word.length * 25 + (match.kind === 'chest' ? 30 : 0);
        st.popups.push({ x: match.x, y: match.y - 16, text: `+${pts}`, life: 1, color: '#67e8f9' });
        st.targets = st.targets.filter((t) => t.id !== match.id);
        st.score += pts;
        st.scanned += 1;
        setScore(st.score);
        typedRef.current = '';
        setTyped('');
        spawnSeaTarget(difficulty);
      }
    },
    [phase, difficulty, spawnSeaTarget]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Ocean Submarine Explorer"
      subtitle="Guide Mixel’s yellow submarine through coral reefs and pulse sonar on sea creatures & treasure!"
      instructions={[
        'Ocean creatures and treasure chests drift past your submarine.',
        'Type each creature’s word to steer your submarine and fire a sonar wave.',
        'Unlock sunken treasure chests for extra discovery points!',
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
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-sky-950 cursor-text"
      >
        <canvas ref={canvasRef} className="block w-full h-auto aspect-[820/400]" />
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              Dive Paused
            </p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => processInput(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type sea word to pulse sonar..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// ============================================================================
// GAME 16: GRAND PRIX HIGHWAY (PSEUDO-3D PERSPECTIVE RACER)
// ============================================================================
export const GrandPrixHighway: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef('');
  const stateRef = useRef({
    roadScroll: 0,
    speedKmh: 95,
    boostTimer: 0,
    currentWord: 'turbo',
    wordsCleared: 0,
    distanceM: 0,
    score: 0,
    elapsed: 0,
    carLaneOffset: 0,
    rivalZ: 0.2,
    rivalLane: -0.45,
    finished: false,
  });

  const completeGame = useCallback(() => {
    const st = stateRef.current;
    if (st.finished) return;
    st.finished = true;
    const wpm = Math.max(12, Math.round((st.wordsCleared * 4.8) / 5 / Math.max(0.25, st.elapsed / 60)));
    const res: GameResult = {
      gameId,
      score: st.score,
      wpm,
      accuracy: 95,
      starsEarned: Math.max(10, Math.min(35, Math.round(st.score / 32))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  }, [gameId, onFinish]);

  const startGame = () => {
    stateRef.current = {
      roadScroll: 0,
      speedKmh: difficulty === 'Easy' ? 85 : difficulty === 'Medium' ? 110 : 135,
      boostTimer: 0,
      currentWord: randomWord(difficulty, new Set()),
      wordsCleared: 0,
      distanceM: 0,
      score: 0,
      elapsed: 0,
      carLaneOffset: 0,
      rivalZ: 0.2,
      rivalLane: -0.45,
      finished: false,
    };
    typedRef.current = '';
    setTyped('');
    setScore(0);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    let raf = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;

      const baseSpeed = difficulty === 'Easy' ? 85 : difficulty === 'Medium' ? 110 : 135;
      if (st.boostTimer > 0) {
        st.boostTimer = Math.max(0, st.boostTimer - dt);
        st.speedKmh += (baseSpeed + 115 - st.speedKmh) * dt * 6;
      } else {
        st.speedKmh += (baseSpeed - st.speedKmh) * dt * 2.5;
      }

      st.roadScroll = (st.roadScroll + (st.speedKmh / 60) * dt * 3.5) % 1;
      st.distanceM += Math.round(st.speedKmh * 0.27 * dt * 10);
      st.rivalZ += (st.speedKmh > 140 ? 0.55 : 0.15) * dt;
      if (st.rivalZ > 1.2) {
        st.rivalZ = 0.08;
        st.rivalLane = st.rivalLane < 0 ? 0.48 : -0.48;
      }
      st.carLaneOffset = Math.sin(now / 600) * 8;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          const horizonY = 148;
          // Sky
          const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
          sky.addColorStop(0, '#0284c7');
          sky.addColorStop(1, '#bae6fd');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, CANVAS_W, horizonY);

          // Mountains
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(0, horizonY);
          ctx.lineTo(140, 88);
          ctx.lineTo(290, horizonY);
          ctx.lineTo(440, 74);
          ctx.lineTo(630, horizonY);
          ctx.lineTo(750, 96);
          ctx.lineTo(CANVAS_W, horizonY);
          ctx.closePath();
          ctx.fill();

          // Grass bands for pseudo-3D motion
          const strips = 24;
          for (let i = 0; i < strips; i++) {
            const t1 = Math.pow(i / strips, 1.8);
            const t2 = Math.pow((i + 1) / strips, 1.8);
            const y1 = horizonY + t1 * (CANVAS_H - horizonY);
            const y2 = horizonY + t2 * (CANVAS_H - horizonY);
            const stripeAlt = Math.floor(i + st.roadScroll * 6) % 2 === 0;

            // Grass
            ctx.fillStyle = stripeAlt ? '#16a34a' : '#15803d';
            ctx.fillRect(0, y1, CANVAS_W, y2 - y1 + 1);

            // Road width at t1 & t2
            const rw1 = 60 + t1 * 620;
            const rw2 = 60 + t2 * 620;
            const cx = CANVAS_W / 2;

            // Red/white rumble curbs
            ctx.fillStyle = stripeAlt ? '#ef4444' : '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(cx - rw1 * 0.56, y1);
            ctx.lineTo(cx + rw1 * 0.56, y1);
            ctx.lineTo(cx + rw2 * 0.56, y2 + 1);
            ctx.lineTo(cx - rw2 * 0.56, y2 + 1);
            ctx.closePath();
            ctx.fill();

            // Asphalt road
            ctx.fillStyle = stripeAlt ? '#334155' : '#1e293b';
            ctx.beginPath();
            ctx.moveTo(cx - rw1 * 0.5, y1);
            ctx.lineTo(cx + rw1 * 0.5, y1);
            ctx.lineTo(cx + rw2 * 0.5, y2 + 1);
            ctx.lineTo(cx - rw2 * 0.5, y2 + 1);
            ctx.closePath();
            ctx.fill();

            // Center dashed divider
            if (stripeAlt) {
              ctx.fillStyle = '#fde047';
              ctx.fillRect(cx - 3 - t1 * 4, y1, 6 + t1 * 8, y2 - y1 + 1);
            }

            // Roadside trees on every 4th strip
            if (i % 4 === 1) {
              const treeScale = 0.25 + t1 * 1.15;
              for (const side of [-1, 1]) {
                const tx = cx + side * (rw1 * 0.72 + 30);
                ctx.fillStyle = '#78350f';
                ctx.fillRect(tx - 4 * treeScale, y1 - 24 * treeScale, 8 * treeScale, 24 * treeScale);
                ctx.fillStyle = '#14532d';
                ctx.beginPath();
                ctx.arc(tx, y1 - 30 * treeScale, 18 * treeScale, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // Rival car in perspective
          if (st.rivalZ <= 1) {
            const rt = Math.pow(st.rivalZ, 1.5);
            const ry = horizonY + rt * (CANVAS_H - horizonY - 25);
            const rw = 60 + rt * 560;
            const rx = CANVAS_W / 2 + st.rivalLane * rw * 0.35;
            const sc = 0.25 + rt * 0.85;
            ctx.fillStyle = '#f97316';
            drawRoundedRect(ctx, rx - 34 * sc, ry - 20 * sc, 68 * sc, 28 * sc, 8 * sc);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(rx - 22 * sc, ry - 28 * sc, 44 * sc, 12 * sc);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(rx - 28 * sc, ry - 8 * sc, 12 * sc, 6 * sc);
            ctx.fillRect(rx + 16 * sc, ry - 8 * sc, 12 * sc, 6 * sc);
          }

          // Player GT Racer at bottom center
          const px = CANVAS_W / 2 + st.carLaneOffset;
          const py = CANVAS_H - 52;
          // Exhaust turbo flames
          if (st.boostTimer > 0) {
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(px - 26, py + 24, 10 + Math.random() * 6, 0, Math.PI * 2);
            ctx.arc(px + 26, py + 24, 10 + Math.random() * 6, 0, Math.PI * 2);
            ctx.fill();
          }
          // Shadow & Tires
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.beginPath();
          ctx.ellipse(px, py + 22, 68, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px - 56, py - 2, 18, 24);
          ctx.fillRect(px + 38, py - 2, 18, 24);
          // Car body
          ctx.fillStyle = '#2563eb';
          drawRoundedRect(ctx, px - 48, py - 18, 96, 36, 12);
          ctx.fill();
          ctx.fillStyle = '#1d4ed8';
          drawRoundedRect(ctx, px - 32, py - 34, 64, 20, 8);
          ctx.fill();
          // Rear spoiler & glowing taillights
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px - 44, py - 24, 88, 6);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(px - 40, py - 8, 18, 8);
          ctx.fillRect(px + 22, py - 8, 18, 8);

          // Speedometer HUD card inside canvas
          drawRoundedRect(ctx, 18, 16, 150, 56, 12);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fill();
          ctx.font = 'bold 22px "JetBrains Mono", monospace';
          ctx.fillStyle = st.boostTimer > 0 ? '#38bdf8' : '#ffffff';
          ctx.textAlign = 'left';
          ctx.fillText(`${Math.round(st.speedKmh)} km/h`, 32, 46);
          ctx.font = '11px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(st.boostTimer > 0 ? 'TURBO BOOST!' : 'CRUISING', 32, 63);

          // Floating prompt signboard over road
          drawWordBadge(
            ctx,
            st.currentWord,
            typedRef.current,
            CANVAS_W / 2,
            105,
            'rgba(15, 23, 42, 0.94)',
            st.boostTimer > 0 ? '#38bdf8' : '#fbbf24'
          );
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, difficulty]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      completeGame();
    }
  }, [phase, timeLeft, completeGame]);

  const processInput = useCallback(
    (val: string) => {
      if (phase !== 'PLAYING') return;
      const clean = val.trim().toLowerCase();
      typedRef.current = clean;
      setTyped(clean);

      const st = stateRef.current;
      if (clean === st.currentWord) {
        soundEngine.playCoin();
        st.boostTimer = 1.6;
        const pts = st.currentWord.length * 30;
        st.score += pts;
        st.wordsCleared += 1;
        setScore(st.score);
        st.currentWord = randomWord(difficulty, new Set([st.currentWord]));
        typedRef.current = '';
        setTyped('');
      }
    },
    [phase, difficulty]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Grand Prix Highway"
      subtitle="Shift into turbo speed along a 3D perspective highway! Type road prompts cleanly to overtake rivals."
      instructions={[
        'Watch the glowing signboard word floating above the highway.',
        'Type each word cleanly to trigger blue flame Turbo Boost and pass rival racers!',
        'Chain boosts quickly to rack up a championship highway score.',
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
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 cursor-text"
      >
        <canvas ref={canvasRef} className="block w-full h-auto aspect-[820/400]" />
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              Race Paused
            </p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => processInput(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type highway boost word..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// ============================================================================
// GAME 17: CASTLE ARCHERS DEFENSE
// ============================================================================
interface Invader {
  id: number;
  word: string;
  x: number;
  y: number;
  speed: number;
  armored: boolean;
}
interface ArrowShot {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number;
}

export const CastleArchersDefense: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef('');
  const stateRef = useRef({
    invaders: [] as Invader[],
    arrows: [] as ArrowShot[],
    particles: [] as Particle[],
    popups: [] as FloatingText[],
    nextId: 1,
    score: 0,
    lives: 5,
    defeated: 0,
    elapsed: 0,
    finished: false,
  });

  const completeGame = useCallback(() => {
    const st = stateRef.current;
    if (st.finished) return;
    st.finished = true;
    const wpm = Math.max(10, Math.round((st.defeated * 4.5) / 5 / Math.max(0.25, st.elapsed / 60)));
    const res: GameResult = {
      gameId,
      score: st.score,
      wpm,
      accuracy: Math.min(100, 88 + Math.min(12, st.defeated)),
      starsEarned: Math.max(8, Math.min(35, Math.round(st.score / 28))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  }, [gameId, onFinish]);

  const spawnInvader = useCallback((diff: Difficulty) => {
    const st = stateRef.current;
    const used = new Set(st.invaders.map((v) => v.word));
    st.invaders.push({
      id: st.nextId++,
      word: randomWord(diff, used),
      x: CANVAS_W + 30,
      y: 265 + Math.random() * 82,
      speed: (diff === 'Easy' ? 0.52 : diff === 'Medium' ? 0.78 : 1.05) + Math.random() * 0.2,
      armored: Math.random() > 0.5,
    });
  }, []);

  const startGame = () => {
    stateRef.current = {
      invaders: [],
      arrows: [],
      particles: [],
      popups: [],
      nextId: 1,
      score: 0,
      lives: 5,
      defeated: 0,
      elapsed: 0,
      finished: false,
    };
    spawnInvader(difficulty);
    spawnInvader(difficulty);
    typedRef.current = '';
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    let raf = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;

      let gateHits = 0;
      st.invaders = st.invaders.filter((v) => {
        v.x -= v.speed * (dt * 60);
        if (v.x < 135) {
          gateHits++;
          return false;
        }
        return true;
      });
      if (gateHits > 0) {
        soundEngine.playError();
        st.lives = Math.max(0, st.lives - gateHits);
        setLives(st.lives);
        if (st.lives === 0) {
          completeGame();
          return;
        }
      }

      if (st.invaders.length < 4 && Math.random() < 0.028) {
        spawnInvader(difficulty);
      }

      st.arrows = st.arrows
        .map((a) => ({ ...a, progress: a.progress + dt * 5 }))
        .filter((a) => a.progress <= 1);
      st.particles = st.particles
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt * 60,
          y: p.y + p.vy * dt * 60,
          life: p.life - dt * 2,
        }))
        .filter((p) => p.life > 0);
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - dt * 30, life: p.life - dt * 1.3 }))
        .filter((p) => p.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          // Sunset sky
          const sky = ctx.createLinearGradient(0, 0, 0, 260);
          sky.addColorStop(0, '#4c1d95');
          sky.addColorStop(0.6, '#ea580c');
          sky.addColorStop(1, '#fde047');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, CANVAS_W, 260);

          // Sun
          ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.beginPath();
          ctx.arc(650, 145, 42, 0, Math.PI * 2);
          ctx.fill();

          // Rolling hills & grassy field
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.ellipse(240, 270, 320, 60, 0, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#166534';
          ctx.fillRect(0, 245, CANVAS_W, 155);

          // Stone Castle Tower on left
          ctx.fillStyle = '#64748b';
          ctx.fillRect(18, 120, 110, 255);
          ctx.fillStyle = '#475569';
          ctx.fillRect(10, 105, 126, 22);
          // Battlements
          for (let bx = 12; bx < 130; bx += 28) {
            ctx.fillRect(bx, 88, 18, 18);
          }
          // Wooden castle gate
          ctx.fillStyle = '#78350f';
          drawRoundedRect(ctx, 44, 290, 56, 85, 24);
          ctx.fill();
          // Archer figure atop battlement
          ctx.fillStyle = '#2563eb';
          ctx.fillRect(72, 68, 14, 20);
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(79, 60, 8, 0, Math.PI * 2);
          ctx.fill();

          // Parabolic flying arrows
          for (const a of st.arrows) {
            const t = a.progress;
            const ax = a.x1 + (a.x2 - a.x1) * t;
            const arcHeight = Math.sin(t * Math.PI) * 85;
            const ay = a.y1 + (a.y2 - a.y1) * t - arcHeight;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(Math.atan2(a.y2 - a.y1 - Math.cos(t * Math.PI) * 140, a.x2 - a.x1));
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.lineTo(14, 0);
            ctx.stroke();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(14, -4);
            ctx.lineTo(22, 0);
            ctx.lineTo(14, 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Clockwork Knights
          const stepBob = Math.abs(Math.sin(now / 150)) * 4;
          for (const v of st.invaders) {
            const vy = v.y - stepBob;
            // Body & armor
            ctx.fillStyle = v.armored ? '#475569' : '#b91c1c';
            drawRoundedRect(ctx, v.x - 14, vy - 26, 28, 32, 6);
            ctx.fill();
            // Helmet
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(v.x, vy - 34, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(v.x - 6, vy - 36, 12, 4);
            // Shield
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(v.x - 14, vy - 12, 10, 0, Math.PI * 2);
            ctx.fill();

            drawWordBadge(ctx, v.word, typedRef.current, v.x, vy - 60, 'rgba(15, 23, 42, 0.92)', '#f59e0b');
          }

          for (const p of st.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          for (const pop of st.popups) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 16px "Outfit", sans-serif';
            ctx.fillStyle = pop.color;
            ctx.textAlign = 'center';
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, difficulty, spawnInvader, completeGame]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      completeGame();
    }
  }, [phase, timeLeft, completeGame]);

  const processInput = useCallback(
    (val: string) => {
      if (phase !== 'PLAYING') return;
      const clean = val.trim().toLowerCase();
      typedRef.current = clean;
      setTyped(clean);

      const st = stateRef.current;
      const match = st.invaders.find((v) => v.word === clean);
      if (match) {
        soundEngine.playPop();
        st.arrows.push({ x1: 92, y1: 72, x2: match.x, y2: match.y - 18, progress: 0 });
        for (let i = 0; i < 12; i++) {
          const ang = Math.random() * Math.PI * 2;
          st.particles.push({
            x: match.x,
            y: match.y - 18,
            vx: Math.cos(ang) * 2.4,
            vy: Math.sin(ang) * 2.4,
            life: 1,
            maxLife: 1,
            color: i % 2 === 0 ? '#fde047' : '#fb923c',
            size: 3.5,
          });
        }
        const pts = match.word.length * 25;
        st.popups.push({ x: match.x, y: match.y - 48, text: `+${pts}`, life: 1, color: '#fde047' });
        st.invaders = st.invaders.filter((v) => v.id !== match.id);
        st.score += pts;
        st.defeated += 1;
        setScore(st.score);
        typedRef.current = '';
        setTyped('');
        spawnInvader(difficulty);
      }
    },
    [phase, difficulty, spawnInvader]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Castle Archers Defense"
      subtitle="Guard Mixel’s sunset fortress by loosing precision arrows at advancing clockwork knights!"
      instructions={[
        'Clockwork knights march toward your castle gate across the green hills.',
        'Type the word banner above any knight to launch an arcing golden arrow.',
        'Defend the fortress gate until the sunset timer finishes!',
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
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 cursor-text"
      >
        <canvas ref={canvasRef} className="block w-full h-auto aspect-[820/400]" />
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              Siege Paused
            </p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => processInput(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type invader word to loose arrow..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// ============================================================================
// GAME 18: ROBOT FACTORY BUILDER
// ============================================================================
interface PartCrate {
  id: number;
  word: string;
  x: number;
  color: string;
}

export const RobotFactoryBuilder: React.FC<CommonGameProps> = ({
  gameId,
  bestScore,
  onFinish,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [timeLeft, setTimeLeft] = useState(120);
  const [result, setResult] = useState<GameResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef('');
  const stateRef = useRef({
    crates: [] as PartCrate[],
    beltOffset: 0,
    clawX: 410,
    clawDip: 0,
    partsAssembled: 0,
    particles: [] as Particle[],
    popups: [] as FloatingText[],
    nextId: 1,
    score: 0,
    lives: 5,
    elapsed: 0,
    finished: false,
  });

  const completeGame = useCallback(() => {
    const st = stateRef.current;
    if (st.finished) return;
    st.finished = true;
    const wpm = Math.max(10, Math.round((st.partsAssembled * 4.5) / 5 / Math.max(0.25, st.elapsed / 60)));
    const res: GameResult = {
      gameId,
      score: st.score,
      wpm,
      accuracy: Math.min(100, 88 + Math.min(12, st.partsAssembled)),
      starsEarned: Math.max(10, Math.min(35, Math.round(st.score / 28))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  }, [gameId, onFinish]);

  const spawnCrate = useCallback((diff: Difficulty) => {
    const st = stateRef.current;
    const used = new Set(st.crates.map((c) => c.word));
    const colors = ['#2563eb', '#0d9488', '#7c3aed', '#ea580c'];
    st.crates.push({
      id: st.nextId++,
      word: randomWord(diff, used),
      x: -40,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }, []);

  const startGame = () => {
    stateRef.current = {
      crates: [],
      beltOffset: 0,
      clawX: 410,
      clawDip: 0,
      partsAssembled: 0,
      particles: [],
      popups: [],
      nextId: 1,
      score: 0,
      lives: 5,
      elapsed: 0,
      finished: false,
    };
    spawnCrate(difficulty);
    typedRef.current = '';
    setTyped('');
    setScore(0);
    setLives(5);
    setTimeLeft(120);
    setResult(null);
    setPhase('PLAYING');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    let raf = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;

      const beltSpeed = difficulty === 'Easy' ? 0.65 : difficulty === 'Medium' ? 0.98 : 1.32;
      st.beltOffset = (st.beltOffset + beltSpeed * dt * 60) % 40;
      st.clawDip = Math.max(0, st.clawDip - dt * 2.5);

      let dropped = 0;
      st.crates = st.crates.filter((c) => {
        c.x += beltSpeed * dt * 60;
        if (c.x > CANVAS_W - 180) {
          dropped++;
          return false;
        }
        return true;
      });
      if (dropped > 0) {
        soundEngine.playError();
        st.lives = Math.max(0, st.lives - dropped);
        setLives(st.lives);
        if (st.lives === 0) {
          completeGame();
          return;
        }
      }

      if (st.crates.length < 3 && (st.crates.length === 0 || st.crates[st.crates.length - 1].x > 165)) {
        spawnCrate(difficulty);
      }

      st.particles = st.particles
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt * 60,
          y: p.y + p.vy * dt * 60,
          life: p.life - dt * 2,
        }))
        .filter((p) => p.life > 0);
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - dt * 30, life: p.life - dt * 1.4 }))
        .filter((p) => p.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          // Workshop blueprint background
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < CANVAS_W; gx += 32) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, CANVAS_H);
            ctx.stroke();
          }
          for (let gy = 0; gy < CANVAS_H; gy += 32) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(CANVAS_W, gy);
            ctx.stroke();
          }

          // Overhead robotic gantry rail & claw
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, 26, CANVAS_W, 14);
          const clawDrop = 40 + st.clawDip * 155;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(st.clawX, 40);
          ctx.lineTo(st.clawX, clawDrop);
          ctx.stroke();
          ctx.fillStyle = '#f59e0b';
          drawRoundedRect(ctx, st.clawX - 18, clawDrop, 36, 14, 4);
          ctx.fill();

          // Assembly Pedestal on right showing Mixel Robot progress!
          const rx = CANVAS_W - 105;
          const ry = 255;
          ctx.fillStyle = '#1e293b';
          drawRoundedRect(ctx, rx - 65, 62, 130, 230, 14);
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = 'bold 12px "Outfit", sans-serif';
          ctx.fillStyle = '#38bdf8';
          ctx.textAlign = 'center';
          ctx.fillText(`BOT STAGE ${Math.min(5, (st.partsAssembled % 5) + 1)}/5`, rx, 84);

          const buildStage = st.partsAssembled % 6;
          // Legs
          ctx.fillStyle = buildStage >= 1 ? '#3b82f6' : 'rgba(59, 130, 246, 0.2)';
          ctx.fillRect(rx - 22, ry - 45, 14, 38);
          ctx.fillRect(rx + 8, ry - 45, 14, 38);
          // Torso
          ctx.fillStyle = buildStage >= 2 ? '#2563eb' : 'rgba(37, 99, 235, 0.2)';
          drawRoundedRect(ctx, rx - 28, ry - 105, 56, 58, 10);
          ctx.fill();
          // Arms
          ctx.fillStyle = buildStage >= 3 ? '#f59e0b' : 'rgba(245, 158, 11, 0.2)';
          ctx.fillRect(rx - 44, ry - 98, 14, 42);
          ctx.fillRect(rx + 30, ry - 98, 14, 42);
          // Head
          ctx.fillStyle = buildStage >= 4 ? '#60a5fa' : 'rgba(96, 165, 250, 0.2)';
          drawRoundedRect(ctx, rx - 22, ry - 148, 44, 38, 10);
          ctx.fill();
          // Glowing Power Core & Eyes
          if (buildStage >= 5) {
            ctx.fillStyle = '#34d399';
            ctx.beginPath();
            ctx.arc(rx, ry - 76, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.fillRect(rx - 12, ry - 134, 8, 8);
            ctx.fillRect(rx + 4, ry - 134, 8, 8);
          }

          // Conveyor belt
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, 315, CANVAS_W - 170, 34);
          ctx.fillStyle = '#475569';
          for (let bx = -40 + st.beltOffset; bx < CANVAS_W - 180; bx += 40) {
            ctx.fillRect(bx, 317, 16, 6);
          }
          // Belt rollers
          for (let wx = 30; wx < CANVAS_W - 180; wx += 85) {
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(wx, 332, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.arc(wx, 332, 4, 0, Math.PI * 2);
            ctx.fill();
          }

          // Crates on belt
          for (const c of st.crates) {
            ctx.fillStyle = c.color;
            drawRoundedRect(ctx, c.x - 36, 255, 72, 58, 8);
            ctx.fill();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 2;
            ctx.stroke();
            // Metal rivets
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(c.x - 30, 261, 5, 5);
            ctx.fillRect(c.x + 25, 261, 5, 5);

            drawWordBadge(ctx, c.word, typedRef.current, c.x, 230, 'rgba(15, 23, 42, 0.94)', '#38bdf8');
          }

          for (const p of st.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          for (const pop of st.popups) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 16px "Outfit", sans-serif';
            ctx.fillStyle = pop.color;
            ctx.textAlign = 'center';
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, difficulty, spawnCrate, completeGame]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      completeGame();
    }
  }, [phase, timeLeft, completeGame]);

  const processInput = useCallback(
    (val: string) => {
      if (phase !== 'PLAYING') return;
      const clean = val.trim().toLowerCase();
      typedRef.current = clean;
      setTyped(clean);

      const st = stateRef.current;
      const prefixTarget = st.crates.find((c) => c.word.startsWith(clean));
      if (prefixTarget) {
        st.clawX = Math.max(40, Math.min(CANVAS_W - 210, prefixTarget.x));
      }

      const match = st.crates.find((c) => c.word === clean);
      if (match) {
        soundEngine.playCoin();
        st.clawX = match.x;
        st.clawDip = 1;
        for (let i = 0; i < 14; i++) {
          const ang = Math.random() * Math.PI * 2;
          st.particles.push({
            x: match.x,
            y: 260,
            vx: Math.cos(ang) * 2.5,
            vy: Math.sin(ang) * 2.5,
            life: 1,
            maxLife: 1,
            color: i % 2 === 0 ? '#34d399' : '#fbbf24',
            size: 3.5,
          });
        }
        const pts = match.word.length * 25;
        st.popups.push({ x: match.x, y: 215, text: `Assembled! +${pts}`, life: 1, color: '#34d399' });
        st.crates = st.crates.filter((c) => c.id !== match.id);
        st.score += pts;
        st.partsAssembled += 1;
        setScore(st.score);
        typedRef.current = '';
        setTyped('');
        spawnCrate(difficulty);
      }
    },
    [phase, difficulty, spawnCrate]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Robot Factory Builder"
      subtitle="Grab robot part crates off the rolling conveyor belt to assemble Mixel Bots piece by piece!"
      instructions={[
        'Metal part crates glide across the workshop conveyor belt.',
        'Type each crate’s blueprint word to swoop the overhead claw and assemble your robot.',
        'Every 5 crates completes a glowing Mixel Bot!',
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
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 cursor-text"
      >
        <canvas ref={canvasRef} className="block w-full h-auto aspect-[820/400]" />
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              Assembly Paused
            </p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => processInput(e.target.value)}
        disabled={phase !== 'PLAYING'}
        placeholder="Type blueprint crate word..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};
