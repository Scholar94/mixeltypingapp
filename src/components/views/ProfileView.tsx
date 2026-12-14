import React, { useState } from 'react';
import { Check, Plus, Upload, UserCheck } from 'lucide-react';
import { ChildProfile } from '../../types/mixel';
import { AVATAR_OPTIONS, getAvatarUrl } from '../../utils/storage';
import { formatDuration } from '../../utils/typingMetrics';

interface ProfileViewProps {
  profiles: ChildProfile[];
  activeProfile: ChildProfile;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (data: {
    name: string;
    age: number;
    avatarId: string;
    learningLevel: ChildProfile['learningLevel'];
    dailyMinutesTarget: number;
    targetWpm: number;
    customAvatarDataUrl?: string;
  }) => void;
  onUpdateProfile: (profile: ChildProfile) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState(8);
  const [avatarId, setAvatarId] = useState('leo');
  const [customPhoto, setCustomPhoto] = useState<string | undefined>(undefined);
  const [level, setLevel] = useState<ChildProfile['learningLevel']>('Beginner');
  const [dailyMin, setDailyMin] = useState(15);
  const [targetWpm, setTargetWpm] = useState(25);

  // Edit active profile fields
  const [editName, setEditName] = useState(activeProfile.name);
  const [editAge, setEditAge] = useState(activeProfile.age);
  const [editLevel, setEditLevel] = useState(activeProfile.learningLevel);
  const [editAvatar, setEditAvatar] = useState(activeProfile.avatarId);
  const [editTheme, setEditTheme] = useState<'light' | 'dark'>(activeProfile.preferredTheme);
  const [savedMsg, setSavedMsg] = useState('');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, forActive: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : undefined;
      if (!url) return;
      if (forActive) {
        onUpdateProfile({ ...activeProfile, customAvatarDataUrl: url });
        setSavedMsg('Profile photograph updated locally.');
      } else {
        setCustomPhoto(url);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateProfile({
      name: name.trim(),
      age,
      avatarId,
      learningLevel: level,
      dailyMinutesTarget: dailyMin,
      targetWpm,
      customAvatarDataUrl: customPhoto,
    });
    setName('');
    setCustomPhoto(undefined);
    setShowCreate(false);
  };

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...activeProfile,
      name: editName.trim() || activeProfile.name,
      age: editAge,
      learningLevel: editLevel,
      avatarId: editAvatar,
      preferredTheme: editTheme,
    });
    setSavedMsg('Profile changes saved locally.');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Student Profiles
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Switch between learners on this computer—each student’s progress, stars, and certificates are saved independently offline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Student Profile
        </button>
      </div>

      {/* Create New Profile Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create New Student Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                Child’s Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Sam"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                Age
              </label>
              <input
                type="number"
                min={4}
                max={99}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                Starting Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as ChildProfile['learningLevel'])}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Explorer">Explorer</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                Daily Goal (minutes) & Target WPM
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={dailyMin}
                  onChange={(e) => setDailyMin(Number(e.target.value))}
                  aria-label="Daily minutes"
                  className="w-1/2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
                />
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={targetWpm}
                  onChange={(e) => setTargetWpm(Number(e.target.value))}
                  aria-label="Target WPM"
                  className="w-1/2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
              Choose Avatar or Upload Local Photo
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => {
                    setAvatarId(av.id);
                    setCustomPhoto(undefined);
                  }}
                  className={`flex items-center gap-2 rounded-xl border p-2 text-xs font-semibold ${
                    avatarId === av.id && !customPhoto
                      ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50 dark:bg-blue-950/40'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <img
                    src={av.src}
                    alt={av.label}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 rounded-lg object-cover"
                  />
                  <span>{av.label.split(' ')[0]}</span>
                </button>
              ))}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e, false)}
                />
              </label>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              Create Profile
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Profile Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map((p) => {
          const isActive = p.id === activeProfile.id;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-5 transition-colors ${
                isActive
                  ? 'border-blue-600 bg-white dark:bg-slate-900 ring-2 ring-blue-500/15'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-4">
                <img
                  src={getAvatarUrl(p.avatarId, p.customAvatarDataUrl)}
                  alt={`${p.name} avatar`}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                    {p.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Age {p.age} · {p.learningLevel}
                  </p>
                  <p className="text-xs font-mono-typing text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
                    {p.currentWpm} WPM · {p.currentAccuracy}% Acc · {p.stars} stars
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  {p.completedLessonIds.length} lessons · {formatDuration(p.totalPracticeSeconds)}
                </span>
                {isActive ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                    <UserCheck className="h-3.5 w-3.5" />
                    Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProfile(p.id);
                      setEditName(p.name);
                      setEditAge(p.age);
                      setEditLevel(p.learningLevel);
                      setEditAvatar(p.avatarId);
                      setEditTheme(p.preferredTheme);
                    }}
                    className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90"
                  >
                    Switch To {p.name}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Customize Active Profile */}
      <form
        onSubmit={handleEditSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Edit Active Profile ({activeProfile.name})
          </h2>
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {savedMsg}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
              Age
            </label>
            <input
              type="number"
              min={4}
              max={99}
              value={editAge}
              onChange={(e) => setEditAge(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-typing"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
              Learning Level
            </label>
            <select
              value={editLevel}
              onChange={(e) => setEditLevel(e.target.value as ChildProfile['learningLevel'])}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Explorer">Explorer</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
              Preferred Theme
            </label>
            <select
              value={editTheme}
              onChange={(e) => setEditTheme(e.target.value as 'light' | 'dark')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {AVATAR_OPTIONS.map((av) => (
            <button
              key={av.id}
              type="button"
              onClick={() => {
                setEditAvatar(av.id);
                onUpdateProfile({ ...activeProfile, avatarId: av.id, customAvatarDataUrl: undefined });
              }}
              className={`rounded-xl border p-1.5 ${
                activeProfile.avatarId === av.id && !activeProfile.customAvatarDataUrl
                  ? 'border-blue-600 ring-2 ring-blue-500/20'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <img
                src={av.src}
                alt={av.label}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-lg object-cover"
              />
            </button>
          ))}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
            <Upload className="h-3.5 w-3.5" />
            Change Photo
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePhotoUpload(e, true)}
            />
          </label>
          <button
            type="submit"
            className="ml-auto rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700"
          >
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
};
