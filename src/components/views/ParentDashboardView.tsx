import React, { useState } from 'react';
import {
  BookPlus,
  Download,
  KeyRound,
  Lock,
  Printer,
  RotateCcw,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { ALL_LESSONS } from '../../data/curriculum';
import { ChildProfile } from '../../types/mixel';
import { analyzeProfileAdaptively } from '../../utils/adaptiveEngine';
import { exportProfileCsv, getTodayPracticeSeconds, hashPin } from '../../utils/storage';
import { formatDuration } from '../../utils/typingMetrics';

interface ParentDashboardViewProps {
  profiles: ChildProfile[];
  parentPinHash: string;
  onUpdatePin: (newHash: string) => void;
  onUpdateProfile: (updated: ChildProfile) => void;
  onDeleteProfile: (profileId: string) => void;
  onResetProfileProgress: (profileId: string) => void;
  onCreateProfile: (data: {
    name: string;
    age: number;
    avatarId: string;
    learningLevel: ChildProfile['learningLevel'];
    dailyMinutesTarget: number;
    targetWpm: number;
  }) => void;
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  profiles,
  parentPinHash,
  onUpdatePin,
  onUpdateProfile,
  onDeleteProfile,
  onResetProfileProgress,
  onCreateProfile,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [selectedChildId, setSelectedChildId] = useState(profiles[0]?.id || '');

  // Parent management controls
  const [newPin, setNewPin] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState('');
  const [assignLessonId, setAssignLessonId] = useState(ALL_LESSONS[0].id);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentAge, setNewStudentAge] = useState(9);

  const selectedChild = profiles.find((p) => p.id === selectedChildId) || profiles[0];

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (hashPin(pinInput) === parentPinHash) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Incorrect PIN. Default local PIN is 1234 unless changed.');
    }
  };

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5 mt-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400">
          <Lock className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Parent & Teacher Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Enter your local PIN to manage student profiles, assign lessons, set daily limits, and export reports.
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-typing">
            Default setup PIN: 1234
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-3">
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter local PIN..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-center font-mono-typing text-lg tracking-widest focus:border-purple-600 focus:outline-none"
          />
          {pinError && <p className="text-xs font-semibold text-rose-600">{pinError}</p>}
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold text-white hover:bg-purple-700"
          >
            <Unlock className="h-4 w-4" />
            Unlock Parent Area
          </button>
        </form>
      </div>
    );
  }

  const handleDownloadCsv = (child: ChildProfile) => {
    const csv = exportProfileCsv(child);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mixel-report-${child.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAssignLesson = () => {
    if (!selectedChild) return;
    const lesson = ALL_LESSONS.find((l) => l.id === assignLessonId);
    if (!lesson) return;
    const task = {
      id: `task_${Date.now()}`,
      lessonId: lesson.id,
      title: lesson.title,
      targetWpm: lesson.targetWpm,
      targetAccuracy: lesson.targetAccuracy,
      assignedAt: new Date().toISOString().slice(0, 10),
      completed: false,
    };
    onUpdateProfile({
      ...selectedChild,
      assignedTasks: [task, ...selectedChild.assignedTasks],
    });
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) return;
    onUpdatePin(hashPin(newPin.trim()));
    setNewPin('');
    setPinSavedMsg('Local PIN updated.');
    setTimeout(() => setPinSavedMsg(''), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Parent & Teacher Dashboard
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Compare student progress, assign targeted curriculum lessons, manage daily limits, and print or export CSV/PDF reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setUnlocked(false)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <Lock className="h-3.5 w-3.5" />
          Lock Dashboard
        </button>
      </div>

      {/* Multi-Student Comparison Table */}
      <div className="print-only-area rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Student Performance Overview
            </h2>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF Report
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2 pr-4 font-semibold">Student</th>
                <th className="py-2 pr-4 font-semibold">Age / Level</th>
                <th className="py-2 pr-4 font-semibold">Current / Best WPM</th>
                <th className="py-2 pr-4 font-semibold">Accuracy</th>
                <th className="py-2 pr-4 font-semibold">Lessons</th>
                <th className="py-2 pr-4 font-semibold">Today / Total Time</th>
                <th className="py-2 font-semibold no-print">Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {profiles.map((child) => (
                <tr key={child.id}>
                  <td className="py-3 pr-4 font-bold text-slate-900 dark:text-white">{child.name}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {child.age} yrs · {child.learningLevel}
                  </td>
                  <td className="py-3 pr-4 font-mono-typing text-blue-600 dark:text-blue-400 font-semibold">
                    {child.currentWpm} / {child.bestWpm}
                  </td>
                  <td className="py-3 pr-4 font-mono-typing">{child.currentAccuracy}%</td>
                  <td className="py-3 pr-4 font-mono-typing">
                    {child.completedLessonIds.length}/{ALL_LESSONS.length}
                  </td>
                  <td className="py-3 pr-4 font-mono-typing text-xs text-slate-600 dark:text-slate-300">
                    {formatDuration(getTodayPracticeSeconds(child))} / {formatDuration(child.totalPracticeSeconds)}
                  </td>
                  <td className="py-3 no-print">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadCsv(child)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Download className="h-3 w-3" />
                        CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedChildId(child.id)}
                        className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-bold text-white"
                      >
                        Manage
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Student Controls */}
      {selectedChild && (
        <>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Typing Errors & Adaptive Diagnostics — {selectedChild.name}
          </h2>
          {(() => {
            const diag = analyzeProfileAdaptively(selectedChild);
            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Most Missed Keys</p>
                  <p className="mt-1 font-mono-typing text-slate-900 dark:text-white">
                    {diag.weakKeys.length > 0
                      ? diag.weakKeys.map((k) => `${k.key.toUpperCase()} (${k.errorRate}%)`).join(', ')
                      : 'No high-error keys recorded'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Frequently Mistyped Words</p>
                  <p className="mt-1 font-mono-typing text-slate-900 dark:text-white">
                    {diag.frequentMistypedWords.length > 0
                      ? diag.frequentMistypedWords.map((w) => `${w.word} (${w.errors})`).join(', ')
                      : 'None recorded yet'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Adaptive Focus</p>
                  <p className="mt-1 text-slate-900 dark:text-white font-medium">{diag.headline}</p>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
          {/* Goals & Daily Limit */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Goals & Practice Limits — {selectedChild.name}
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Daily Target (min)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={selectedChild.goals.dailyMinutesTarget}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...selectedChild,
                      goals: { ...selectedChild.goals, dailyMinutesTarget: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Daily Max Limit (min, 0 = none)
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={selectedChild.goals.dailyPracticeLimitMinutes}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...selectedChild,
                      goals: { ...selectedChild.goals, dailyPracticeLimitMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Target Speed (WPM)
                </label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={selectedChild.goals.targetWpm}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...selectedChild,
                      goals: { ...selectedChild.goals, targetWpm: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Target Accuracy (%)
                </label>
                <input
                  type="number"
                  min={75}
                  max={100}
                  value={selectedChild.goals.targetAccuracy}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...selectedChild,
                      goals: { ...selectedChild.goals, targetAccuracy: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              {confirmResetId === selectedChild.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-rose-600">Reset all progress?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProfileProgress(selectedChild.id);
                      setConfirmResetId(null);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetId(null)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetId(selectedChild.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset {selectedChild.name}’s Progress
                </button>
              )}

              {profiles.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteProfile(selectedChild.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Profile
                </button>
              )}
            </div>
          </div>

          {/* Teacher Mode: Assign Lessons & Change PIN */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <BookPlus className="h-5 w-5 text-purple-600" />
                Teacher Mode: Assign Lesson to {selectedChild.name}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={assignLessonId}
                  onChange={(e) => setAssignLessonId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {ALL_LESSONS.map((l) => (
                    <option key={l.id} value={l.id}>
                      L{l.levelNumber}.{l.order} — {l.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAssignLesson}
                  className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 whitespace-nowrap shrink-0"
                >
                  Assign Lesson
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Quick Add Child / Classroom Student
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="Student name"
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={4}
                  max={99}
                  value={newStudentAge}
                  onChange={(e) => setNewStudentAge(Number(e.target.value))}
                  className="w-20 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newStudentName.trim()) return;
                    onCreateProfile({
                      name: newStudentName.trim(),
                      age: newStudentAge,
                      avatarId: 'leo',
                      learningLevel: 'Beginner',
                      dailyMinutesTarget: 15,
                      targetWpm: 25,
                    });
                    setNewStudentName('');
                  }}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0"
                >
                  Add
                </button>
              </div>
            </div>

            <form
              onSubmit={handleChangePin}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <KeyRound className="h-4 w-4 text-orange-500" />
                  Update Local Parent PIN
                </div>
                {pinSavedMsg && <span className="text-xs font-semibold text-emerald-600">{pinSavedMsg}</span>}
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="New PIN (4+ digits/chars)"
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-bold text-white dark:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
        </>
      )}
    </div>
  );
};
