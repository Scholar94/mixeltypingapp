import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  FileBadge,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Home,
  Keyboard,
  Menu,
  PenTool,
  Settings as SettingsIcon,
  Shield,
  Sparkles,
  Timer,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from './data/curriculum';
import {
  AppDatabaseState,
  AppSettings,
  CertificateRecord,
  ChildProfile,
  CreativeStory,
  LearningMode,
  NavSection,
  PracticeSession,
} from './types/mixel';
import { soundEngine } from './utils/soundEngine';
import { voiceCoach } from './utils/voiceCoach';
import {
  applySessionToProfile,
  createNewProfile,
  evaluateUnlockedAchievements,
  getAvatarUrl,
  getTodayPracticeSeconds,
  loadDatabase,
  saveDatabase,
} from './utils/storage';
import { TypingGamesHub } from './components/games/TypingGamesHub';
import { GameResult } from './components/games/ArcadeActionGames';
import { HomeView } from './components/views/HomeView';
import { ProfileView } from './components/views/ProfileView';
import { CurriculumView } from './components/views/CurriculumView';
import { KeyboardAcademyView } from './components/views/KeyboardAcademyView';
import { PracticeView } from './components/views/PracticeView';
import { TypingTestsView } from './components/views/TypingTestsView';
import { ProgressAnalyticsView } from './components/views/ProgressAnalyticsView';
import { AchievementsView, CertificatesView } from './components/views/AchievementsAndCertificatesView';
import { StoryTypingView } from './components/views/StoryTypingView';
import { SettingsView } from './components/views/SettingsView';
import { ParentDashboardView } from './components/views/ParentDashboardView';
import { HelpTutorialsView } from './components/views/HelpTutorialsView';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'learn', label: 'Start Learning', icon: GraduationCap },
  { id: 'academy', label: 'Keyboard Academy', icon: Keyboard },
  { id: 'practice', label: 'Typing Practice', icon: Timer },
  { id: 'games', label: 'Typing Games', icon: Gamepad2 },
  { id: 'tests', label: 'Typing Tests', icon: FileBadge },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'certificates', label: 'Certificates', icon: Sparkles },
  { id: 'stories', label: 'Story Typing', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
  { id: 'parent', label: 'Parent Dashboard', icon: Shield },
  { id: 'help', label: 'Help and Tutorials', icon: HelpCircle },
];

export default function App() {
  const [db, setDb] = useState<AppDatabaseState>(() => loadDatabase());
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [practiceLaunch, setPracticeLaunch] = useState<{
    mode: LearningMode;
    title?: string;
    text?: string;
    lessonId?: string;
  }>({ mode: 'free' });
  const [toastTitle, setToastTitle] = useState<string | null>(null);

  const activeProfile =
    db.profiles.find((p) => p.id === db.activeProfileId) || db.profiles[0];

  // Persist DB changes locally
  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  // Apply Accessibility & Theme classes to <html> and sync audio engine
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', db.settings.theme === 'dark');
    root.classList.toggle('dyslexia-mode', db.settings.dyslexiaFont);
    root.classList.toggle('high-contrast', db.settings.highContrast);
    root.classList.toggle('reduce-motion', db.settings.reducedAnimations);
    root.classList.remove('text-scale-sm', 'text-scale-md', 'text-scale-lg', 'text-scale-xl');
    root.classList.add(`text-scale-${db.settings.textSize}`);

    soundEngine.updateSettings({
      typingSounds: db.settings.typingSounds,
      soundVolume: db.settings.soundVolume,
      backgroundMusic: db.settings.backgroundMusic,
      musicVolume: db.settings.musicVolume,
      muted: db.settings.muted,
    });

    voiceCoach.updateSettings({
      voiceCoach: db.settings.voiceCoach,
      voiceRate: db.settings.voiceRate,
      muted: db.settings.muted,
      soundVolume: db.settings.soundVolume,
    });
  }, [db.settings]);

  const showToast = (msg: string) => {
    setToastTitle(msg);
    setTimeout(() => setToastTitle(null), 4000);
  };

  const handleUpdateProfile = (updated: ChildProfile) => {
    setDb((prev) => ({
      ...prev,
      settings:
        updated.id === prev.activeProfileId
          ? { ...prev.settings, theme: updated.preferredTheme }
          : prev.settings,
      profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
    }));
  };

  const handleSessionComplete = (
    session: PracticeSession,
    keyDeltas: Record<string, { attempts: number; errors: number; totalTimeMs: number }>,
    wordDeltas: Record<string, { errors: number; attempts: number }>,
    newCert?: CertificateRecord
  ) => {
    setDb((prev) => {
      const target = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
      const { updatedProfile, newlyUnlockedIds } = applySessionToProfile(
        target,
        session,
        keyDeltas,
        wordDeltas,
        newCert
      );
      if (newlyUnlockedIds.length > 0) {
        const badge = ACHIEVEMENTS_CATALOG.find((a) => a.id === newlyUnlockedIds[0]);
        soundEngine.playAchievement();
        if (badge) showToast(`Achievement Unlocked: ${badge.title}`);
      }
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
      };
    });
  };

  const handleGameComplete = (result: GameResult) => {
    setDb((prev) => {
      const target = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
      const existing = target.gameScores[result.gameId];
      const nextGameScores = {
        ...target.gameScores,
        [result.gameId]: {
          gameId: result.gameId,
          bestScore: Math.max(existing?.bestScore || 0, result.score),
          bestWpm: Math.max(existing?.bestWpm || 0, result.wpm),
          plays: (existing?.plays || 0) + 1,
          starsEarned: (existing?.starsEarned || 0) + result.starsEarned,
          lastPlayedAt: new Date().toISOString(),
        },
      };

      const candidate: ChildProfile = {
        ...target,
        stars: target.stars + result.starsEarned,
        totalPracticeSeconds: target.totalPracticeSeconds + 45,
        gameScores: nextGameScores,
      };
      const prevSet = new Set(target.unlockedAchievementIds);
      const nextAchievements = evaluateUnlockedAchievements(candidate);
      const newlyUnlocked = nextAchievements.filter((id) => !prevSet.has(id));
      if (newlyUnlocked.length > 0) {
        const badge = ACHIEVEMENTS_CATALOG.find((a) => a.id === newlyUnlocked[0]);
        soundEngine.playAchievement();
        if (badge) showToast(`Achievement Unlocked: ${badge.title}`);
      }

      return {
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === candidate.id
            ? { ...candidate, unlockedAchievementIds: nextAchievements }
            : p
        ),
      };
    });
  };

  const handleCreateProfile = (data: {
    name: string;
    age: number;
    avatarId: string;
    learningLevel: ChildProfile['learningLevel'];
    dailyMinutesTarget: number;
    targetWpm: number;
    customAvatarDataUrl?: string;
  }) => {
    const created = {
      ...createNewProfile(data),
      customAvatarDataUrl: data.customAvatarDataUrl,
    };
    setDb((prev) => ({
      ...prev,
      activeProfileId: created.id,
      profiles: [...prev.profiles, created],
    }));
  };

  const handleDeleteProfile = (id: string) => {
    setDb((prev) => {
      const remaining = prev.profiles.filter((p) => p.id !== id);
      if (remaining.length === 0) return prev;
      return {
        ...prev,
        activeProfileId:
          prev.activeProfileId === id ? remaining[0].id : prev.activeProfileId,
        profiles: remaining,
      };
    });
  };

  const handleResetProfileProgress = (id: string) => {
    setDb((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== id) return p;
        return {
          ...createNewProfile({
            id: p.id,
            name: p.name,
            age: p.age,
            avatarId: p.avatarId,
            learningLevel: p.learningLevel,
            dailyMinutesTarget: p.goals.dailyMinutesTarget,
            targetWpm: p.goals.targetWpm,
          }),
          customAvatarDataUrl: p.customAvatarDataUrl,
        };
      }),
    }));
  };

  const handleSaveCreativeStory = (story: CreativeStory) => {
    setDb((prev) => {
      const target = prev.profiles.find((p) => p.id === prev.activeProfileId) || prev.profiles[0];
      const exists = target.creativeStories.some((s) => s.id === story.id);
      const nextStories = exists
        ? target.creativeStories.map((s) => (s.id === story.id ? story : s))
        : [story, ...target.creativeStories];
      const candidate: ChildProfile = { ...target, creativeStories: nextStories };
      const nextAchievements = evaluateUnlockedAchievements(candidate);
      return {
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === candidate.id ? { ...candidate, unlockedAchievementIds: nextAchievements } : p
        ),
      };
    });
  };

  const handleDeleteCreativeStory = (storyId: string) => {
    setDb((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === prev.activeProfileId
          ? { ...p, creativeStories: p.creativeStories.filter((s) => s.id !== storyId) }
          : p
      ),
    }));
  };

  const todayMinutes = Math.floor(getTodayPracticeSeconds(activeProfile) / 60);
  const dailyLimitReached =
    activeProfile.goals.dailyPracticeLimitMinutes > 0 &&
    todayMinutes >= activeProfile.goals.dailyPracticeLimitMinutes &&
    ['learn', 'practice', 'games', 'tests'].includes(activeSection);

  const navigate = (sec: NavSection) => {
    setActiveSection(sec);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: [Brand title, one line] — [4-5 nav links] — [1 primary action] */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-4 sm:px-6 py-3.5">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            MIXEL TYPING APP
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => navigate('learn')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            Curriculum
          </button>
          <button
            type="button"
            onClick={() => navigate('games')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            Games
          </button>
          <button
            type="button"
            onClick={() => navigate('tests')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            Tests
          </button>
          <button
            type="button"
            onClick={() => navigate('progress')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            Progress
          </button>
          <button
            type="button"
            onClick={() => navigate('parent')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            Parents
          </button>
        </nav>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const nextVoice = !db.settings.voiceCoach;
              setDb((prev) => ({
                ...prev,
                settings: { ...prev.settings, voiceCoach: nextVoice },
              }));
              if (nextVoice) {
                voiceCoach.speak('Voice instructions turned on.', { force: true });
              } else {
                voiceCoach.stop();
              }
            }}
            title={db.settings.voiceCoach ? 'Voice Instructions: On' : 'Voice Instructions: Off'}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              db.settings.voiceCoach && !db.settings.muted
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {db.settings.voiceCoach && !db.settings.muted ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Voice {db.settings.voiceCoach ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('profile')}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <img
              src={getAvatarUrl(activeProfile.avatarId, activeProfile.customAvatarDataUrl)}
              alt=""
              referrerPolicy="no-referrer"
              className="h-5 w-5 rounded-md object-cover"
            />
            {activeProfile.name}
          </button>
        </div>
      </header>

      {/* Achievement Toast */}
      {toastTitle && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-4 py-3 shadow-lg">
          <Award className="h-5 w-5 text-amber-500 shrink-0" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">{toastTitle}</p>
        </div>
      )}

      {/* Main Desktop Shell: 14-Section Left Sidebar + Active Workspace */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {/* Left Navigation Sidebar */}
        <aside
          className={`no-print ${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 top-14 z-20 block w-64 bg-white dark:bg-slate-900 shadow-xl' : 'hidden'
          } lg:block lg:w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 overflow-y-auto`}
        >
          <nav className="space-y-1" aria-label="Application navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {dailyLimitReached ? (
            <div className="max-w-lg mx-auto rounded-2xl border border-orange-200 dark:border-orange-900 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
              <PenTool className="h-10 w-10 text-orange-500 mx-auto" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Daily Practice Time Complete!
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {activeProfile.name} has reached today’s {activeProfile.goals.dailyPracticeLimitMinutes}-minute practice limit set by a parent. Great job today—check your Progress, Achievements, or Certificates, or ask a parent to adjust the limit!
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('progress')}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
                >
                  View My Progress
                </button>
                <button
                  type="button"
                  onClick={() => navigate('parent')}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                >
                  Parent Dashboard
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'home' && (
                <HomeView
                  profile={activeProfile}
                  onNavigate={navigate}
                  onStartMode={(mode, title, text, lessonId) => {
                    setPracticeLaunch({ mode, title, text, lessonId });
                    navigate('practice');
                  }}
                />
              )}

              {activeSection === 'profile' && (
                <ProfileView
                  profiles={db.profiles}
                  activeProfile={activeProfile}
                  onSelectProfile={(id) =>
                    setDb((prev) => {
                      const nextProf = prev.profiles.find((p) => p.id === id);
                      return {
                        ...prev,
                        activeProfileId: id,
                        settings: nextProf
                          ? { ...prev.settings, theme: nextProf.preferredTheme }
                          : prev.settings,
                      };
                    })
                  }
                  onCreateProfile={handleCreateProfile}
                  onUpdateProfile={handleUpdateProfile}
                />
              )}

              {activeSection === 'learn' && (
                <CurriculumView
                  profile={activeProfile}
                  settings={db.settings}
                  onSessionComplete={handleSessionComplete}
                />
              )}

              {activeSection === 'academy' && (
                <KeyboardAcademyView
                  settings={db.settings}
                  onPracticeWord={(sentence) => {
                    setPracticeLaunch({
                      mode: 'free',
                      title: 'Dictionary Sentence Practice',
                      text: sentence,
                    });
                    navigate('practice');
                  }}
                  onStartHomeRowLesson={() => navigate('learn')}
                />
              )}

              {activeSection === 'practice' && (
                <PracticeView
                  profile={activeProfile}
                  settings={db.settings}
                  initialMode={practiceLaunch.mode}
                  initialTitle={practiceLaunch.title}
                  initialText={practiceLaunch.text}
                  initialLessonId={practiceLaunch.lessonId}
                  onSessionComplete={handleSessionComplete}
                  onGoToSection={(sec) => navigate(sec)}
                />
              )}

              {activeSection === 'games' && (
                <TypingGamesHub profile={activeProfile} onGameComplete={handleGameComplete} />
              )}

              {activeSection === 'tests' && (
                <TypingTestsView
                  profile={activeProfile}
                  settings={db.settings}
                  onTestComplete={handleSessionComplete}
                  onViewCertificates={() => navigate('certificates')}
                />
              )}

              {activeSection === 'progress' && (
                <ProgressAnalyticsView profile={activeProfile} />
              )}

              {activeSection === 'achievements' && (
                <AchievementsView profile={activeProfile} />
              )}

              {activeSection === 'certificates' && (
                <CertificatesView
                  profile={activeProfile}
                  onGoToTests={() => navigate('tests')}
                />
              )}

              {activeSection === 'stories' && (
                <StoryTypingView
                  profile={activeProfile}
                  settings={db.settings}
                  onSessionComplete={handleSessionComplete}
                  onSaveCreativeStory={handleSaveCreativeStory}
                  onDeleteCreativeStory={handleDeleteCreativeStory}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsView
                  settings={db.settings}
                  dbState={db}
                  onUpdateSettings={(next: AppSettings) =>
                    setDb((prev) => ({ ...prev, settings: next }))
                  }
                  onRestoreDatabase={(restored) => setDb(restored)}
                />
              )}

              {activeSection === 'parent' && (
                <ParentDashboardView
                  profiles={db.profiles}
                  parentPinHash={db.parentPinHash}
                  onUpdatePin={(newHash) => setDb((prev) => ({ ...prev, parentPinHash: newHash }))}
                  onUpdateProfile={handleUpdateProfile}
                  onDeleteProfile={handleDeleteProfile}
                  onResetProfileProgress={handleResetProfileProgress}
                  onCreateProfile={handleCreateProfile}
                />
              )}

              {activeSection === 'help' && <HelpTutorialsView />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
