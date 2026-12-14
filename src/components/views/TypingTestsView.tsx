import React, { useState } from 'react';
import { Award, CheckCircle2, Clock, FileBadge, Play } from 'lucide-react';
import { TYPING_TESTS } from '../../data/storiesAndDictionary';
import {
  AppSettings,
  CertificateRecord,
  ChildProfile,
  PracticeSession,
  TypingTestSpec,
} from '../../types/mixel';
import { TypingEngine } from '../TypingEngine';

interface TypingTestsViewProps {
  profile: ChildProfile;
  settings: AppSettings;
  onTestComplete: (
    session: PracticeSession,
    keyDeltas: Record<string, { attempts: number; errors: number; totalTimeMs: number }>,
    wordDeltas: Record<string, { errors: number; attempts: number }>,
    newCertificate?: CertificateRecord
  ) => void;
  onViewCertificates: () => void;
}

export const TypingTestsView: React.FC<TypingTestsViewProps> = ({
  profile,
  settings,
  onTestComplete,
  onViewCertificates,
}) => {
  const [activeTest, setActiveTest] = useState<TypingTestSpec | null>(null);
  const [customMinutes, setCustomMinutes] = useState(2);
  const [customMinWpm, setCustomMinWpm] = useState(25);
  const [customPassage, setCustomPassage] = useState(
    'Consistent daily typing practice develops steady finger coordination, dependable accuracy, and calm concentration across every computer task.'
  );
  const [earnedCert, setEarnedCert] = useState<CertificateRecord | null>(null);

  const launchCustomTest = () => {
    setEarnedCert(null);
    setActiveTest({
      id: 'test_custom',
      level: 'Custom',
      title: 'Custom Typing Examination',
      durationSec: Math.max(30, customMinutes * 60),
      minWpm: Math.max(5, customMinWpm),
      minAccuracy: 90,
      description: 'Custom-configured examination with certificate award upon passing.',
      passage: customPassage.trim() || TYPING_TESTS[0].passage,
    });
  };

  if (activeTest) {
    return (
      <div className="space-y-5">
        {earnedCert && (
          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="h-8 w-8 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h2 className="font-bold text-emerald-900 dark:text-emerald-100">
                  Congratulations! Certificate Earned ({earnedCert.certificateNumber})
                </h2>
                <p className="text-sm text-emerald-800 dark:text-emerald-200 tabular-nums">
                  {earnedCert.levelTitle} · {earnedCert.wpm} WPM · {earnedCert.accuracy}% Accuracy
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onViewCertificates}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
            >
              <FileBadge className="h-4 w-4" />
              View & Print Certificate
            </button>
          </div>
        )}

        <TypingEngine
          key={activeTest.id}
          profileId={profile.id}
          studentName={profile.name}
          title={activeTest.title}
          targetText={activeTest.passage}
          mode="examination"
          targetWpm={activeTest.minWpm}
          targetAccuracy={activeTest.minAccuracy}
          defaultDurationSec={activeTest.durationSec}
          allowDurationChange={false}
          settings={settings}
          onComplete={(session, kd, wd) => {
            const passedExam =
              session.wpm >= activeTest.minWpm && session.accuracy >= activeTest.minAccuracy;
            let cert: CertificateRecord | undefined;
            if (passedExam) {
              const num = `MX-${new Date().getFullYear()}-${String(
                Math.floor(1000 + Math.random() * 9000)
              )}`;
              cert = {
                id: `cert_${Date.now()}`,
                certificateNumber: num,
                profileId: profile.id,
                studentName: profile.name,
                levelTitle: activeTest.title,
                wpm: session.wpm,
                accuracy: session.accuracy,
                achievedAt: new Date().toISOString().slice(0, 10),
              };
              setEarnedCert(cert);
            }
            onTestComplete({ ...session, passed: passedExam }, kd, wd, cert);
          }}
          onBack={() => {
            setActiveTest(null);
            setEarnedCert(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Typing Examination Centre
        </h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Pass timed examinations at Beginner, Intermediate, Advanced, or Professional levels to earn official printable Mixel Certificates.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {TYPING_TESTS.map((test) => {
          const alreadyCertified = profile.certificates.some((c) => c.levelTitle === test.title);
          return (
            <div
              key={test.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-blue-600 dark:text-blue-400">{test.level} Examination</span>
                  {alreadyCertified && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Certified
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{test.title}</h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {test.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-mono-typing text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {Math.round(test.durationSec / 60)} min
                  </span>
                  <span>Pass: {test.minWpm}+ WPM · {test.minAccuracy}%+ Acc</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEarnedCert(null);
                    setActiveTest(test);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  Begin Exam
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom Examination Builder */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Custom Examination</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Configure your own test duration, passing WPM threshold, and passage text.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
              Duration (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
              Minimum Passing Speed (WPM)
            </label>
            <input
              type="number"
              min={5}
              max={120}
              value={customMinWpm}
              onChange={(e) => setCustomMinWpm(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
            Examination Passage
          </label>
          <textarea
            rows={3}
            value={customPassage}
            onChange={(e) => setCustomPassage(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
          />
        </div>

        <button
          type="button"
          onClick={launchCustomTest}
          className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-700"
        >
          Start Custom Exam
        </button>
      </div>
    </div>
  );
};
