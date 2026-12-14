import { ACHIEVEMENTS_CATALOG, ALL_LESSONS, CURRICULUM_LEVELS } from '../data/curriculum';
import {
  AppDatabaseState,
  AppSettings,
  CertificateRecord,
  ChildProfile,
  PracticeSession,
} from '../types/mixel';

const STORAGE_KEY = 'mixel_typing_app_db_v1';
const IDB_NAME = 'MixelTypingLocalDB';
const IDB_STORE = 'appState';
const IDB_KEY = 'primary';

export function getIsoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function hashPin(pin: string): string {
  // Deterministic lightweight offline hash for local parent PIN
  let h = 2166136261;
  for (let i = 0; i < pin.length; i++) {
    h ^= pin.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `mxpin_${(h >>> 0).toString(16)}`;
}

export const AVATAR_OPTIONS = [
  {
    id: 'leo',
    label: 'Leo (Glasses & Blue Sweater)',
    src: '/src/assets/images/avatar_explorer_leo_1797243617635.jpg',
    bg: 'bg-blue-100 dark:bg-blue-950',
  },
  {
    id: 'maya',
    label: 'Maya (Braids & Headband)',
    src: '/src/assets/images/avatar_explorer_maya_1797243617630.jpg',
    bg: 'bg-purple-100 dark:bg-purple-950',
  },
  {
    id: 'mixel',
    label: 'Mixel Owl',
    src: '/src/assets/images/mixel_mascot_happy_1797243617875.jpg',
    bg: 'bg-orange-100 dark:bg-orange-950',
  },
  {
    id: 'trophy',
    label: 'Golden Star',
    src: '/src/assets/images/badge_mixel_champion_1797243616589.jpg',
    bg: 'bg-amber-100 dark:bg-amber-950',
  },
];

export function getAvatarUrl(avatarId: string, customUrl?: string): string {
  if (customUrl) return customUrl;
  return AVATAR_OPTIONS.find((a) => a.id === avatarId)?.src || AVATAR_OPTIONS[0].src;
}

export function createDefaultSettings(): AppSettings {
  return {
    theme: 'light',
    highContrast: false,
    textSize: 'md',
    dyslexiaFont: false,
    typingSounds: true,
    soundVolume: 0.6,
    backgroundMusic: false,
    musicVolume: 0.25,
    muted: false,
    voiceCoach: true,
    voiceRate: 0.95,
    reducedAnimations: false,
    keyboardLayout: 'qwerty_us',
    showFingerGuides: true,
  };
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createNewProfile(params: {
  id?: string;
  name: string;
  age: number;
  avatarId: string;
  learningLevel?: ChildProfile['learningLevel'];
  dailyMinutesTarget?: number;
  targetWpm?: number;
}): ChildProfile {
  const today = getTodayIso();
  return {
    id: params.id || `prof_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || 'Student',
    avatarId: params.avatarId || 'leo',
    age: Math.max(4, Math.min(99, params.age || 9)),
    learningLevel: params.learningLevel || 'Beginner',
    preferredTheme: 'light',
    goals: {
      dailyMinutesTarget: params.dailyMinutesTarget || 15,
      dailyPracticeLimitMinutes: 0,
      targetWpm: params.targetWpm || 25,
      targetAccuracy: 92,
    },
    currentWpm: 0,
    bestWpm: 0,
    averageWpm: 0,
    currentAccuracy: 100,
    totalPracticeSeconds: 0,
    stars: 0,
    streakDays: 1,
    lastActiveDate: today,
    completedLessonIds: [],
    unlockedAchievementIds: [],
    certificates: [],
    sessions: [],
    gameScores: {},
    keyStats: {},
    wordErrors: {},
    assignedTasks: [],
    creativeStories: [],
  };
}

export function createInitialDatabase(): AppDatabaseState {
  const today = getTodayIso();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

  const leo: ChildProfile = {
    ...createNewProfile({
      id: 'prof_leo',
      name: 'Leo',
      age: 9,
      avatarId: 'leo',
      learningLevel: 'Beginner',
      dailyMinutesTarget: 15,
      targetWpm: 25,
    }),
    currentWpm: 21,
    bestWpm: 26,
    averageWpm: 19,
    currentAccuracy: 93,
    totalPracticeSeconds: 1840,
    stars: 145,
    streakDays: 3,
    lastActiveDate: today,
    completedLessonIds: ['l1_sections', 'l1_space_enter_back', 'l1_modifiers_nav', 'l2_letters_map', 'l3_fj_guides'],
    unlockedAchievementIds: ['first_lesson', 'streak_keeper'],
    sessions: [
      {
        id: 'sess_seed_1',
        profileId: 'prof_leo',
        timestamp: `${twoDaysAgo}T16:15:00.000Z`,
        mode: 'guided',
        lessonId: 'l1_sections',
        title: 'Understanding Keyboard Sections & Alphabet Keys',
        wpm: 15,
        grossWpm: 16,
        cpm: 75,
        accuracy: 91,
        errorRate: 9,
        correctChars: 68,
        incorrectChars: 4,
        totalWords: 14,
        durationSec: 120,
        passed: true,
      },
      {
        id: 'sess_seed_2',
        profileId: 'prof_leo',
        timestamp: `${yesterday}T16:40:00.000Z`,
        mode: 'guided',
        lessonId: 'l2_letters_map',
        title: 'Identifying Letters & Key Positions',
        wpm: 19,
        grossWpm: 21,
        cpm: 95,
        accuracy: 92,
        errorRate: 8,
        correctChars: 90,
        incorrectChars: 5,
        totalWords: 18,
        durationSec: 150,
        passed: true,
      },
      {
        id: 'sess_seed_3',
        profileId: 'prof_leo',
        timestamp: `${today}T09:10:00.000Z`,
        mode: 'guided',
        lessonId: 'l3_fj_guides',
        title: 'The F and J Guide Keys & Home Row',
        wpm: 21,
        grossWpm: 22,
        cpm: 105,
        accuracy: 93,
        errorRate: 7,
        correctChars: 112,
        incorrectChars: 6,
        totalWords: 22,
        durationSec: 180,
        passed: true,
      },
    ],
    keyStats: {
      a: { attempts: 38, errors: 1, totalTimeMs: 9200 },
      s: { attempts: 34, errors: 2, totalTimeMs: 8800 },
      d: { attempts: 30, errors: 1, totalTimeMs: 7400 },
      f: { attempts: 42, errors: 1, totalTimeMs: 9500 },
      j: { attempts: 40, errors: 2, totalTimeMs: 9600 },
      p: { attempts: 18, errors: 4, totalTimeMs: 9100 },
      q: { attempts: 14, errors: 3, totalTimeMs: 7900 },
    },
    wordErrors: {
      quiet: { word: 'quiet', errors: 2, attempts: 5 },
      tulips: { word: 'tulips', errors: 2, attempts: 4 },
    },
    assignedTasks: [
      {
        id: 'task_seed_1',
        lessonId: 'l4_left_asdf',
        title: 'Left-Hand Home Row: A S D F G',
        targetWpm: 16,
        targetAccuracy: 92,
        assignedAt: today,
        completed: false,
      },
    ],
  };

  const maya: ChildProfile = {
    ...createNewProfile({
      id: 'prof_maya',
      name: 'Maya',
      age: 11,
      avatarId: 'maya',
      learningLevel: 'Intermediate',
      dailyMinutesTarget: 20,
      targetWpm: 38,
    }),
    currentWpm: 34,
    bestWpm: 39,
    averageWpm: 32,
    currentAccuracy: 96,
    totalPracticeSeconds: 4200,
    stars: 310,
    streakDays: 5,
    lastActiveDate: today,
    completedLessonIds: ALL_LESSONS.slice(0, 11).map((l) => l.id),
    unlockedAchievementIds: ['first_lesson', 'keyboard_explorer', 'home_row_hero', 'accuracy_champion', 'speed_star'],
    certificates: [
      {
        id: 'cert_seed_maya',
        certificateNumber: 'MX-2026-0418',
        profileId: 'prof_maya',
        studentName: 'Maya',
        levelTitle: 'Beginner Foundations Examination',
        wpm: 34,
        accuracy: 96,
        achievedAt: yesterday,
      },
    ],
    sessions: [
      {
        id: 'sess_maya_1',
        profileId: 'prof_maya',
        timestamp: `${yesterday}T15:20:00.000Z`,
        mode: 'examination',
        title: 'Beginner Foundations Examination',
        wpm: 34,
        grossWpm: 35,
        cpm: 170,
        accuracy: 96,
        errorRate: 4,
        correctChars: 240,
        incorrectChars: 7,
        totalWords: 48,
        durationSec: 60,
        passed: true,
      },
    ],
  };

  return {
    version: 1,
    activeProfileId: leo.id,
    parentPinHash: hashPin('1234'),
    profiles: [leo, maya],
    settings: createDefaultSettings(),
  };
}

function writeIndexedDbMirror(state: AppDatabaseState) {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return;
  try {
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, IDB_KEY);
    };
  } catch {
    // Ignore IDB errors in restricted environments
  }
}

export function loadDatabase(): AppDatabaseState {
  if (typeof window === 'undefined') return createInitialDatabase();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createInitialDatabase();
      saveDatabase(init);
      return init;
    }
    const parsed = JSON.parse(raw) as AppDatabaseState;
    if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      const init = createInitialDatabase();
      saveDatabase(init);
      return init;
    }
    return {
      ...parsed,
      settings: {
        ...createDefaultSettings(),
        ...parsed.settings,
      },
    };
  } catch {
    const init = createInitialDatabase();
    saveDatabase(init);
    return init;
  }
}

export function saveDatabase(state: AppDatabaseState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    writeIndexedDbMirror(state);
  } catch (err) {
    console.error('Failed to save Mixel database locally:', err);
  }
}

export function evaluateUnlockedAchievements(profile: ChildProfile): string[] {
  const unlocked = new Set(profile.unlockedAchievementIds);
  const completed = new Set(profile.completedLessonIds);

  if (completed.size >= 1) unlocked.add('first_lesson');

  const level1And2 = ALL_LESSONS.filter((l) => l.levelNumber <= 2).every((l) => completed.has(l.id));
  if (level1And2) unlocked.add('keyboard_explorer');

  const level4 = ALL_LESSONS.filter((l) => l.levelNumber === 4).every((l) => completed.has(l.id));
  if (level4) unlocked.add('home_row_hero');

  const levels456 = ALL_LESSONS.filter((l) => l.levelNumber >= 4 && l.levelNumber <= 6).every((l) =>
    completed.has(l.id)
  );
  if (levels456) unlocked.add('alphabet_master');

  if (profile.sessions.some((s) => s.accuracy >= 97)) unlocked.add('accuracy_champion');
  if (profile.sessions.some((s) => s.wpm >= 35 && s.accuracy >= 90)) unlocked.add('speed_star');

  const uniqueGamesPlayed = Object.keys(profile.gameScores).length;
  if (uniqueGamesPlayed >= 4) unlocked.add('typing_ninja');
  if (uniqueGamesPlayed >= 12) unlocked.add('game_all_star');

  if (profile.streakDays >= 3) unlocked.add('streak_keeper');
  if (
    profile.creativeStories.length >= 1 ||
    profile.sessions.some((s) => s.title.startsWith('Story:'))
  ) {
    unlocked.add('story_weaver');
  }
  if (profile.certificates.length >= 1) unlocked.add('certified_typist');
  if (completed.size >= 15 && profile.bestWpm >= 45) unlocked.add('mixel_champion');

  return Array.from(unlocked);
}

export function applySessionToProfile(
  profile: ChildProfile,
  session: PracticeSession,
  keyDeltas?: Record<string, { attempts: number; errors: number; totalTimeMs: number }>,
  wordDeltas?: Record<string, { errors: number; attempts: number }>,
  newCertificate?: CertificateRecord
): { updatedProfile: ChildProfile; newlyUnlockedIds: string[] } {
  const today = getTodayIso();
  let streakDays = profile.streakDays;
  if (profile.lastActiveDate !== today) {
    const prev = new Date(profile.lastActiveDate).getTime();
    const now = new Date(today).getTime();
    const diffDays = Math.round((now - prev) / 86400000);
    streakDays = diffDays === 1 ? profile.streakDays + 1 : 1;
  }

  const nextSessions = [...profile.sessions, session];
  const avgWpm = Math.round(
    nextSessions.reduce((acc, s) => acc + s.wpm, 0) / Math.max(1, nextSessions.length)
  );

  const nextCompleted = new Set(profile.completedLessonIds);
  if (session.lessonId && session.passed) {
    nextCompleted.add(session.lessonId);
  }

  const nextKeyStats = { ...profile.keyStats };
  if (keyDeltas) {
    Object.entries(keyDeltas).forEach(([k, d]) => {
      const prev = nextKeyStats[k] || { attempts: 0, errors: 0, totalTimeMs: 0 };
      nextKeyStats[k] = {
        attempts: prev.attempts + d.attempts,
        errors: prev.errors + d.errors,
        totalTimeMs: prev.totalTimeMs + d.totalTimeMs,
      };
    });
  }

  const nextWordErrors = { ...profile.wordErrors };
  if (wordDeltas) {
    Object.entries(wordDeltas).forEach(([w, d]) => {
      const prev = nextWordErrors[w] || { word: w, errors: 0, attempts: 0 };
      nextWordErrors[w] = {
        word: w,
        errors: prev.errors + d.errors,
        attempts: prev.attempts + d.attempts,
      };
    });
  }

  const nextTasks = profile.assignedTasks.map((t) =>
    t.lessonId === session.lessonId && session.passed ? { ...t, completed: true } : t
  );

  const nextCerts = newCertificate
    ? [...profile.certificates, newCertificate]
    : [...profile.certificates];

  // Auto-award Performance Certificate for newly completed Curriculum Levels (Section 19.H)
  if (session.lessonId && session.passed) {
    const completedLevel = CURRICULUM_LEVELS.find((lvl) =>
      lvl.lessons.some((l) => l.id === session.lessonId) &&
      lvl.lessons.every((l) => nextCompleted.has(l.id))
    );
    if (completedLevel) {
      const levelCertTitle = `Level ${completedLevel.levelNumber}: ${completedLevel.title}`;
      const alreadyHasLevelCert = nextCerts.some((c) => c.levelTitle === levelCertTitle);
      if (!alreadyHasLevelCert) {
        nextCerts.push({
          id: `cert_lvl_${completedLevel.levelNumber}_${Date.now()}`,
          certificateNumber: `MX-LVL${completedLevel.levelNumber}-${String(Math.floor(1000 + Math.random() * 9000))}`,
          profileId: profile.id,
          studentName: profile.name,
          levelTitle: levelCertTitle,
          wpm: session.wpm,
          accuracy: session.accuracy,
          achievedAt: today,
        });
      }
    }
  }

  const baseStarsEarned = session.passed ? 15 : 5;
  const currentWeek = getIsoWeekKey();
  const isWeeklyChallenge = session.title.toLowerCase().includes('weekly challenge');

  const candidate: ChildProfile = {
    ...profile,
    currentWpm: session.wpm,
    bestWpm: Math.max(profile.bestWpm, session.wpm),
    averageWpm: avgWpm,
    currentAccuracy: session.accuracy,
    totalPracticeSeconds: profile.totalPracticeSeconds + session.durationSec,
    stars: profile.stars + baseStarsEarned,
    streakDays,
    lastActiveDate: today,
    completedLessonIds: Array.from(nextCompleted),
    sessions: nextSessions,
    keyStats: nextKeyStats,
    wordErrors: nextWordErrors,
    assignedTasks: nextTasks,
    certificates: nextCerts,
    dailyChallengeCompletedDate:
      session.mode === 'daily_challenge' && session.passed
        ? today
        : profile.dailyChallengeCompletedDate,
    weeklyChallengeCompletedWeek:
      isWeeklyChallenge && session.passed
        ? currentWeek
        : profile.weeklyChallengeCompletedWeek,
  };

  const prevSet = new Set(profile.unlockedAchievementIds);
  const nextAchievements = evaluateUnlockedAchievements(candidate);
  const newlyUnlockedIds = nextAchievements.filter((id) => !prevSet.has(id));
  const bonusStars = newlyUnlockedIds.reduce((sum, id) => {
    const badge = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
    return sum + (badge?.stars || 25);
  }, 0);

  return {
    updatedProfile: {
      ...candidate,
      unlockedAchievementIds: nextAchievements,
      stars: candidate.stars + bonusStars,
    },
    newlyUnlockedIds,
  };
}

export function exportProfileCsv(profile: ChildProfile): string {
  const headers = [
    'Session Date',
    'Student Name',
    'Mode',
    'Activity Title',
    'Net WPM',
    'Gross WPM',
    'CPM',
    'Accuracy (%)',
    'Error Rate (%)',
    'Correct Chars',
    'Incorrect Chars',
    'Words Typed',
    'Duration (sec)',
    'Passed',
  ];
  const rows = profile.sessions.map((s) => [
    s.timestamp,
    `"${profile.name.replace(/"/g, '""')}"`,
    s.mode,
    `"${s.title.replace(/"/g, '""')}"`,
    s.wpm,
    s.grossWpm,
    s.cpm,
    s.accuracy,
    s.errorRate,
    s.correctChars,
    s.incorrectChars,
    s.totalWords,
    s.durationSec,
    s.passed ? 'Yes' : 'No',
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function getTodayPracticeSeconds(profile: ChildProfile): number {
  const today = getTodayIso();
  return profile.sessions
    .filter((s) => s.timestamp.slice(0, 10) === today)
    .reduce((sum, s) => sum + s.durationSec, 0);
}

// Offline AES-GCM Encrypted Backup Helpers via Web Crypto API
async function deriveBackupKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 60000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function createEncryptedBackup(
  state: AppDatabaseState,
  passphrase: string
): Promise<string> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveBackupKey(passphrase, salt);
  const plain = new TextEncoder().encode(JSON.stringify(state));
  const cipher = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plain
  );
  return JSON.stringify({
    format: 'MIXEL_ENCRYPTED_BACKUP_V1',
    createdAt: new Date().toISOString(),
    salt: toBase64(salt),
    iv: toBase64(iv),
    payload: toBase64(new Uint8Array(cipher)),
  });
}

export async function restoreEncryptedBackup(
  rawJson: string,
  passphrase: string
): Promise<AppDatabaseState> {
  const parsed = JSON.parse(rawJson);
  if (parsed.format !== 'MIXEL_ENCRYPTED_BACKUP_V1') {
    throw new Error('Unrecognised backup format.');
  }
  const salt = fromBase64(parsed.salt);
  const iv = fromBase64(parsed.iv);
  const payload = fromBase64(parsed.payload);
  const key = await deriveBackupKey(passphrase, salt);
  const plainBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    payload as BufferSource
  );
  const decoded = JSON.parse(new TextDecoder().decode(plainBuf)) as AppDatabaseState;
  if (!decoded || !Array.isArray(decoded.profiles)) {
    throw new Error('Backup data is incomplete.');
  }
  return decoded;
}
