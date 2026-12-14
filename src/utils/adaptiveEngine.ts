import { ALL_LESSONS } from '../data/curriculum';
import { ChildProfile, CurriculumLesson, KeyboardRow } from '../types/mixel';

export interface AdaptiveAnalysis {
  weakKeys: Array<{ key: string; errorRate: number; avgMs: number; attempts: number }>;
  slowKeys: Array<{ key: string; avgMs: number; attempts: number }>;
  weakRows: Array<{ row: Exclude<KeyboardRow, 'space' | 'control'>; accuracy: number; attempts: number }>;
  frequentMistypedWords: Array<{ word: string; errors: number }>;
  priorityFocus: 'accuracy' | 'speed' | 'balanced';
  recommendedMode: 'accuracy' | 'guided' | 'speed' | 'revision';
  headline: string;
  explanation: string;
  customDrillTitle: string;
  customDrillText: string;
  recommendedLesson: CurriculumLesson;
}

const ROW_KEY_MAP: Record<Exclude<KeyboardRow, 'space' | 'control'>, string[]> = {
  number: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  top: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  home: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  bottom: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
};

const WORD_BANK_BY_LETTER: Record<string, string[]> = {
  a: ['apple', 'always', 'amazing', 'anchor', 'animal', 'autumn'],
  b: ['bright', 'basket', 'branch', 'button', 'butter', 'bridge'],
  c: ['candle', 'circle', 'castle', 'copper', 'clever', 'clover'],
  d: ['dolphin', 'desert', 'dragon', 'double', 'dream', 'garden'],
  e: ['emerald', 'energy', 'evening', 'engine', 'eagle', 'gentle'],
  f: ['forest', 'friend', 'feather', 'falcon', 'flute', 'flower'],
  g: ['garden', 'gentle', 'galaxy', 'golden', 'giraffe', 'glow'],
  h: ['harbour', 'harmony', 'horizon', 'happy', 'helmet', 'hollow'],
  i: ['island', 'indigo', 'insect', 'inside', 'invent', 'ignite'],
  j: ['jungle', 'jacket', 'jigsaw', 'joyful', 'journey', 'jasmine'],
  k: ['keyboard', 'kettle', 'kindly', 'kingdom', 'kitten', 'knapsack'],
  l: ['lantern', 'library', 'lemon', 'ladder', 'lively', 'little'],
  m: ['mountain', 'morning', 'meadow', 'marble', 'monkey', 'muffin'],
  n: ['notebook', 'nature', 'nebula', 'nectar', 'narrow', 'nickel'],
  o: ['orange', 'ocean', 'orchid', 'orbit', 'otter', 'outlook'],
  p: ['planet', 'pencil', 'penguin', 'purple', 'puzzle', 'pepper'],
  q: ['quiet', 'quest', 'quartz', 'quilt', 'quiver', 'question'],
  r: ['rainbow', 'river', 'rocket', 'ribbon', 'rabbit', 'rhythm'],
  s: ['silver', 'sunbeam', 'summer', 'sailor', 'simple', 'stream'],
  t: ['turtle', 'treasure', 'timber', 'ticket', 'tulip', 'thunder'],
  u: ['umbrella', 'unicorn', 'useful', 'upward', 'unique', 'utensil'],
  v: ['valley', 'velvet', 'violet', 'vessel', 'voyage', 'village'],
  w: ['window', 'whisper', 'willow', 'winter', 'wonder', 'walnut'],
  x: ['xylophone', 'exact', 'explore', 'express', 'oxygen', 'boxcar'],
  y: ['yellow', 'young', 'yonder', 'yogurt', 'yearly', 'yawn'],
  z: ['zebra', 'zephyr', 'zigzag', 'zenith', 'puzzle', 'breeze'],
};

export function analyzeProfileAdaptively(profile: ChildProfile): AdaptiveAnalysis {
  const keyEntries = Object.entries(profile.keyStats)
    .filter(([k, s]) => k.length === 1 && k !== ' ' && s.attempts >= 3)
    .map(([key, stats]) => ({
      key,
      attempts: stats.attempts,
      errorRate: Math.round((stats.errors / stats.attempts) * 100),
      avgMs: Math.round(stats.totalTimeMs / stats.attempts),
    }));

  const weakKeys = [...keyEntries]
    .filter((k) => k.errorRate >= 8)
    .sort((a, b) => b.errorRate - a.errorRate || b.attempts - a.attempts)
    .slice(0, 6);

  const slowKeys = [...keyEntries]
    .filter((k) => k.avgMs > 420)
    .sort((a, b) => b.avgMs - a.avgMs)
    .slice(0, 6);

  const rowNames: Array<Exclude<KeyboardRow, 'space' | 'control'>> = [
    'home',
    'top',
    'bottom',
    'number',
  ];

  const weakRows = rowNames
    .map((row) => {
      const keys = ROW_KEY_MAP[row];
      let attempts = 0;
      let errors = 0;
      keys.forEach((k) => {
        const st = profile.keyStats[k];
        if (st) {
          attempts += st.attempts;
          errors += st.errors;
        }
      });
      const accuracy = attempts > 0 ? Math.round(((attempts - errors) / attempts) * 100) : 100;
      return { row, accuracy, attempts };
    })
    .filter((r) => r.attempts >= 5)
    .sort((a, b) => a.accuracy - b.accuracy);

  const frequentMistypedWords = Object.values(profile.wordErrors)
    .filter((w) => w.errors > 0)
    .sort((a, b) => b.errors - a.errors)
    .slice(0, 6)
    .map((w) => ({ word: w.word, errors: w.errors }));

  // Recommend next incomplete lesson or row-targeted lesson
  const nextIncomplete =
    ALL_LESSONS.find((l) => !profile.completedLessonIds.includes(l.id)) ||
    ALL_LESSONS[ALL_LESSONS.length - 1];

  let recommendedLesson = nextIncomplete;
  if (weakRows.length > 0 && weakRows[0].accuracy < 89) {
    const rowMatch = ALL_LESSONS.find((l) => l.row === weakRows[0].row);
    if (rowMatch) recommendedLesson = rowMatch;
  }

  // Decide priority: accuracy first if < 90%
  const lowAccuracy = profile.currentAccuracy > 0 && profile.currentAccuracy < 90;
  const priorityFocus: AdaptiveAnalysis['priorityFocus'] = lowAccuracy
    ? 'accuracy'
    : profile.currentWpm < 22
    ? 'balanced'
    : 'speed';

  const recommendedMode: AdaptiveAnalysis['recommendedMode'] = lowAccuracy
    ? 'accuracy'
    : weakKeys.length > 0
    ? 'revision'
    : profile.completedLessonIds.length < ALL_LESSONS.length
    ? 'guided'
    : 'speed';

  // Dynamically generate custom drill text targeting weak letters & words
  const targetLetters = weakKeys.map((k) => k.key.toLowerCase()).filter((k) => /[a-z]/.test(k));
  const drillWords: string[] = [];

  if (targetLetters.length > 0) {
    targetLetters.slice(0, 3).forEach((letter) => {
      const bank = WORD_BANK_BY_LETTER[letter] || ['practice', 'steady', 'focus'];
      drillWords.push(...bank.slice(0, 4));
    });
  }

  if (frequentMistypedWords.length > 0) {
    frequentMistypedWords.slice(0, 3).forEach((w) => {
      drillWords.push(w.word, w.word);
    });
  }

  if (drillWords.length < 8) {
    drillWords.push(
      'steady',
      'rhythm',
      'pencil',
      'bright',
      'garden',
      'castle',
      'friend',
      'planet',
      'silver',
      'window'
    );
  }

  const customDrillTitle =
    targetLetters.length > 0
      ? `Targeted Focus Drill: Keys ${targetLetters.slice(0, 3).map((l) => l.toUpperCase()).join(', ')}`
      : weakRows.length > 0 && weakRows[0].accuracy < 92
      ? `Row Reinforcement: ${weakRows[0].row.toUpperCase()} Row`
      : 'Adaptive Fluency Builder';

  const customDrillText = drillWords.slice(0, 16).join(' ');

  let headline = 'Ready for your next guided lesson!';
  let explanation =
    'Mixel is tracking your key accuracy and speed offline to tailor exercises just for you.';

  if (lowAccuracy) {
    headline = 'Let’s sharpen accuracy before pushing speed.';
    explanation = `Your recent accuracy is ${profile.currentAccuracy}%. Practising calmly in Accuracy Mode will help your fingers build clean muscle memory.`;
  } else if (weakKeys.length > 0) {
    const topWeak = weakKeys[0];
    headline = `Extra practice ready for the "${topWeak.key.toUpperCase()}" key.`;
    explanation = `Mixel noticed ${topWeak.errorRate}% slips on "${topWeak.key.toUpperCase()}". A quick targeted drill will turn it into one of your strongest keys.`;
  } else if (weakRows.length > 0 && weakRows[0].accuracy < 92) {
    headline = `Strengthen your ${weakRows[0].row} row coordination.`;
    explanation = `Your ${weakRows[0].row} row accuracy is ${weakRows[0].accuracy}%. Try the recommended ${weakRows[0].row}-row exercise next.`;
  } else if (profile.sessions.length >= 3) {
    headline = 'Great precision! Time to gently build speed.';
    explanation = `You are holding ${profile.currentAccuracy}% accuracy at ${profile.currentWpm} WPM. Try Speed Mode or a timed challenge!`;
  }

  return {
    weakKeys,
    slowKeys,
    weakRows,
    frequentMistypedWords,
    priorityFocus,
    recommendedMode,
    headline,
    explanation,
    customDrillTitle,
    customDrillText,
    recommendedLesson,
  };
}

export interface DailyPlanItem {
  id: string;
  title: string;
  subtitle: string;
  durationMin: number;
  actionSection: 'learn' | 'practice' | 'games' | 'stories';
}

export function generateDailyPracticePlanner(profile: ChildProfile): DailyPlanItem[] {
  const analysis = analyzeProfileAdaptively(profile);
  const isYoung = profile.age <= 8;

  return [
    {
      id: 'plan_warmup',
      title: analysis.weakKeys.length > 0
        ? `Warm-Up: "${analysis.weakKeys[0].key.toUpperCase()}" Accuracy Drill`
        : 'Warm-Up: Home Row Rhythm Check',
      subtitle: isYoung ? 'Gentle 2-minute finger wake-up' : '3-minute precision warm-up',
      durationMin: isYoung ? 2 : 3,
      actionSection: 'practice',
    },
    {
      id: 'plan_lesson',
      title: `Curriculum: ${analysis.recommendedLesson.title}`,
      subtitle: `Level ${analysis.recommendedLesson.levelNumber} · Target ${analysis.recommendedLesson.targetWpm} WPM`,
      durationMin: isYoung ? 5 : 7,
      actionSection: 'learn',
    },
    {
      id: 'plan_game',
      title: isYoung ? 'Play: Mixel Balloon Pop' : 'Play: Space Typing Adventure',
      subtitle: 'Reinforce speed through interactive play',
      durationMin: 4,
      actionSection: 'games',
    },
    {
      id: 'plan_story',
      title: 'Story Typing: Read & Type an Offline Story',
      subtitle: 'Build natural sentence flow and spelling confidence',
      durationMin: 4,
      actionSection: 'stories',
    },
  ];
}
