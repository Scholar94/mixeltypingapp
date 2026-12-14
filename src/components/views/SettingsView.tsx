import React, { useState } from 'react';
import { Download, Eye, Keyboard, Mic, Moon, ShieldCheck, Sun, Upload, Volume2, VolumeX } from 'lucide-react';
import { AppDatabaseState, AppSettings, KeyboardLayoutId } from '../../types/mixel';
import { createEncryptedBackup, restoreEncryptedBackup } from '../../utils/storage';
import { voiceCoach } from '../../utils/voiceCoach';

interface SettingsViewProps {
  settings: AppSettings;
  dbState: AppDatabaseState;
  onUpdateSettings: (next: AppSettings) => void;
  onRestoreDatabase: (nextState: AppDatabaseState) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  dbState,
  onUpdateSettings,
  onRestoreDatabase,
}) => {
  const [backupPass, setBackupPass] = useState('');
  const [restorePass, setRestorePass] = useState('');
  const [backupStatus, setBackupStatus] = useState('');

  const update = <K extends keyof AppSettings>(key: K, val: AppSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: val });
  };

  const handleExportEncrypted = async () => {
    if (backupPass.length < 4) {
      setBackupStatus('Please enter a passphrase of at least 4 characters.');
      return;
    }
    try {
      const encrypted = await createEncryptedBackup(dbState, backupPass);
      const blob = new Blob([encrypted], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mixel-backup-${new Date().toISOString().slice(0, 10)}.mixelbak.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupStatus('Encrypted offline backup downloaded safely.');
    } catch {
      setBackupStatus('Could not generate encrypted backup.');
    }
  };

  const handleImportEncrypted = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!restorePass) {
      setBackupStatus('Enter your backup passphrase before selecting the backup file.');
      return;
    }
    try {
      const text = await file.text();
      const restored = await restoreEncryptedBackup(text, restorePass);
      onRestoreDatabase(restored);
      setBackupStatus('Backup restored successfully! All profiles and progress loaded.');
    } catch {
      setBackupStatus('Restore failed—verify the passphrase and backup file.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Accessibility, Audio & Settings
        </h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Personalise visual comfort, dyslexia-friendly typography, sound effects, keyboard layout, and encrypted local backups.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appearance & Accessibility */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Eye className="h-5 w-5 text-blue-600" />
            Display & Accessibility
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Color Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Switch between crisp Light and comfortable Dark mode.</p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => update('theme', 'light')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  settings.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Light
              </button>
              <button
                type="button"
                onClick={() => update('theme', 'dark')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  settings.theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Dark
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Text Size</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Scale interface font size for comfortable reading.</p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => update('textSize', sz)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg uppercase ${
                    settings.textSize === sz
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {[
            {
              key: 'dyslexiaFont' as const,
              title: 'Dyslexia-Friendly Font & Spacing',
              desc: 'Uses open-counter typography with wider letter and word spacing.',
            },
            {
              key: 'highContrast' as const,
              title: 'High Contrast Mode',
              desc: 'Boosts border and text contrast for sharper visual clarity.',
            },
            {
              key: 'reducedAnimations' as const,
              title: 'Reduced Animations',
              desc: 'Minimises floating motion and transitions for calm focus.',
            },
          ].map((toggle) => (
            <label key={toggle.key} className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{toggle.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{toggle.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[toggle.key]}
                onChange={(e) => update(toggle.key, e.target.checked)}
                className="h-5 w-5 rounded accent-blue-600"
              />
            </label>
          ))}
        </div>

        {/* Sound & Keyboard */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            {settings.muted ? <VolumeX className="h-5 w-5 text-rose-500" /> : <Volume2 className="h-5 w-5 text-blue-600" />}
            Audio & Keyboard Layout
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Mute All Audio</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Silence all typing clicks, game effects, and music.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(e) => update('muted', e.target.checked)}
              className="h-5 w-5 rounded accent-blue-600"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Typing Sound Effects</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Gentle synthesized key clicks and milestone chimes.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.typingSounds}
              onChange={(e) => update('typingSounds', e.target.checked)}
              className="h-5 w-5 rounded accent-blue-600"
            />
          </label>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Effects Volume</span>
              <span className="font-mono-typing tabular-nums">{Math.round(settings.soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.soundVolume}
              onChange={(e) => update('soundVolume', Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Soft Background Study Music</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Calm offline synthesized melody while practising.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.backgroundMusic}
              onChange={(e) => update('backgroundMusic', e.target.checked)}
              className="h-5 w-5 rounded accent-blue-600"
            />
          </label>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Mic className="h-4 w-4 text-emerald-600" />
                  Spoken Voice Instructions
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mixel speaks finger tips, hand placement instructions, and single-letter callouts offline.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.voiceCoach}
                onChange={(e) => update('voiceCoach', e.target.checked)}
                className="h-5 w-5 rounded accent-blue-600"
              />
            </label>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Voice Speaking Pace</span>
                <span className="font-mono-typing tabular-nums">{settings.voiceRate.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.25}
                step={0.05}
                value={settings.voiceRate}
                onChange={(e) => update('voiceRate', Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <button
              type="button"
              onClick={() => voiceCoach.speakSample()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Volume2 className="h-3.5 w-3.5 text-blue-600" />
              Test Voice Instruction
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Keyboard className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-semibold text-slate-900 dark:text-white">Keyboard Layout</span>
              </div>
              <select
                value={settings.keyboardLayout}
                onChange={(e) => update('keyboardLayout', e.target.value as KeyboardLayoutId)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold"
              >
                <option value="qwerty_us">English QWERTY (US)</option>
                <option value="qwerty_uk">English QWERTY (UK)</option>
                <option value="qwertz">QWERTZ</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">Show Finger Color Guides</span>
              <input
                type="checkbox"
                checked={settings.showFingerGuides}
                onChange={(e) => update('showFingerGuides', e.target.checked)}
                className="h-5 w-5 rounded accent-blue-600"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Offline Encrypted Backup & Restore */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          Encrypted Local Backup & Data Recovery
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Keep all student profiles, certificates, and stories safe offline with AES-256 encrypted backup files—never uploaded anywhere.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
            <p className="text-sm font-bold text-slate-900 dark:text-white">Export Encrypted Backup</p>
            <input
              type="password"
              value={backupPass}
              onChange={(e) => setBackupPass(e.target.value)}
              placeholder="Create backup passphrase..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleExportEncrypted}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              Download Encrypted Backup
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
            <p className="text-sm font-bold text-slate-900 dark:text-white">Restore From Backup File</p>
            <input
              type="password"
              value={restorePass}
              onChange={(e) => setRestorePass(e.target.value)}
              placeholder="Enter backup passphrase..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100">
              <Upload className="h-4 w-4" />
              Select Backup File to Restore
              <input type="file" accept=".json" className="hidden" onChange={handleImportEncrypted} />
            </label>
          </div>
        </div>

        {backupStatus && (
          <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">{backupStatus}</p>
        )}
      </div>
    </div>
  );
};
