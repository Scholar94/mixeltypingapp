import React, { useState } from 'react';
import { Sliders, Sparkles } from 'lucide-react';
import { DAILY_CHALLENGE_PROMPTS } from '../../data/storiesAndDictionary';
import { AppSettings, ChildProfile, LearningMode, PracticeSession } from '../../types/mixel';
import { analyzeProfileAdaptively } from '../../utils/adaptiveEngine';
import { TypingEngine } from '../TypingEngine';

interface PracticeViewProps {
  profile: ChildProfile;
  settings: AppSettings;
  initialMode?: LearningMode;
  initialTitle?: string;
  initialText?: string;
  initialLessonId?: string;
  onSessionComplete: (
    session: PracticeSession,
    keyDeltas: Record<string, { attempts: number; errors: number; totalTimeMs: number }>,
    wordDeltas: Record<string, { errors: number; attempts: number }>
  ) => void;
  onGoToSection: (sec: 'learn' | 'games' | 'tests') => void;
}

const MODE_PRESETS: Array<{
  id: LearningMode;
  label: string;
  description: string;
  defaultDuration: number;
  targetWpm: number;
  targetAcc: number;
}> = [
  {
    id: 'free',
    label: 'Free Practice Mode',
    description: 'Relaxed untimed practice with custom text or standard prose.',
    defaultDuration: 0,
    targetWpm: 15,
    targetAcc: 90,
  },
  {
    id: 'timed',
    label: 'Timed Practice Mode',
    description: 'Choose 1 to 15 minutes and sustain clean rhythm against the clock.',
    defaultDuration: 60,
    targetWpm: 20,
    targetAcc: 90,
  },
  {
    id: 'accuracy',
    label: 'Accuracy Mode',
    description: 'Focus strictly on 96%+ mistake-free precision before chasing speed.',
    defaultDuration: 0,
    targetWpm: 10,
    targetAcc: 96,
  },
  {
    id: 'speed',
    label: 'Speed Mode',
    description: 'Short high-tempo English word bursts to accelerate WPM.',
    defaultDuration: 60,
    targetWpm: 32,
    targetAcc: 90,
  },
  {
    id: 'daily_challenge',
    label: 'Daily Challenge Mode',
    description: 'Today’s fresh themed challenge passage for bonus stars and streak.',
    defaultDuration: 0,
    targetWpm: 20,
    targetAcc: 90,
  },
  {
    id: 'revision',
    label: 'Adaptive Revision Mode',
    description: 'Dynamically generated offline drill targeting your trickiest keys and rows.',
    defaultDuration: 0,
    targetWpm: 16,
    targetAcc: 92,
  },
];

const SAMPLE_TEXTS: Record<string, string> = {
  free: 'Learning to type smoothly is like playing a musical instrument. Keep your shoulders relaxed, rest your fingers lightly on the home row, and let every word flow naturally across the screen.',
  timed: 'Sunny breezes drifted across the coastal garden while young explorers sketched maps of distant islands. Every afternoon, they met beneath the tall cedar tree to share stories, measure wind speed, and record new discoveries inside thick leather notebooks.',
  accuracy: 'careful fingers strike clean keys without haste; precision always outlasts hurried typing across every paragraph and quiet study session.',
  speed: 'the and for with that this from have they will what when make like time just know take into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us',
};

export const PracticeView: React.FC<PracticeViewProps> = ({
  profile,
  settings,
  initialMode = 'free',
  initialTitle,
  initialText,
  initialLessonId,
  onSessionComplete,
  onGoToSection,
}) => {
  const adaptive = analyzeProfileAdaptively(profile);
  const [mode, setMode] = useState<LearningMode>(
    MODE_PRESETS.some((m) => m.id === initialMode) ? initialMode : 'free'
  );
  const [customTitle, setCustomTitle] = useState(initialTitle || '');
  const [customText, setCustomText] = useState(initialText || '');
  const [showCustomEditor, setShowCustomEditor] = useState(false);

  const activePreset = MODE_PRESETS.find((m) => m.id === mode) || MODE_PRESETS[0];

  const dayOfYear = Math.floor(Date.now() / 86400000);
  const dailyPrompt = DAILY_CHALLENGE_PROMPTS[dayOfYear % DAILY_CHALLENGE_PROMPTS.length];

  let promptTitle = customTitle || activePreset.label;
  let promptText = customText;

  if (!promptText) {
    if (mode === 'daily_challenge') {
      promptTitle = 'Today’s Mixel Daily Challenge';
      promptText = dailyPrompt;
    } else if (mode === 'revision') {
      promptTitle = adaptive.customDrillTitle;
      promptText = adaptive.customDrillText;
    } else {
      promptText = SAMPLE_TEXTS[mode] || SAMPLE_TEXTS.free;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Typing Practice Studio
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Switch between all learning modes, customise your own practice text, or jump to Guided Lessons, Games, and Exams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onGoToSection('learn')}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Guided Mode (12 Levels)
          </button>
          <button
            type="button"
            onClick={() => onGoToSection('games')}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Games Mode
          </button>
          <button
            type="button"
            onClick={() => onGoToSection('tests')}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Examination Mode
          </button>
        </div>
      </div>

      {/* Mode Selector Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {MODE_PRESETS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              setCustomTitle('');
              setCustomText('');
            }}
            className={`rounded-xl border p-3 text-left transition-colors ${
              mode === m.id && !customText
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700'
            }`}
          >
            <p className="text-xs font-bold">{m.label.replace(' Mode', '')}</p>
            <p
              className={`mt-1 text-[11px] line-clamp-2 ${
                mode === m.id && !customText ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {m.description}
            </p>
          </button>
        ))}
      </div>

      {/* Custom Text Drawer */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-purple-600" />
            <span>{adaptive.customDrillTitle}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowCustomEditor((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <Sliders className="h-3.5 w-3.5" />
            {showCustomEditor ? 'Hide Custom Text' : 'Use Custom Text'}
          </button>
        </div>

        {showCustomEditor && (
          <div className="mt-4 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Custom exercise title (optional)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Paste or write your own words, homework sentences, or spelling list to practise..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
            />
          </div>
        )}
      </div>

      {/* Typing Engine */}
      <TypingEngine
        key={`${mode}_${promptTitle}_${promptText.slice(0, 20)}`}
        profileId={profile.id}
        studentName={profile.name}
        title={promptTitle}
        targetText={promptText}
        mode={mode}
        lessonId={initialLessonId}
        targetWpm={activePreset.targetWpm}
        targetAccuracy={activePreset.targetAcc}
        defaultDurationSec={activePreset.defaultDuration}
        settings={settings}
        onComplete={onSessionComplete}
      />
    </div>
  );
};
