import React, { useState } from 'react';
import { BookOpen, Calculator, CheckCircle2, HardDrive, HelpCircle, Laptop, ShieldCheck } from 'lucide-react';

export const HelpTutorialsView: React.FC = () => {
  const [tab, setTab] = useState<'manual' | 'wpm' | 'desktop' | 'privacy'>('manual');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Help, Tutorials & Documentation
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Complete user manual, WPM calculation documentation, offline backup guide, and Windows desktop packaging instructions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start">
          {(
            [
              { id: 'manual', label: 'User Manual', icon: BookOpen },
              { id: 'wpm', label: 'WPM Formula', icon: Calculator },
              { id: 'desktop', label: 'Windows Setup', icon: Laptop },
              { id: 'privacy', label: 'Child Safety & QA', icon: ShieldCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'manual' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: '1. Getting Started & Profiles',
              body: 'Open My Profile to switch between existing students or create new child profiles with custom avatars or local photos. All progress is stored locally and independently per child.',
            },
            {
              title: '2. 12-Level Guided Curriculum',
              body: 'Start Learning walks through 12 levels—from basic keyboard geography and F/J home-row bumps to business letters and data entry. Each lesson includes Explanation, Animated Demo, Practice, and Assessment.',
            },
            {
              title: '3. Keyboard Academy & Posture',
              body: 'Visit Keyboard Academy for animated finger demonstrations, the 6-point ergonomic posture checklist, interactive Windows Shortcut training (Ctrl+C, Ctrl+V, Ctrl+Z, Alt+Tab), and the searchable Typing Dictionary.',
            },
            {
              title: '4. Typing Arcade, Tests & Certificates',
              body: 'Play 12 offline games across Arcade, Adventure, and Skill modes. Pass timed exams in Typing Tests to unlock printable and downloadable numbered Mixel Certificates.',
            },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-blue-600" />
                {card.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'wpm' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Documented WPM, CPM & Accuracy Methodology
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            MIXEL TYPING APP uses the international touch-typing standard where <strong>1 word = 5 characters</strong> (including spaces and punctuation):
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono-typing text-sm">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
              <p className="font-bold text-blue-600 dark:text-blue-400">Gross WPM</p>
              <p className="mt-1 text-slate-700 dark:text-slate-200">(Total Characters Typed ÷ 5) ÷ Elapsed Minutes</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
              <p className="font-bold text-emerald-600 dark:text-emerald-400">Net WPM</p>
              <p className="mt-1 text-slate-700 dark:text-slate-200">max(0, ((Chars ÷ 5) − Uncorrected Errors) ÷ Minutes)</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
              <p className="font-bold text-purple-600 dark:text-purple-400">CPM (Characters Per Minute)</p>
              <p className="mt-1 text-slate-700 dark:text-slate-200">Correct Characters ÷ Elapsed Minutes</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
              <p className="font-bold text-orange-600 dark:text-orange-400">Accuracy & Error %</p>
              <p className="mt-1 text-slate-700 dark:text-slate-200">(Correct Keystrokes ÷ Total Keystrokes) × 100</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'desktop' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Windows Desktop Packaging (Tauri + SQLite)
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            This codebase includes the complete <code className="font-mono-typing text-blue-600">src-tauri/</code> configuration (with <code className="font-mono-typing">Cargo.toml</code>, <code className="font-mono-typing">tauri.conf.json</code>, and Rust/SQLite initialisation in <code className="font-mono-typing">src-tauri/src/main.rs</code>) alongside <code className="font-mono-typing">docs/INSTALLATION_MANUAL.md</code> to build native Windows 10/11 installers (<code className="font-mono-typing">MixelTypingSetup.exe</code> NSIS &amp; <code className="font-mono-typing">.msi</code>) without requiring administrator privileges.
          </p>
          <div className="rounded-xl bg-slate-950 text-slate-100 p-4 font-mono-typing text-xs space-y-1.5 overflow-x-auto">
            <p># On Windows 10 / Windows 11 with Rust & Node.js installed:</p>
            <p>npm install</p>
            <p>npm run build</p>
            <p>npx tauri build --target x86_64-pc-windows-msvc</p>
          </div>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            100% Free, Offline & Child-Safe Guarantee
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700 dark:text-slate-200">
            {[
              'Zero advertisements, trackers, telemetry, or third-party analytics.',
              'Zero external accounts, Google/Microsoft sign-in, or credit cards.',
              'Zero public chat rooms, social feeds, or public leaderboards.',
              'All profiles, stories, certificates, and adaptive data remain locally on your device.',
              'PIN-protected Parent Dashboard (default 1234, customizable locally).',
              'AES-256 encrypted offline backup export and restore in Settings.',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 p-3.5 border border-slate-100 dark:border-slate-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
