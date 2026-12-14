export type NavSection =
  | 'home'
  | 'profile'
  | 'learn'
  | 'academy'
  | 'practice'
  | 'games'
  | 'tests'
  | 'progress'
  | 'achievements'
  | 'certificates'
  | 'stories'
  | 'settings'
  | 'parent'
  | 'help';

export type LearningMode =
  | 'guided'
  | 'free'
  | 'timed'
  | 'accuracy'
  | 'speed'
  | 'games'
  | 'examination'
  | 'parent_assigned'
  | 'daily_challenge'
  | 'revision';

export type KeyboardLayoutId = 'qwerty_us' | 'qwerty_uk' | 'qwertz';

export type FingerId =
  | 'left_pinky'
  | 'left_ring'
  | 'left_middle'
  | 'left_index'
  | 'left_thumb'
  | 'right_thumb'
  | 'right_index'
  | 'right_middle'
  | 'right_ring'
  | 'right_pinky';

export type KeyboardRow = 'number' | 'top' | 'home' | 'bottom' | 'space' | 'control';

export interface KeyStats {
  attempts: number;
  errors: number;
  totalTimeMs: number;
}

export interface WordErrorStats {
  word: string;
  errors: number;
  attempts: number;
}

export interface PracticeSession {
  id: string;
  profileId: string;
  timestamp: string;
  mode: LearningMode;
  lessonId?: string;
  title: string;
  wpm: number;
  grossWpm: number;
  cpm: number;
  accuracy: number;
  errorRate: number;
  correctChars: number;
  incorrectChars: number;
  totalWords: number;
  durationSec: number;
  passed: boolean;
}

export interface CertificateRecord {
  id: string;
  certificateNumber: string;
  profileId: string;
  studentName: string;
  levelTitle: string;
  wpm: number;
  accuracy: number;
  achievedAt: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'milestone' | 'accuracy' | 'speed' | 'mastery' | 'games' | 'streak';
  stars: number;
  requirementLabel: string;
}

export interface GameHighScore {
  gameId: string;
  bestScore: number;
  bestWpm: number;
  plays: number;
  starsEarned: number;
  lastPlayedAt: string;
}

export interface CreativeStory {
  id: string;
  title: string;
  content: string;
  wordCount: number;
  updatedAt: string;
}

export interface AssignedTask {
  id: string;
  lessonId: string;
  title: string;
  targetWpm: number;
  targetAccuracy: number;
  assignedAt: string;
  completed: boolean;
}

export interface LearningGoals {
  dailyMinutesTarget: number;
  dailyPracticeLimitMinutes: number; // 0 = unlimited
  targetWpm: number;
  targetAccuracy: number;
}

export interface ChildProfile {
  id: string;
  name: string;
  avatarId: string;
  customAvatarDataUrl?: string;
  age: number;
  learningLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'Explorer';
  preferredTheme: 'light' | 'dark';
  goals: LearningGoals;
  currentWpm: number;
  bestWpm: number;
  averageWpm: number;
  currentAccuracy: number;
  totalPracticeSeconds: number;
  stars: number;
  streakDays: number;
  lastActiveDate: string;
  completedLessonIds: string[];
  unlockedAchievementIds: string[];
  certificates: CertificateRecord[];
  sessions: PracticeSession[];
  gameScores: Record<string, GameHighScore>;
  keyStats: Record<string, KeyStats>;
  wordErrors: Record<string, WordErrorStats>;
  assignedTasks: AssignedTask[];
  creativeStories: CreativeStory[];
  dailyChallengeCompletedDate?: string;
  weeklyChallengeCompletedWeek?: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  highContrast: boolean;
  textSize: 'sm' | 'md' | 'lg' | 'xl';
  dyslexiaFont: boolean;
  typingSounds: boolean;
  soundVolume: number; // 0 to 1
  backgroundMusic: boolean;
  musicVolume: number; // 0 to 1
  muted: boolean;
  voiceCoach: boolean;
  voiceRate: number; // 0.7 to 1.3
  reducedAnimations: boolean;
  keyboardLayout: KeyboardLayoutId;
  showFingerGuides: boolean;
}

export interface CurriculumLesson {
  id: string;
  levelNumber: number;
  order: number;
  title: string;
  subtitle: string;
  row: KeyboardRow;
  focusKeys: string[];
  explanation: string[];
  tips: string[];
  demonstrationSequence: string;
  warmUpText: string;
  practiceText: string;
  assessmentText: string;
  targetWpm: number;
  targetAccuracy: number;
}

export interface CurriculumLevel {
  levelNumber: number;
  title: string;
  description: string;
  badgeTitle: string;
  lessons: CurriculumLesson[];
}

export interface StoryPassage {
  id: string;
  title: string;
  category: string;
  readingLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  text: string;
}

export interface DictionaryWord {
  word: string;
  partOfSpeech: string;
  difficulty: 'Easy' | 'Medium' | 'Challenging';
  definition: string;
  example: string;
}

export interface ShortcutLesson {
  id: string;
  combo: string[];
  display: string;
  name: string;
  description: string;
  practicePrompt: string;
}

export interface TypingTestSpec {
  id: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Professional' | 'Custom';
  title: string;
  durationSec: number;
  minWpm: number;
  minAccuracy: number;
  description: string;
  passage: string;
}

export interface AppDatabaseState {
  version: number;
  activeProfileId: string;
  parentPinHash: string;
  profiles: ChildProfile[];
  settings: AppSettings;
}
