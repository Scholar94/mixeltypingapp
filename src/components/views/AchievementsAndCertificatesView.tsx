import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, Printer, Star, Trophy } from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from '../../data/curriculum';
import { CertificateRecord, ChildProfile } from '../../types/mixel';

export const AchievementsView: React.FC<{ profile: ChildProfile }> = ({ profile }) => {
  const [trophyError, setTrophyError] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Rewards & Achievements
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            Celebrate every milestone! Unlock trophies, badges, and stars through steady practice.
          </p>
          <p className="text-sm font-mono-typing font-bold text-amber-600 dark:text-amber-400 tabular-nums pt-1">
            {profile.stars} Total Stars · {profile.unlockedAchievementIds.length} of {ACHIEVEMENTS_CATALOG.length} Badges Unlocked · {profile.streakDays}-Day Streak
          </p>
        </div>

        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-amber-50 dark:bg-slate-800">
          {!trophyError ? (
            <img
              src="/src/assets/images/badge_mixel_champion_1797243616589.jpg"
              alt="Mixel Champion Trophy and Star Medallion"
              referrerPolicy="no-referrer"
              onError={() => setTrophyError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-amber-500">
              <Trophy className="h-10 w-10" />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACHIEVEMENTS_CATALOG.map((badge) => {
          const unlocked = profile.unlockedAchievementIds.includes(badge.id);
          return (
            <div
              key={badge.id}
              className={`rounded-2xl border p-5 transition-colors ${
                unlocked
                  ? 'border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    unlocked
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {unlocked ? <Trophy className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono-typing font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  +{badge.stars}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{badge.title}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{badge.description}</p>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">{badge.requirementLabel}</span>
                {unlocked ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Unlocked
                  </span>
                ) : (
                  <span className="font-medium text-slate-400">In Progress</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const CertificatesView: React.FC<{
  profile: ChildProfile;
  onGoToTests: () => void;
}> = ({ profile, onGoToTests }) => {
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(
    profile.certificates[0] || null
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtmlCert = (cert: CertificateRecord) => {
    const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Certificate ${cert.certificateNumber}</title>
<style>
  body{font-family:Georgia,serif;background:#f8fafc;padding:40px;color:#0f172a}
  .frame{max-width:820px;margin:0 auto;background:#fff;border:8px double #2563eb;padding:48px;text-align:center}
  h1{color:#1e3a8a;margin:8px 0;font-size:34px}
  .name{font-size:38px;color:#ea580c;margin:20px 0;font-weight:bold}
  .meta{font-family:sans-serif;color:#475569;font-size:15px;margin-top:24px}
</style></head>
<body><div class="frame">
  <p style="font-family:sans-serif;letter-spacing:2px;color:#2563eb;font-weight:bold">MIXEL TYPING APP</p>
  <h1>Certificate of Typing Achievement</h1>
  <p>This proudly certifies that</p>
  <div class="name">${cert.studentName}</div>
  <p>has successfully completed the <strong>${cert.levelTitle}</strong></p>
  <p style="font-size:20px;margin-top:18px">Speed: <strong>${cert.wpm} WPM</strong> &nbsp;·&nbsp; Accuracy: <strong>${cert.accuracy}%</strong></p>
  <div class="meta">Date: ${cert.achievedAt} &nbsp;·&nbsp; Certificate ID: ${cert.certificateNumber}</div>
</div></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Mixel-Certificate-${cert.certificateNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Performance Certificates
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Print or save official offline certificates earned by {profile.name} in Typing Examinations.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToTests}
          className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          Take a Typing Exam
        </button>
      </div>

      {profile.certificates.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <Award className="h-10 w-10 text-blue-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No Certificates Yet</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Pass any examination in the Typing Tests Centre to earn your official numbered Mixel Certificate!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2.5 no-print">
            {profile.certificates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCert(c)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  selectedCert?.id === c.id
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <p className="text-xs font-mono-typing text-blue-600 dark:text-blue-400">
                  {c.certificateNumber}
                </p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">{c.levelTitle}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {c.wpm} WPM · {c.accuracy}% Accuracy · {c.achievedAt}
                </p>
              </button>
            ))}
          </div>

          {selectedCert && (
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap gap-3 no-print">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
                >
                  <Printer className="h-4 w-4" />
                  Print / Save as PDF
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadHtmlCert(selectedCert)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Download Offline Certificate File
                </button>
              </div>

              {/* Printable Certificate Canvas */}
              <div className="print-only-area rounded-2xl border-4 border-double border-blue-600 bg-white text-slate-900 p-8 sm:p-12 text-center space-y-5 shadow-sm">
                <p className="text-xs font-bold tracking-widest uppercase text-blue-600">
                  MIXEL TYPING APP · OFFICIAL ACHIEVEMENT
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
                  Certificate of Typing Excellence
                </h2>
                <p className="text-base text-slate-600">This certifies that</p>
                <p className="font-display text-4xl font-extrabold text-orange-600">
                  {selectedCert.studentName}
                </p>
                <p className="text-base text-slate-700 max-w-lg mx-auto">
                  has successfully passed the <strong>{selectedCert.levelTitle}</strong> with verified keyboard proficiency.
                </p>

                <div className="grid grid-cols-3 gap-4 max-w-md mx-auto pt-3 border-t border-slate-200">
                  <div>
                    <p className="text-xs text-slate-500">Typing Speed</p>
                    <p className="text-xl font-bold font-mono-typing text-blue-700 tabular-nums">
                      {selectedCert.wpm} WPM
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Accuracy</p>
                    <p className="text-xl font-bold font-mono-typing text-emerald-700 tabular-nums">
                      {selectedCert.accuracy}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Date</p>
                    <p className="text-sm font-bold font-mono-typing text-slate-800 pt-1 tabular-nums">
                      {selectedCert.achievedAt}
                    </p>
                  </div>
                </div>

                <div className="pt-4 text-xs font-mono-typing text-slate-500">
                  Certificate Number: {selectedCert.certificateNumber} · Learn to Type. Play to Improve. Master the Keyboard.
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
