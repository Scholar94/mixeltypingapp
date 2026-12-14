import React, { useState } from 'react';
import { Sparkles, Volume2 } from 'lucide-react';
import { voiceCoach } from '../utils/voiceCoach';

export type MascotMood = 'happy' | 'encourage' | 'celebrate' | 'coach';

interface MixelMascotProps {
  mood?: MascotMood;
  message: string;
  studentName?: string;
  compact?: boolean;
  tipLabel?: string;
}

export const MixelMascot: React.FC<MixelMascotProps> = ({
  mood = 'happy',
  message,
  studentName,
  compact = false,
  tipLabel,
}) => {
  const [imgError, setImgError] = useState(false);

  const moodConfig: Record<MascotMood, { label: string; ringClass: string; badgeClass: string }> = {
    happy: {
      label: 'Mixel Guide',
      ringClass: 'ring-blue-500/25',
      badgeClass: 'text-blue-700 dark:text-blue-300',
    },
    encourage: {
      label: 'Keep Going',
      ringClass: 'ring-orange-500/30',
      badgeClass: 'text-orange-700 dark:text-orange-300',
    },
    celebrate: {
      label: 'Awesome Work',
      ringClass: 'ring-emerald-500/30',
      badgeClass: 'text-emerald-700 dark:text-emerald-300',
    },
    coach: {
      label: 'Technique Tip',
      ringClass: 'ring-purple-500/30',
      badgeClass: 'text-purple-700 dark:text-purple-300',
    },
  };

  const active = moodConfig[mood];

  return (
    <div
      className={`flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
        compact ? 'p-3.5' : 'p-5'
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden rounded-2xl ring-2 ${active.ringClass} ${
          compact ? 'h-14 w-14' : 'h-20 w-20'
        } bg-sky-50 dark:bg-slate-800`}
      >
        {!imgError ? (
          <img
            src="/src/assets/images/mixel_mascot_happy_1797243617875.jpg"
            alt="Mixel the typing owl mascot"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover animate-float-slow"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-600 to-orange-500 text-white font-display font-bold text-lg">
            MX
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className={active.badgeClass}>{tipLabel || active.label}</span>
          {studentName && (
            <>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-slate-500 dark:text-slate-400">Hi, {studentName}</span>
            </>
          )}
        </div>
        <p
          className={`mt-1 text-slate-700 dark:text-slate-200 leading-relaxed ${
            compact ? 'text-sm' : 'text-base'
          }`}
        >
          {message}
        </p>
      </div>

      {mood === 'celebrate' && (
        <Sparkles className="h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
      )}
      <button
        type="button"
        onClick={() => voiceCoach.speak(message, { force: true })}
        title="Listen to Mixel's tip"
        aria-label="Listen to Mixel's tip"
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
      >
        <Volume2 className="h-4 w-4" />
      </button>
    </div>
  );
};
