import React, { useState } from 'react';
import {
  Anchor,
  Award,
  BookOpenCheck,
  Bot,
  Calculator,
  Car,
  Castle,
  Compass,
  Crosshair,
  Flag,
  Gamepad2,
  Gauge,
  Layers,
  Music,
  Plane,
  Rocket,
  Sparkles,
  SpellCheck,
  Swords,
  Utensils,
  Waves,
  Wind,
} from 'lucide-react';
import { ChildProfile } from '../../types/mixel';
import {
  FallingLetters,
  GameResult,
  KeyboardNinja,
  MixelBalloonPop,
  WordCatcher,
} from './ArcadeActionGames';
import {
  MixelWordRace,
  SentenceBuilder,
  SpaceTypingAdventure,
  TypingTreasureHunt,
} from './AdventureQuestGames';
import {
  AlphabetChallenge,
  NumberChallenge,
  SpellingChallenge,
  TypingChampionship,
} from './SkillChallengeGames';
import {
  CastleArchersDefense,
  GrandPrixHighway,
  MixelKitchenChef,
  OceanSubmarineExplorer,
  RobotFactoryBuilder,
  SkySquadronDefender,
} from './RealisticCanvasGames';
import { CrocodileRiverSnap, TurboCarRacing } from './CrocodileAndRacingGames';
import { AlphaPulseArena, KeystrokeSymphony } from './SingleLetterGames';

interface GameCatalogItem {
  id: string;
  number: number;
  title: string;
  category: 'Arcade' | 'Adventure' | 'Skill';
  isSingleLetter?: boolean;
  description: string;
  focus: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

export const GAMES_CATALOG: GameCatalogItem[] = [
  {
    id: 'balloon_pop',
    number: 1,
    title: 'Mixel Balloon Pop',
    category: 'Arcade',
    isSingleLetter: true,
    description: 'Pop floating sky balloons by typing their letters and words before they drift away.',
    focus: 'Letter recognition & quick reaction',
    icon: Wind,
    accent: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60',
  },
  {
    id: 'word_race',
    number: 2,
    title: 'Mixel Word Race',
    category: 'Adventure',
    description: 'Propels Mixel’s rover ahead of rival clock-bots with fast, clean word bursts.',
    focus: 'Whole-word typing speed',
    icon: Flag,
    accent: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60',
  },
  {
    id: 'keyboard_ninja',
    number: 3,
    title: 'Keyboard Ninja',
    category: 'Arcade',
    description: 'Slice targets in the dojo before their countdown rings run out to stack combos.',
    focus: 'Reflexes & combo streaks',
    icon: Swords,
    accent: 'text-orange-600 bg-orange-50 dark:bg-orange-950/60',
  },
  {
    id: 'falling_letters',
    number: 4,
    title: 'Falling Letters',
    category: 'Arcade',
    isSingleLetter: true,
    description: 'Clear cascading letter and word blocks before they strike the shield floor.',
    focus: 'All-row scanning & accuracy',
    icon: Layers,
    accent: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60',
  },
  {
    id: 'word_catcher',
    number: 5,
    title: 'Word Catcher',
    category: 'Arcade',
    description: 'Steer Mixel’s basket across four lanes by typing descending sky words.',
    focus: 'Steady focus & spelling',
    icon: Gamepad2,
    accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60',
  },
  {
    id: 'space_adventure',
    number: 6,
    title: 'Space Typing Adventure',
    category: 'Adventure',
    description: 'Blast incoming asteroid codes with precision laser bolts to guard your starship.',
    focus: 'Endurance under timer',
    icon: Rocket,
    accent: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60',
  },
  {
    id: 'treasure_hunt',
    number: 7,
    title: 'Typing Treasure Hunt',
    category: 'Adventure',
    description: 'Crack 5 island lock passkeys—mixing letters, capitals, digits, and symbols.',
    focus: 'Mixed symbols & Shift control',
    icon: Compass,
    accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60',
  },
  {
    id: 'sentence_builder',
    number: 8,
    title: 'Sentence Builder',
    category: 'Adventure',
    description: 'Complete engaging stories by typing the exact highlighted missing words.',
    focus: 'Reading comprehension & typing',
    icon: BookOpenCheck,
    accent: 'text-teal-600 bg-teal-50 dark:bg-teal-950/60',
  },
  {
    id: 'alphabet_challenge',
    number: 9,
    title: 'Alphabet Challenge',
    category: 'Skill',
    isSingleLetter: true,
    description: 'Race through A-Z, reverse Z-A, and row-specific letter drills with zero typos.',
    focus: 'Pure alphabet recall',
    icon: Sparkles,
    accent: 'text-fuchsia-600 bg-fuchsia-50 dark:bg-fuchsia-950/60',
  },
  {
    id: 'number_challenge',
    number: 10,
    title: 'Number Challenge',
    category: 'Skill',
    description: 'Practise top-row numbers, numeric keypad entry, and quick math equations.',
    focus: 'Number row & mental math',
    icon: Calculator,
    accent: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60',
  },
  {
    id: 'spelling_challenge',
    number: 11,
    title: 'Spelling Challenge',
    category: 'Skill',
    description: 'Read definitions and phonetic hints to spell tricky English words cleanly.',
    focus: 'English spelling mastery',
    icon: SpellCheck,
    accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60',
  },
  {
    id: 'typing_championship',
    number: 12,
    title: 'Typing Championship',
    category: 'Skill',
    description: 'Compete against a live Championship Pace Ghost to smash your personal best!',
    focus: 'Timed speed & consistency',
    icon: Award,
    accent: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60',
  },
  {
    id: 'sky_squadron',
    number: 13,
    title: 'Sky Squadron Defender',
    category: 'Arcade',
    description: 'Pilot Mixel’s fighter jet above clouds and fire twin plasma lasers at saucer drones.',
    focus: 'Target locking & speed',
    icon: Plane,
    accent: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60',
  },
  {
    id: 'kitchen_chef',
    number: 14,
    title: 'Mixel Kitchen Chef',
    category: 'Arcade',
    description: 'Cook burgers, pizza, tacos, and smoothies for hungry diner customers before timers run out.',
    focus: 'Multi-target word scanning',
    icon: Utensils,
    accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60',
  },
  {
    id: 'ocean_submarine',
    number: 15,
    title: 'Ocean Submarine Explorer',
    category: 'Adventure',
    description: 'Steer Mixel’s yellow submarine through sunlit reefs and pulse sonar at sea treasures.',
    focus: 'Smooth focus & deep-sea discovery',
    icon: Anchor,
    accent: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60',
  },
  {
    id: 'grand_prix',
    number: 16,
    title: 'Grand Prix Highway',
    category: 'Adventure',
    description: 'Race down a 3D perspective highway! Trigger blue flame Turbo Boosts to overtake rivals.',
    focus: 'Continuous sprint bursts',
    icon: Car,
    accent: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60',
  },
  {
    id: 'castle_defense',
    number: 17,
    title: 'Castle Archers Defense',
    category: 'Adventure',
    description: 'Defend the sunset fortress by loosing arcing golden arrows at advancing clockwork knights.',
    focus: 'Accuracy under pressure',
    icon: Castle,
    accent: 'text-orange-600 bg-orange-50 dark:bg-orange-950/60',
  },
  {
    id: 'robot_factory',
    number: 18,
    title: 'Robot Factory Builder',
    category: 'Skill',
    description: 'Grab blueprint part crates off a moving conveyor belt to build Mixel Bots stage by stage.',
    focus: 'Precision assembly rhythm',
    icon: Bot,
    accent: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60',
  },
  {
    id: 'crocodile_snap',
    number: 19,
    title: 'Crocodile River Snap',
    category: 'Arcade',
    description: 'Swim-animated crocodiles approach the tropical river dock—type each word to splash-feed them safely!',
    focus: 'Fast scanning & lane reflexes',
    icon: Waves,
    accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60',
  },
  {
    id: 'turbo_racing',
    number: 20,
    title: 'Turbo Car Racing',
    category: 'Adventure',
    description: 'Weave through 4 asphalt speedway lanes with live RPM telemetry, nitro flames, and rival GT sports cars!',
    focus: 'High-speed word bursts & nitro streaks',
    icon: Gauge,
    accent: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60',
  },
  {
    id: 'keystroke_rhythm',
    number: 21,
    title: 'Keystroke Rhythm Studio',
    category: 'Arcade',
    isSingleLetter: true,
    description: '8-lane finger-colored single-letter rhythm arena with instant keystroke capture, strike rings, and voice callouts.',
    focus: 'Finger-lane precision & spoken callouts',
    icon: Music,
    accent: 'text-violet-600 bg-violet-50 dark:bg-violet-950/60',
  },
  {
    id: 'alpha_pulse',
    number: 22,
    title: 'Alpha Pulse Reflexes',
    category: 'Skill',
    isSingleLetter: true,
    description: 'Studio-grade single-letter target radar with live QWERTY mastery sweep, finger cues, and voice guidance.',
    focus: 'Instant A–Z recall & accuracy',
    icon: Crosshair,
    accent: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60',
  },
];

interface TypingGamesHubProps {
  profile: ChildProfile;
  onGameComplete: (result: GameResult) => void;
}

export const TypingGamesHub: React.FC<TypingGamesHubProps> = ({ profile, onGameComplete }) => {
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | 'Single Letter' | 'Arcade' | 'Adventure' | 'Skill'>('All');

  const getBest = (id: string) => profile.gameScores[id]?.bestScore || 0;

  if (activeGameId) {
    const commonProps = {
      gameId: activeGameId,
      bestScore: getBest(activeGameId),
      onFinish: onGameComplete,
      onExit: () => setActiveGameId(null),
    };
    switch (activeGameId) {
      case 'balloon_pop': return <MixelBalloonPop {...commonProps} />;
      case 'word_race': return <MixelWordRace {...commonProps} />;
      case 'keyboard_ninja': return <KeyboardNinja {...commonProps} />;
      case 'falling_letters': return <FallingLetters {...commonProps} />;
      case 'word_catcher': return <WordCatcher {...commonProps} />;
      case 'space_adventure': return <SpaceTypingAdventure {...commonProps} />;
      case 'treasure_hunt': return <TypingTreasureHunt {...commonProps} />;
      case 'sentence_builder': return <SentenceBuilder {...commonProps} />;
      case 'alphabet_challenge': return <AlphabetChallenge {...commonProps} />;
      case 'number_challenge': return <NumberChallenge {...commonProps} />;
      case 'spelling_challenge': return <SpellingChallenge {...commonProps} />;
      case 'typing_championship': return <TypingChampionship {...commonProps} />;
      case 'sky_squadron': return <SkySquadronDefender {...commonProps} />;
      case 'kitchen_chef': return <MixelKitchenChef {...commonProps} />;
      case 'ocean_submarine': return <OceanSubmarineExplorer {...commonProps} />;
      case 'grand_prix': return <GrandPrixHighway {...commonProps} />;
      case 'castle_defense': return <CastleArchersDefense {...commonProps} />;
      case 'robot_factory': return <RobotFactoryBuilder {...commonProps} />;
      case 'crocodile_snap': return <CrocodileRiverSnap {...commonProps} />;
      case 'turbo_racing': return <TurboCarRacing {...commonProps} />;
      case 'keystroke_rhythm': return <KeystrokeSymphony {...commonProps} />;
      case 'alpha_pulse': return <AlphaPulseArena {...commonProps} />;
    }
  }

  const visibleGames =
    filter === 'All'
      ? GAMES_CATALOG
      : filter === 'Single Letter'
      ? GAMES_CATALOG.filter((g) => g.isSingleLetter)
      : GAMES_CATALOG.filter((g) => g.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Mixel Typing Arcade
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Twenty-two complete offline educational games with animated worlds, finger-guided single-letter drills, and voice callouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start">
          {(['All', 'Single Letter', 'Arcade', 'Adventure', 'Skill'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === cat
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visibleGames.map((game) => {
          const Icon = game.icon;
          const record = profile.gameScores[game.id];
          return (
            <div
              key={game.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${game.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-typing tabular-nums">
                    Game {game.number} · {game.category}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{game.title}</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {game.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {record ? (
                    <>
                      Best: <strong className="text-slate-900 dark:text-white font-mono-typing">{record.bestScore}</strong> · {record.plays} plays
                    </>
                  ) : (
                    <span>{game.focus}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGameId(game.id)}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  Play Now
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
