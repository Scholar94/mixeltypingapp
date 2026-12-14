import React, { useState } from 'react';
import { BookOpen, PenTool, Plus, Save, Trash2 } from 'lucide-react';
import { EDUCATIONAL_STORIES } from '../../data/storiesAndDictionary';
import { AppSettings, ChildProfile, CreativeStory, PracticeSession, StoryPassage } from '../../types/mixel';
import { TypingEngine } from '../TypingEngine';

interface StoryTypingViewProps {
  profile: ChildProfile;
  settings: AppSettings;
  onSessionComplete: (
    session: PracticeSession,
    keyDeltas: Record<string, { attempts: number; errors: number; totalTimeMs: number }>,
    wordDeltas: Record<string, { errors: number; attempts: number }>
  ) => void;
  onSaveCreativeStory: (story: CreativeStory) => void;
  onDeleteCreativeStory: (storyId: string) => void;
}

export const StoryTypingView: React.FC<StoryTypingViewProps> = ({
  profile,
  settings,
  onSessionComplete,
  onSaveCreativeStory,
  onDeleteCreativeStory,
}) => {
  const [tab, setTab] = useState<'stories' | 'creative'>('stories');
  const [activeStory, setActiveStory] = useState<StoryPassage | null>(null);

  // Creative Writing Studio state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [storyTitle, setStoryTitle] = useState('');
  const [storyBody, setStoryBody] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  if (activeStory) {
    return (
      <TypingEngine
        key={activeStory.id}
        profileId={profile.id}
        studentName={profile.name}
        title={`Story: ${activeStory.title}`}
        targetText={activeStory.text}
        mode="free"
        targetWpm={20}
        targetAccuracy={90}
        settings={settings}
        onComplete={onSessionComplete}
        onBack={() => setActiveStory(null)}
      />
    );
  }

  const handleSaveStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyTitle.trim() || !storyBody.trim()) return;
    const words = storyBody.trim().split(/\s+/).length;
    const record: CreativeStory = {
      id: editingId || `cstory_${Date.now()}`,
      title: storyTitle.trim(),
      content: storyBody.trim(),
      wordCount: words,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveCreativeStory(record);
    setSaveNotice('Saved locally to your Mixel Story Book!');
    setTimeout(() => setSaveNotice(''), 2500);
  };

  const handleLoadIntoEditor = (s: CreativeStory) => {
    setEditingId(s.id);
    setStoryTitle(s.title);
    setStoryBody(s.content);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Story Typing & Creative Writing
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Practise fluency by typing illustrated educational stories, or write and save your own original stories locally.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('stories')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
              tab === 'stories'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Educational Stories
          </button>
          <button
            type="button"
            onClick={() => setTab('creative')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
              tab === 'creative'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Creative Writing Studio
          </button>
        </div>
      </div>

      {tab === 'stories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {EDUCATIONAL_STORIES.map((st) => (
            <div
              key={st.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {st.category} · {st.readingLevel}
                </p>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">{st.title}</h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {st.summary}
                </p>
                <p className="mt-3 text-xs font-mono-typing text-slate-400 tabular-nums">
                  {st.text.split(/\s+/).length} words
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveStory(st)}
                className="mt-5 w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Type This Story
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'creative' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveStory}
            className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Write Your Own Story
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setStoryTitle('');
                  setStoryBody('');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" />
                New Blank Page
              </button>
            </div>

            <input
              type="text"
              required
              value={storyTitle}
              onChange={(e) => setStoryTitle(e.target.value)}
              placeholder="Story title (e.g., The Midnight Comet)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-base font-semibold focus:border-blue-600 focus:outline-none"
            />

            <textarea
              rows={9}
              required
              value={storyBody}
              onChange={(e) => setStoryBody(e.target.value)}
              placeholder="Once upon a time, Mixel found a glowing keyboard inside an ancient library..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 text-base leading-relaxed focus:border-blue-600 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono-typing text-slate-500 tabular-nums">
                Word count: {storyBody.trim() ? storyBody.trim().split(/\s+/).length : 0}
              </span>
              <div className="flex items-center gap-3">
                {saveNotice && (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {saveNotice}
                  </span>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  Save Story Locally
                </button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Saved Local Stories ({profile.creativeStories.length})
            </h2>
            {profile.creativeStories.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Stories you write and save appear here automatically for reading, editing, or re-typing practice.
              </p>
            ) : (
              <div className="space-y-3">
                {profile.creativeStories.map((cs) => (
                  <div
                    key={cs.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">{cs.title}</h3>
                        <p className="text-xs text-slate-500 font-mono-typing tabular-nums">
                          {cs.wordCount} words · Updated {cs.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteCreativeStory(cs.id)}
                        aria-label={`Delete ${cs.title}`}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadIntoEditor(cs)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveStory({
                            id: cs.id,
                            title: cs.title,
                            category: 'My Creative Story',
                            readingLevel: 'Beginner',
                            summary: 'Your own creative writing passage',
                            text: cs.content,
                          })
                        }
                        className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Practise Typing It
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
