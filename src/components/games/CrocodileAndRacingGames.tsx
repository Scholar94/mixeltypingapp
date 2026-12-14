import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../utils/soundEngine';
import { CommonGameProps, Difficulty, GameFrame, GamePhase, GameResult } from './ArcadeActionGames';

const CANVAS_W = 820;
const CANVAS_H = 400;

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
  borderColor = '#34d399'
) {
  ctx.font = 'bold 16px "JetBrains Mono", monospace';
  const textWidth = ctx.measureText(word).width;
  const padX = 12;
  const bw = Math.max(48, textWidth + padX * 2);
  const bh = 28;
  const bx = cx - bw / 2;
  const by = cy - bh / 2;

  const isPrefix = typed.length > 0 && word.startsWith(typed);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  drawRoundedRect(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fill();
  ctx.lineWidth = isPrefix ? 2.5 : 1.75;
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
// GAME 19: CROCODILE RIVER SNAP
// ============================================================================
const CROC_WORDS: Record<Difficulty, string[]> = {
  Easy: [
    'snap', 'swim', 'log', 'mud', 'frog', 'lily', 'pond', 'dock', 'wave', 'raft',
    'bank', 'reed', 'tail', 'bite', 'boat', 'fish', 'leaf', 'jump', 'cool', 'moss',
  ],
  Medium: [
    'lagoon', 'river', 'splash', 'jungle', 'scales', 'chomp', 'paddle', 'stream',
    'breeze', 'turtle', 'bamboo', 'ripple', 'island', 'anchor', 'bridge', 'creek',
  ],
  Hard: [
    'crocodile', 'alligator', 'mangrove', 'waterfall', 'riverbank', 'expedition',
    'sunlight', 'rainforest', 'dragonfly', 'submerge', 'driftwood', 'wilderness',
  ],
};

function pickCrocWord(diff: Difficulty, avoid: Set<string>): string {
  const pool = CROC_WORDS[diff];
  for (let i = 0; i < 12; i++) {
    const w = pool[Math.floor(Math.random() * pool.length)];
    if (!avoid.has(w)) return w;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

interface CrocEntity {
  id: number;
  word: string;
  x: number;
  lane: number;
  y: number;
  speed: number;
  phaseOffset: number;
  tint: string;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface TreatProjectile {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number;
}

export const CrocodileRiverSnap: React.FC<CommonGameProps> = ({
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
    crocs: [] as CrocEntity[],
    treats: [] as TreatProjectile[],
    splashes: [] as SplashDrop[],
    popups: [] as Array<{ x: number; y: number; text: string; life: number }>,
    lilyPads: [
      { x: 240, y: 120, r: 16, angle: 0.4 },
      { x: 480, y: 345, r: 19, angle: 2.1 },
      { x: 650, y: 155, r: 14, angle: 4.0 },
      { x: 350, y: 270, r: 15, angle: 1.2 },
    ],
    nextId: 1,
    score: 0,
    lives: 5,
    fed: 0,
    elapsed: 0,
    finished: false,
  });

  const completeGame = useCallback(() => {
    const st = stateRef.current;
    if (st.finished) return;
    st.finished = true;
    const wpm = Math.max(10, Math.round((st.fed * 4.8) / 5 / Math.max(0.25, st.elapsed / 60)));
    const res: GameResult = {
      gameId,
      score: st.score,
      wpm,
      accuracy: Math.min(100, 88 + Math.min(12, st.fed)),
      starsEarned: Math.max(8, Math.min(35, Math.round(st.score / 28))),
    };
    setResult(res);
    setPhase('OVER');
    soundEngine.playSuccess();
    onFinish(res);
  }, [gameId, onFinish]);

  const spawnCroc = useCallback((diff: Difficulty) => {
    const st = stateRef.current;
    const laneYs = [135, 200, 265, 330];
    const usedLanes = new Set(st.crocs.filter((c) => c.x > 640).map((c) => c.lane));
    const freeLanes = [0, 1, 2, 3].filter((l) => !usedLanes.has(l));
    const lane = freeLanes.length > 0 ? freeLanes[Math.floor(Math.random() * freeLanes.length)] : Math.floor(Math.random() * 4);
    const usedWords = new Set(st.crocs.map((c) => c.word));
    const tints = ['#15803d', '#166534', '#3f6212', '#047857'];
    st.crocs.push({
      id: st.nextId++,
      word: pickCrocWord(diff, usedWords),
      x: CANVAS_W + 75,
      lane,
      y: laneYs[lane],
      speed: (diff === 'Easy' ? 0.55 : diff === 'Medium' ? 0.82 : 1.12) + Math.random() * 0.22,
      phaseOffset: Math.random() * Math.PI * 2,
      tint: tints[Math.floor(Math.random() * tints.length)],
    });
  }, []);

  const startGame = () => {
    stateRef.current = {
      ...stateRef.current,
      crocs: [],
      treats: [],
      splashes: [],
      popups: [],
      nextId: 1,
      score: 0,
      lives: 5,
      fed: 0,
      elapsed: 0,
      finished: false,
    };
    spawnCroc(difficulty);
    spawnCroc(difficulty);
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

    const drawCrocodile = (
      ctx: CanvasRenderingContext2D,
      c: CrocEntity,
      timeSec: number
    ) => {
      const swimWave = Math.sin(timeSec * 5 + c.phaseOffset);
      const bobY = c.y + Math.sin(timeSec * 2.5 + c.phaseOffset) * 2.5;
      const distToDock = Math.max(0, c.x - 115);
      const jawOpen = distToDock < 180 ? 0.28 + Math.abs(Math.sin(timeSec * 7)) * 0.32 : 0.08 + Math.abs(swimWave) * 0.1;

      ctx.save();
      ctx.translate(c.x, bobY);

      // V-shaped water wake ripples
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(82, -22 - swimWave * 3);
      ctx.moveTo(-42, 0);
      ctx.lineTo(82, 22 + swimWave * 3);
      ctx.stroke();

      // Wagging segmented tail (extending right since croc swims left)
      const tailWag = swimWave * 11;
      ctx.fillStyle = c.tint;
      ctx.beginPath();
      ctx.moveTo(22, -9);
      ctx.quadraticCurveTo(54, -6 + tailWag * 0.5, 86, tailWag);
      ctx.quadraticCurveTo(54, 8 + tailWag * 0.5, 22, 9);
      ctx.closePath();
      ctx.fill();

      // Paddling legs
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.ellipse(14, -15 + swimWave * 3, 9, 4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(14, 15 - swimWave * 3, 9, 4, 0.5, 0, Math.PI * 2);
      ctx.ellipse(-18, -14 - swimWave * 3, 8, 4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(-18, 14 + swimWave * 3, 8, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Textured armored torso
      const bodyGrad = ctx.createLinearGradient(0, -14, 0, 14);
      bodyGrad.addColorStop(0, '#4ade80');
      bodyGrad.addColorStop(0.5, c.tint);
      bodyGrad.addColorStop(1, '#052e16');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dorsal osteoderm scale ridges
      ctx.fillStyle = '#064e3b';
      for (let rx = -16; rx <= 22; rx += 10) {
        ctx.beginPath();
        ctx.ellipse(rx, 0, 3.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snout & chomping jaws facing LEFT
      // Lower jaw
      ctx.save();
      ctx.translate(-26, 3);
      ctx.rotate(-jawOpen * 0.45);
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-34, 4);
      ctx.lineTo(-32, 9);
      ctx.lineTo(2, 7);
      ctx.closePath();
      ctx.fill();
      // White lower teeth
      ctx.fillStyle = '#ffffff';
      for (let tx = -8; tx >= -30; tx -= 7) {
        ctx.beginPath();
        ctx.moveTo(tx, 1);
        ctx.lineTo(tx - 2.5, -4);
        ctx.lineTo(tx - 5, 1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Upper jaw / head
      ctx.save();
      ctx.translate(-26, -2);
      ctx.rotate(jawOpen * 0.55);
      ctx.fillStyle = c.tint;
      ctx.beginPath();
      ctx.moveTo(4, -7);
      ctx.lineTo(-36, -3);
      ctx.quadraticCurveTo(-40, 2, -33, 4);
      ctx.lineTo(4, 3);
      ctx.closePath();
      ctx.fill();
      // Upper teeth
      ctx.fillStyle = '#f8fafc';
      for (let tx = -7; tx >= -29; tx -= 7) {
        ctx.beginPath();
        ctx.moveTo(tx, 3);
        ctx.lineTo(tx - 2.5, 8);
        ctx.lineTo(tx - 5, 3);
        ctx.closePath();
        ctx.fill();
      }
      // Raised Eye Brow + Glowing Amber Slit Eye
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(-5, -8, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-5, -8, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-6, -11, 2, 6);
      // Nostril
      ctx.fillStyle = '#052e16';
      ctx.beginPath();
      ctx.arc(-33, -2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // Word label cleanly above crocodile
      drawWordBadge(ctx, c.word, typedRef.current, c.x - 4, bobY - 30, '#34d399');
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;

      let chomped = 0;
      st.crocs = st.crocs.filter((c) => {
        c.x -= c.speed * (dt * 60);
        if (c.x < 126) {
          chomped++;
          for (let i = 0; i < 14; i++) {
            const ang = Math.random() * Math.PI * 2;
            st.splashes.push({
              x: 112,
              y: c.y,
              vx: Math.cos(ang) * 2.5,
              vy: Math.sin(ang) * 2.5 - 1,
              life: 1,
              color: '#f87171',
              size: 4,
            });
          }
          return false;
        }
        return true;
      });

      if (chomped > 0) {
        soundEngine.playError();
        st.lives = Math.max(0, st.lives - chomped);
        setLives(st.lives);
        if (st.lives === 0) {
          completeGame();
          return;
        }
      }

      const maxCrocs = difficulty === 'Easy' ? 3 : difficulty === 'Medium' ? 4 : 5;
      if (st.crocs.length < maxCrocs && Math.random() < 0.028) {
        spawnCroc(difficulty);
      }

      st.treats = st.treats
        .map((t) => ({ ...t, progress: t.progress + dt * 5 }))
        .filter((t) => t.progress <= 1);
      st.splashes = st.splashes
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt * 60,
          y: p.y + p.vy * dt * 60,
          vy: p.vy + dt * 3,
          life: p.life - dt * 1.8,
        }))
        .filter((p) => p.life > 0);
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - dt * 32, life: p.life - dt * 1.3 }))
        .filter((p) => p.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          const timeSec = now / 1000;

          // Sunlit Tropical Sky Strip (top 65px)
          const sky = ctx.createLinearGradient(0, 0, 0, 74);
          sky.addColorStop(0, '#38bdf8');
          sky.addColorStop(1, '#bae6fd');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, CANVAS_W, 74);

          // River Water Gradient
          const river = ctx.createLinearGradient(0, 70, 0, CANVAS_H);
          river.addColorStop(0, '#0d9488');
          river.addColorStop(0.5, '#0f766e');
          river.addColorStop(1, '#115e59');
          ctx.fillStyle = river;
          ctx.fillRect(0, 70, CANVAS_W, CANVAS_H - 70);

          // Sunlit lush rainforest river bank along top
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.moveTo(0, 86);
          for (let x = 0; x <= CANVAS_W; x += 65) {
            ctx.quadraticCurveTo(x + 32, 62, x + 65, 82);
          }
          ctx.lineTo(CANVAS_W, 50);
          ctx.lineTo(0, 50);
          ctx.closePath();
          ctx.fill();

          // Palm trees on far shore
          for (const px of [185, 420, 690]) {
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(px, 68);
            ctx.quadraticCurveTo(px + 10, 38, px + 18, 22);
            ctx.stroke();
            ctx.fillStyle = '#22c55e';
            for (let a = 0; a < 5; a++) {
              const ang = -Math.PI + a * 0.6 + Math.sin(timeSec + px) * 0.06;
              ctx.beginPath();
              ctx.ellipse(
                px + 18 + Math.cos(ang) * 18,
                22 + Math.sin(ang) * 10,
                22,
                6,
                ang,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
          }

          // Flowing water shimmer lines
          ctx.strokeStyle = 'rgba(153, 246, 228, 0.22)';
          ctx.lineWidth = 2;
          for (let wy = 105; wy < CANVAS_H - 20; wy += 38) {
            const offset = ((timeSec * 35 + wy * 3) % 180);
            for (let wx = 120 - offset; wx < CANVAS_W; wx += 180) {
              ctx.beginPath();
              ctx.moveTo(wx, wy);
              ctx.quadraticCurveTo(wx + 22, wy - 4, wx + 44, wy);
              ctx.stroke();
            }
          }

          // Lily pads with blossoms
          for (const pad of st.lilyPads) {
            ctx.save();
            ctx.translate(pad.x, pad.y + Math.sin(timeSec * 1.5 + pad.x) * 2);
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.arc(0, 0, pad.r, pad.angle, pad.angle + Math.PI * 1.78);
            ctx.lineTo(0, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f472b6';
            ctx.beginPath();
            ctx.arc(-4, -3, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Wooden Dock Shore on Left (x = 0..104)
          ctx.fillStyle = '#78350f';
          ctx.fillRect(0, 72, 102, CANVAS_H - 72);
          for (let py = 78; py < CANVAS_H; py += 26) {
            ctx.fillStyle = py % 52 === 0 ? '#92400e' : '#b45309';
            ctx.fillRect(0, py, 98, 22);
          }
          // Mooring posts
          ctx.fillStyle = '#451a03';
          for (const postY of [110, 210, 320]) {
            ctx.beginPath();
            ctx.arc(92, postY, 9, 0, Math.PI * 2);
            ctx.fill();
          }
          // Mixel Ranger on the dock
          ctx.fillStyle = '#2563eb';
          drawRoundedRect(ctx, 26, 200, 32, 42, 10);
          ctx.fill();
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(42, 186, 15, 0, Math.PI * 2);
          ctx.fill();
          // Ranger explorer hat
          ctx.fillStyle = '#d97706';
          ctx.fillRect(24, 173, 36, 6);
          ctx.fillRect(30, 163, 24, 11);

          // Crocodiles
          for (const c of st.crocs) {
            drawCrocodile(ctx, c, timeSec);
          }

          // Flying watermelon treats
          for (const tr of st.treats) {
            const p = tr.progress;
            const tx = tr.x1 + (tr.x2 - tr.x1) * p;
            const ty = tr.y1 + (tr.y2 - tr.y1) * p - Math.sin(p * Math.PI) * 65;
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.arc(tx, ty, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(tx, ty, 6, 0, Math.PI * 2);
            ctx.fill();
          }

          // Water splash droplets
          for (const s of st.splashes) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, s.life);
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          for (const pop of st.popups) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 17px "Outfit", sans-serif';
            ctx.fillStyle = '#fde047';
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
  }, [phase, difficulty, spawnCroc, completeGame]);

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
      const match = st.crocs.find((c) => c.word === clean);
      if (match) {
        soundEngine.playPop();
        st.treats.push({ x1: 68, y1: 215, x2: match.x - 10, y2: match.y, progress: 0 });
        for (let i = 0; i < 16; i++) {
          const ang = Math.random() * Math.PI * 2;
          st.splashes.push({
            x: match.x,
            y: match.y,
            vx: Math.cos(ang) * (1.2 + Math.random() * 2.5),
            vy: Math.sin(ang) * (1.2 + Math.random() * 2.2) - 1.5,
            life: 1,
            color: i % 2 === 0 ? '#99f6e4' : '#ffffff',
            size: 3 + Math.random() * 3.5,
          });
        }
        const pts = match.word.length * 25;
        st.popups.push({ x: match.x, y: match.y - 24, text: `Fed! +${pts}`, life: 1 });
        st.crocs = st.crocs.filter((c) => c.id !== match.id);
        st.score += pts;
        st.fed += 1;
        setScore(st.score);
        typedRef.current = '';
        setTyped('');
        spawnCroc(difficulty);
      }
    },
    [phase, difficulty, spawnCroc]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Crocodile River Snap"
      subtitle="Guard the wooden jungle dock! Type each swimming crocodile’s word to toss a melon treat before it snaps the pier!"
      instructions={[
        'Hungry crocodiles swim across four tropical river lanes toward your wooden dock.',
        'Type the word hovering above any crocodile to toss a river snack and splash-dive it safely!',
        'Keep all 5 dock hearts safe until the river watch timer completes.',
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
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-teal-950 cursor-text"
      >
        <canvas ref={canvasRef} className="block w-full h-auto aspect-[820/400]" />
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <p className="rounded-xl bg-white dark:bg-slate-900 px-6 py-3 font-bold text-slate-900 dark:text-white">
              River Watch Paused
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
        placeholder="Type crocodile word to splash-feed..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};

// ============================================================================
// GAME 20: TURBO CAR RACING (REALISTIC MULTI-LANE SPEEDWAY)
// ============================================================================
const RACE_WORDS: Record<Difficulty, string[]> = {
  Easy: [
    'fast', 'race', 'car', 'road', 'zoom', 'tire', 'fuel', 'turn', 'lap', 'win',
    'flag', 'dash', 'rpm', 'rim', 'grip', 'gear', 'line', 'pit', 'drag', 'pass',
  ],
  Medium: [
    'turbo', 'nitro', 'speed', 'drift', 'track', 'driver', 'engine', 'sprint',
    'finish', 'corner', 'podium', 'apex', 'clutch', 'exhaust', 'trophy', 'silver',
  ],
  Hard: [
    'championship', 'acceleration', 'horsepower', 'overtaking', 'aerodynamic',
    'speedway', 'checkered', 'pitstop', 'velocity', 'supercar', 'downforce', 'telemetry',
  ],
};

function pickRaceWord(diff: Difficulty, avoid?: string): string {
  const pool = RACE_WORDS[diff];
  for (let i = 0; i < 10; i++) {
    const w = pool[Math.floor(Math.random() * pool.length)];
    if (w !== avoid) return w;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

interface RivalCar {
  id: number;
  name: string;
  bodyColor: string;
  stripeColor: string;
  number: string;
  lane: number;
  progress: number; // 0..1000m
  baseSpeedMps: number;
}

export const TurboCarRacing: React.FC<CommonGameProps> = ({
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
    playerProgress: 0,
    lap: 1,
    playerLaneY: 225,
    targetLaneY: 225,
    playerSpeedKmh: 120,
    boostTimer: 0,
    streak: 0,
    trackScrollPx: 0,
    currentWord: 'turbo',
    wordsCleared: 0,
    rivals: [] as RivalCar[],
    smoke: [] as SplashDrop[],
    popups: [] as Array<{ x: number; y: number; text: string; life: number }>,
    score: 0,
    elapsed: 0,
    finished: false,
  });

  const RACE_DISTANCE = 1500;

  const completeGame = useCallback(
    (wonFirstPlace = false) => {
      const st = stateRef.current;
      if (st.finished) return;
      st.finished = true;
      const bonus = wonFirstPlace ? 180 : 0;
      const totalScore = st.score + bonus;
      const wpm = Math.max(12, Math.round((st.wordsCleared * 5) / 5 / Math.max(0.25, st.elapsed / 60)));
      const res: GameResult = {
        gameId,
        score: totalScore,
        wpm,
        accuracy: Math.min(100, 90 + Math.min(10, st.wordsCleared)),
        starsEarned: wonFirstPlace ? 35 : Math.max(10, Math.min(30, Math.round(totalScore / 32))),
      };
      setResult(res);
      setPhase('OVER');
      soundEngine.playSuccess();
      onFinish(res);
    },
    [gameId, onFinish]
  );

  const startGame = () => {
    const rivalBase = difficulty === 'Easy' ? 16.5 : difficulty === 'Medium' ? 20.5 : 24.5;
    stateRef.current = {
      playerProgress: 40,
      lap: 1,
      playerLaneY: 235,
      targetLaneY: 235,
      playerSpeedKmh: 125,
      boostTimer: 0,
      streak: 0,
      trackScrollPx: 0,
      currentWord: pickRaceWord(difficulty),
      wordsCleared: 0,
      rivals: [
        { id: 1, name: 'Viper', bodyColor: '#dc2626', stripeColor: '#ffffff', number: '7', lane: 0, progress: 75, baseSpeedMps: rivalBase * 1.04 },
        { id: 2, name: 'Solar', bodyColor: '#d97706', stripeColor: '#fef08a', number: '12', lane: 1, progress: 55, baseSpeedMps: rivalBase * 0.96 },
        { id: 3, name: 'Apex', bodyColor: '#059669', stripeColor: '#d1fae5', number: '24', lane: 3, progress: 65, baseSpeedMps: rivalBase * 1.0 },
      ],
      smoke: [],
      popups: [],
      score: 0,
      elapsed: 0,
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

    const drawSportsCar = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      bodyColor: string,
      stripeColor: string,
      numText: string,
      hasTurboFlame: boolean,
      timeSec: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      drawRoundedRect(ctx, -46, -21, 96, 46, 12);
      ctx.fill();

      // Turbo exhaust flame on left (rear)
      if (hasTurboFlame) {
        const fLen = 20 + Math.sin(timeSec * 45) * 8;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(-46, -10);
        ctx.lineTo(-46 - fLen, -6);
        ctx.lineTo(-46, -2);
        ctx.moveTo(-46, 2);
        ctx.lineTo(-46 - fLen, 6);
        ctx.lineTo(-46, 10);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-46, -8);
        ctx.lineTo(-46 - fLen * 0.55, -6);
        ctx.lineTo(-46, -4);
        ctx.moveTo(-46, 4);
        ctx.lineTo(-46 - fLen * 0.55, 6);
        ctx.lineTo(-46, 8);
        ctx.fill();
      }

      // Headlight subtle beam cone on right (front)
      const beam = ctx.createLinearGradient(44, 0, 125, 0);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(42, -16);
      ctx.lineTo(125, -30);
      ctx.lineTo(125, 30);
      ctx.lineTo(42, 16);
      ctx.closePath();
      ctx.fill();

      // 4 rubber tires protruding slightly
      ctx.fillStyle = '#09090b';
      for (const [wx, wy] of [
        [-32, -23],
        [20, -23],
        [-32, 17],
        [20, 17],
      ]) {
        drawRoundedRect(ctx, wx, wy, 18, 7, 2);
        ctx.fill();
      }

      // Main aerodynamic chassis
      const bodyGrad = ctx.createLinearGradient(0, -20, 0, 20);
      bodyGrad.addColorStop(0, bodyColor);
      bodyGrad.addColorStop(0.5, bodyColor);
      bodyGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bodyGrad;
      drawRoundedRect(ctx, -45, -19, 92, 38, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Racing center stripes
      ctx.fillStyle = stripeColor;
      ctx.fillRect(-42, -4, 86, 3);
      ctx.fillRect(-42, 2, 86, 3);

      // Carbon rear spoiler wing
      ctx.fillStyle = '#18181b';
      drawRoundedRect(ctx, -47, -21, 9, 42, 3);
      ctx.fill();

      // Glass cabin windshield & roof
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, -18, -13, 38, 26, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.beginPath();
      ctx.moveTo(6, -11);
      ctx.lineTo(18, -9);
      ctx.lineTo(18, 9);
      ctx.lineTo(6, 11);
      ctx.closePath();
      ctx.fill();

      // Roof car number
      ctx.font = 'bold 11px "Outfit", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(numText, -2, 0.5);

      // Headlights & Taillights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(42, -15, 4, 7);
      ctx.fillRect(42, 8, 4, 7);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-45, -15, 3, 7);
      ctx.fillRect(-45, 8, 3, 7);

      ctx.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.elapsed += dt;
      const timeSec = now / 1000;

      const cruiseKmh = difficulty === 'Easy' ? 120 : difficulty === 'Medium' ? 142 : 165;
      if (st.boostTimer > 0) {
        st.boostTimer = Math.max(0, st.boostTimer - dt);
        const boostTarget = Math.min(315, cruiseKmh + 105 + st.streak * 12);
        st.playerSpeedKmh += (boostTarget - st.playerSpeedKmh) * dt * 6;
        if (Math.random() < 0.65) {
          st.smoke.push({
            x: 155,
            y: st.playerLaneY + (Math.random() - 0.5) * 18,
            vx: -3.8 - Math.random() * 2,
            vy: (Math.random() - 0.5) * 0.8,
            life: 1,
            color: 'rgba(226, 232, 240, 0.65)',
            size: 5 + Math.random() * 5,
          });
        }
      } else {
        st.playerSpeedKmh += (cruiseKmh - st.playerSpeedKmh) * dt * 2.2;
      }

      const playerMps = st.playerSpeedKmh / 6.2;
      st.playerProgress += playerMps * dt;
      st.trackScrollPx = (st.trackScrollPx + st.playerSpeedKmh * dt * 2.6) % 80;
      st.playerLaneY += (st.targetLaneY - st.playerLaneY) * Math.min(1, dt * 6);

      for (const r of st.rivals) {
        r.progress += r.baseSpeedMps * (0.92 + Math.sin(timeSec + r.id) * 0.12) * dt;
      }

      const nextLap = Math.floor(st.playerProgress / RACE_DISTANCE) + 1;
      if (nextLap > st.lap) {
        st.lap = nextLap;
        st.score += 200;
        st.popups.push({ x: 240, y: st.playerLaneY - 58, text: `LAP ${st.lap}! +200`, life: 1.3 });
        setScore(st.score);
        soundEngine.playAchievement();
      }

      st.smoke = st.smoke
        .map((p) => ({ ...p, x: p.x + p.vx * dt * 60, y: p.y + p.vy * dt * 60, life: p.life - dt * 2.2 }))
        .filter((p) => p.life > 0);
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - dt * 28, life: p.life - dt * 1.4 }))
        .filter((p) => p.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = setupHiDpiCanvas(canvas);
        if (ctx) {
          // 1. Stadium sky & grandstands (0..92)
          const sky = ctx.createLinearGradient(0, 0, 0, 80);
          sky.addColorStop(0, '#0284c7');
          sky.addColorStop(1, '#7dd3fc');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, CANVAS_W, 80);

          // Grandstand roof & crowd
          ctx.fillStyle = '#334155';
          ctx.fillRect(40, 22, 340, 44);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(36, 16, 348, 10);
          // Colorful crowd speckles scrolling slowly
          for (let cx = 52; cx < 370; cx += 12) {
            ctx.fillStyle = ['#ef4444', '#fde047', '#38bdf8', '#f8fafc'][cx % 4];
            ctx.fillRect(cx, 32 + (cx % 3) * 8, 5, 5);
          }

          // MIXEL GP Sponsor Billboard
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(460, 20, 220, 40);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(460, 20, 220, 40);
          ctx.font = 'bold 16px "Outfit", sans-serif';
          ctx.fillStyle = '#fde047';
          ctx.textAlign = 'center';
          ctx.fillText('MIXEL GRAND PRIX', 570, 46);

          // Green infield grass strips
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(0, 66, CANVAS_W, 24);
          ctx.fillRect(0, 328, CANVAS_W, 18);

          // 2. Red-and-white painted curbs
          for (let kx = -80; kx < CANVAS_W + 80; kx += 40) {
            const rx = kx - (st.trackScrollPx % 80);
            ctx.fillStyle = Math.floor((kx / 40)) % 2 === 0 ? '#ef4444' : '#f8fafc';
            ctx.fillRect(rx, 86, 40, 8);
            ctx.fillRect(rx, 322, 40, 8);
          }

          // 3. Asphalt Speedway Surface (y = 94..322)
          const roadGrad = ctx.createLinearGradient(0, 94, 0, 322);
          roadGrad.addColorStop(0, '#1e293b');
          roadGrad.addColorStop(0.5, '#334155');
          roadGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = roadGrad;
          ctx.fillRect(0, 94, CANVAS_W, 228);

          // Crisp Lane Dividers (4 lanes: 122, 179, 236, 293)
          ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
          for (const ly of [151, 208, 265]) {
            for (let lx = -80; lx < CANVAS_W + 80; lx += 80) {
              ctx.fillRect(lx - st.trackScrollPx, ly, 42, 4);
            }
          }

          // Checkered Finish Line approaching at end of race
          const metersToFinish = RACE_DISTANCE - st.playerProgress;
          if (metersToFinish < 110) {
            const fx = 210 + metersToFinish * 6;
            for (let cy = 94; cy < 322; cy += 16) {
              for (let col = 0; col < 2; col++) {
                ctx.fillStyle = (Math.floor(cy / 16) + col) % 2 === 0 ? '#ffffff' : '#0f172a';
                ctx.fillRect(fx + col * 14, cy, 14, 16);
              }
            }
          }

          // Smoke drift particles
          for (const s of st.smoke) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, s.life * 0.55);
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Rival Cars rendered relative to Player progress
          const laneYs = [122, 179, 236, 293];
          for (const r of st.rivals) {
            const relX = 210 + (r.progress - st.playerProgress) * 5.2;
            if (relX > -120 && relX < CANVAS_W + 120) {
              drawSportsCar(ctx, relX, laneYs[r.lane], r.bodyColor, r.stripeColor, r.number, false, timeSec);
            }
          }

          // Player Mixel GT Sports Car
          drawSportsCar(ctx, 210, st.playerLaneY, '#2563eb', '#ffffff', '1', st.boostTimer > 0, timeSec);

          // Word Prompt Badge floating cleanly above Player Car
          drawWordBadge(
            ctx,
            st.currentWord,
            typedRef.current,
            210,
            Math.max(106, st.playerLaneY - 40),
            st.boostTimer > 0 ? '#38bdf8' : '#fbbf24'
          );

          for (const pop of st.popups) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 17px "Outfit", sans-serif';
            ctx.fillStyle = '#38bdf8';
            ctx.textAlign = 'center';
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
          }

          // 4. Bottom Realistic Telemetry Dashboard (y = 342..400)
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 342, CANVAS_W, 58);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 342);
          ctx.lineTo(CANVAS_W, 342);
          ctx.stroke();

          // Mini RPM dial
          const rpmPct = Math.min(1, (st.playerSpeedKmh - 80) / 230);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(46, 374, 20, Math.PI, 0);
          ctx.stroke();
          ctx.strokeStyle = rpmPct > 0.7 ? '#38bdf8' : '#22c55e';
          ctx.beginPath();
          ctx.arc(46, 374, 20, Math.PI, Math.PI + rpmPct * Math.PI);
          ctx.stroke();

          // Speed & Gear text
          ctx.textAlign = 'left';
          ctx.font = 'bold 20px "JetBrains Mono", monospace';
          ctx.fillStyle = st.boostTimer > 0 ? '#38bdf8' : '#f8fafc';
          ctx.fillText(`${Math.round(st.playerSpeedKmh)} km/h`, 84, 371);
          ctx.font = '11px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#94a3b8';
          const gear = Math.min(6, Math.max(1, Math.floor(st.playerSpeedKmh / 48)));
          ctx.fillText(`GEAR ${gear} · STREAK ${st.streak}x`, 84, 389);

          // Live Position Badge
          const rank = 1 + st.rivals.filter((r) => r.progress > st.playerProgress).length;
          const rankLabel = rank === 1 ? '1ST' : rank === 2 ? '2ND' : rank === 3 ? '3RD' : '4TH';
          drawRoundedRect(ctx, 265, 353, 86, 36, 8);
          ctx.fillStyle = rank === 1 ? '#eab308' : '#1e293b';
          ctx.fill();
          ctx.font = 'bold 16px "Outfit", sans-serif';
          ctx.fillStyle = rank === 1 ? '#0f172a' : '#f8fafc';
          ctx.textAlign = 'center';
          ctx.fillText(`POS ${rankLabel}`, 308, 376);

          // Distance Track Bar for Current Lap
          const lapMeters = Math.round(st.playerProgress % RACE_DISTANCE);
          const pct = Math.min(1, lapMeters / RACE_DISTANCE);
          ctx.textAlign = 'left';
          ctx.font = '12px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText(`LAP ${st.lap} · ${lapMeters}m / ${RACE_DISTANCE}m`, 380, 364);
          drawRoundedRect(ctx, 380, 374, 412, 12, 6);
          ctx.fillStyle = '#1e293b';
          ctx.fill();
          if (pct > 0) {
            drawRoundedRect(ctx, 380, 374, Math.max(14, 412 * pct), 12, 6);
            ctx.fillStyle = '#38bdf8';
            ctx.fill();
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, difficulty, completeGame]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'PLAYING' && timeLeft === 0) {
      const won = stateRef.current.rivals.every((r) => stateRef.current.playerProgress >= r.progress);
      completeGame(won);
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
        st.streak += 1;
        const laneChoices = [122, 179, 236, 293];
        st.targetLaneY = laneChoices[Math.floor(Math.random() * laneChoices.length)];
        const pts = st.currentWord.length * 25 + st.streak * 10;
        st.score += pts;
        st.wordsCleared += 1;
        st.popups.push({ x: 210, y: st.playerLaneY - 55, text: `NITRO! +${pts}`, life: 1 });
        setScore(st.score);
        st.currentWord = pickRaceWord(difficulty, st.currentWord);
        typedRef.current = '';
        setTyped('');
      } else if (clean.length > 0 && !st.currentWord.startsWith(clean)) {
        st.streak = 0;
      }
    },
    [phase, difficulty]
  );

  useCanvasTypingInput(phase, inputRef, processInput, typed);

  return (
    <GameFrame
      title="Turbo Car Racing"
      subtitle="Shift gears on a live 4-lane speedway! Type road boost words cleanly to weave past rival sports cars and take 1st place."
      instructions={[
        'Watch the glowing race word hovering above your blue #1 Mixel GT car.',
        'Type each word cleanly to trigger blue nitro flames, tire smoke, and high-speed overtakes.',
        'Reach the 1,200m checkered finish line in 1st place to claim the trophy bonus!',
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
              Pit Stop Pause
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
        placeholder="Type racing boost word..."
        className="mt-3 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 font-mono-typing text-base focus:border-blue-600 focus:outline-none"
      />
    </GameFrame>
  );
};
