import React, { useState } from 'react';
import { Hand } from 'lucide-react';
import { FingerId, KeyboardLayoutId } from '../types/mixel';

interface KeySpec {
  id: string;
  label: string;
  shiftLabel?: string;
  char?: string;
  shiftChar?: string;
  width?: number;
  finger: FingerId;
  hand: 'left' | 'right';
}

interface InteractiveKeyboardProps {
  targetChar?: string;
  pressedChar?: string | null;
  layout?: KeyboardLayoutId;
  showFingerGuides?: boolean;
  highlightShortcut?: string[];
  highlightKeys?: string[];
  showNumpadAndNav?: boolean;
  onVirtualKeyClick?: (keyValue: string) => void;
}

const FINGER_META: Record<
  FingerId,
  {
    label: string;
    homeKey: string;
    hand: 'Left' | 'Right';
    colorBg: string;
    colorRing: string;
    fillColor: string;
  }
> = {
  left_pinky: {
    label: 'Left Pinky',
    homeKey: 'A',
    hand: 'Left',
    colorBg: 'bg-purple-100/80 dark:bg-purple-950/60 text-purple-900 dark:text-purple-100',
    colorRing: 'border-purple-300 dark:border-purple-700',
    fillColor: '#7C3AED',
  },
  left_ring: {
    label: 'Left Ring',
    homeKey: 'S',
    hand: 'Left',
    colorBg: 'bg-blue-100/80 dark:bg-blue-950/60 text-blue-900 dark:text-blue-100',
    colorRing: 'border-blue-300 dark:border-blue-700',
    fillColor: '#2563EB',
  },
  left_middle: {
    label: 'Left Middle',
    homeKey: 'D',
    hand: 'Left',
    colorBg: 'bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100',
    colorRing: 'border-emerald-300 dark:border-emerald-700',
    fillColor: '#059669',
  },
  left_index: {
    label: 'Left Index',
    homeKey: 'F',
    hand: 'Left',
    colorBg: 'bg-orange-100/80 dark:bg-orange-950/60 text-orange-900 dark:text-orange-100',
    colorRing: 'border-orange-300 dark:border-orange-700',
    fillColor: '#EA580C',
  },
  left_thumb: {
    label: 'Left Thumb',
    homeKey: 'Space',
    hand: 'Left',
    colorBg: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100',
    colorRing: 'border-slate-300 dark:border-slate-600',
    fillColor: '#64748B',
  },
  right_thumb: {
    label: 'Right Thumb',
    homeKey: 'Space',
    hand: 'Right',
    colorBg: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100',
    colorRing: 'border-slate-300 dark:border-slate-600',
    fillColor: '#64748B',
  },
  right_index: {
    label: 'Right Index',
    homeKey: 'J',
    hand: 'Right',
    colorBg: 'bg-amber-100/80 dark:bg-amber-950/60 text-amber-900 dark:text-amber-100',
    colorRing: 'border-amber-300 dark:border-amber-700',
    fillColor: '#D97706',
  },
  right_middle: {
    label: 'Right Middle',
    homeKey: 'K',
    hand: 'Right',
    colorBg: 'bg-teal-100/80 dark:bg-teal-950/60 text-teal-900 dark:text-teal-100',
    colorRing: 'border-teal-300 dark:border-teal-700',
    fillColor: '#0D9488',
  },
  right_ring: {
    label: 'Right Ring',
    homeKey: 'L',
    hand: 'Right',
    colorBg: 'bg-sky-100/80 dark:bg-sky-950/60 text-sky-900 dark:text-sky-100',
    colorRing: 'border-sky-300 dark:border-sky-700',
    fillColor: '#0284C7',
  },
  right_pinky: {
    label: 'Right Pinky',
    homeKey: ';',
    hand: 'Right',
    colorBg: 'bg-fuchsia-100/80 dark:bg-fuchsia-950/60 text-fuchsia-900 dark:text-fuchsia-100',
    colorRing: 'border-fuchsia-300 dark:border-fuchsia-700',
    fillColor: '#C026D3',
  },
};

function getMainRows(layout: KeyboardLayoutId): KeySpec[][] {
  const isUk = layout === 'qwerty_uk';
  const isQwertz = layout === 'qwertz';

  const rowNum: KeySpec[] = [
    { id: '`', label: '`', shiftLabel: '~', char: '`', shiftChar: '~', finger: 'left_pinky', hand: 'left' },
    { id: '1', label: '1', shiftLabel: '!', char: '1', shiftChar: '!', finger: 'left_pinky', hand: 'left' },
    { id: '2', label: '2', shiftLabel: isUk ? '"' : '@', char: '2', shiftChar: isUk ? '"' : '@', finger: 'left_ring', hand: 'left' },
    { id: '3', label: '3', shiftLabel: isUk ? '£' : '#', char: '3', shiftChar: isUk ? '£' : '#', finger: 'left_middle', hand: 'left' },
    { id: '4', label: '4', shiftLabel: '$', char: '4', shiftChar: '$', finger: 'left_index', hand: 'left' },
    { id: '5', label: '5', shiftLabel: '%', char: '5', shiftChar: '%', finger: 'left_index', hand: 'left' },
    { id: '6', label: '6', shiftLabel: '^', char: '6', shiftChar: '^', finger: 'right_index', hand: 'right' },
    { id: '7', label: '7', shiftLabel: '&', char: '7', shiftChar: '&', finger: 'right_index', hand: 'right' },
    { id: '8', label: '8', shiftLabel: '*', char: '8', shiftChar: '*', finger: 'right_middle', hand: 'right' },
    { id: '9', label: '9', shiftLabel: '(', char: '9', shiftChar: '(', finger: 'right_ring', hand: 'right' },
    { id: '0', label: '0', shiftLabel: ')', char: '0', shiftChar: ')', finger: 'right_pinky', hand: 'right' },
    { id: '-', label: '-', shiftLabel: '_', char: '-', shiftChar: '_', finger: 'right_pinky', hand: 'right' },
    { id: '=', label: '=', shiftLabel: '+', char: '=', shiftChar: '+', finger: 'right_pinky', hand: 'right' },
    { id: 'Backspace', label: 'Back', width: 2, finger: 'right_pinky', hand: 'right' },
  ];

  const rowTop: KeySpec[] = [
    { id: 'Tab', label: 'Tab', width: 1.5, finger: 'left_pinky', hand: 'left' },
    { id: 'q', label: 'Q', char: 'q', shiftChar: 'Q', finger: 'left_pinky', hand: 'left' },
    { id: 'w', label: 'W', char: 'w', shiftChar: 'W', finger: 'left_ring', hand: 'left' },
    { id: 'e', label: 'E', char: 'e', shiftChar: 'E', finger: 'left_middle', hand: 'left' },
    { id: 'r', label: 'R', char: 'r', shiftChar: 'R', finger: 'left_index', hand: 'left' },
    { id: 't', label: 'T', char: 't', shiftChar: 'T', finger: 'left_index', hand: 'left' },
    {
      id: isQwertz ? 'z' : 'y',
      label: isQwertz ? 'Z' : 'Y',
      char: isQwertz ? 'z' : 'y',
      shiftChar: isQwertz ? 'Z' : 'Y',
      finger: 'right_index',
      hand: 'right',
    },
    { id: 'u', label: 'U', char: 'u', shiftChar: 'U', finger: 'right_index', hand: 'right' },
    { id: 'i', label: 'I', char: 'i', shiftChar: 'I', finger: 'right_middle', hand: 'right' },
    { id: 'o', label: 'O', char: 'o', shiftChar: 'O', finger: 'right_ring', hand: 'right' },
    { id: 'p', label: 'P', char: 'p', shiftChar: 'P', finger: 'right_pinky', hand: 'right' },
    { id: '[', label: '[', shiftLabel: '{', char: '[', shiftChar: '{', finger: 'right_pinky', hand: 'right' },
    { id: ']', label: ']', shiftLabel: '}', char: ']', shiftChar: '}', finger: 'right_pinky', hand: 'right' },
    { id: '\\', label: '\\', shiftLabel: '|', char: '\\', shiftChar: '|', width: 1.5, finger: 'right_pinky', hand: 'right' },
  ];

  const rowHome: KeySpec[] = [
    { id: 'CapsLock', label: 'Caps', width: 1.75, finger: 'left_pinky', hand: 'left' },
    { id: 'a', label: 'A', char: 'a', shiftChar: 'A', finger: 'left_pinky', hand: 'left' },
    { id: 's', label: 'S', char: 's', shiftChar: 'S', finger: 'left_ring', hand: 'left' },
    { id: 'd', label: 'D', char: 'd', shiftChar: 'D', finger: 'left_middle', hand: 'left' },
    { id: 'f', label: 'F', char: 'f', shiftChar: 'F', finger: 'left_index', hand: 'left' },
    { id: 'g', label: 'G', char: 'g', shiftChar: 'G', finger: 'left_index', hand: 'left' },
    { id: 'h', label: 'H', char: 'h', shiftChar: 'H', finger: 'right_index', hand: 'right' },
    { id: 'j', label: 'J', char: 'j', shiftChar: 'J', finger: 'right_index', hand: 'right' },
    { id: 'k', label: 'K', char: 'k', shiftChar: 'K', finger: 'right_middle', hand: 'right' },
    { id: 'l', label: 'L', char: 'l', shiftChar: 'L', finger: 'right_ring', hand: 'right' },
    { id: ';', label: ';', shiftLabel: ':', char: ';', shiftChar: ':', finger: 'right_pinky', hand: 'right' },
    { id: "'", label: "'", shiftLabel: isUk ? '@' : '"', char: "'", shiftChar: isUk ? '@' : '"', finger: 'right_pinky', hand: 'right' },
    { id: 'Enter', label: 'Enter', width: 2.25, finger: 'right_pinky', hand: 'right' },
  ];

  const rowBottom: KeySpec[] = [
    { id: 'ShiftLeft', label: 'Shift', width: 2.25, finger: 'left_pinky', hand: 'left' },
    {
      id: isQwertz ? 'y' : 'z',
      label: isQwertz ? 'Y' : 'Z',
      char: isQwertz ? 'y' : 'z',
      shiftChar: isQwertz ? 'Y' : 'Z',
      finger: 'left_pinky',
      hand: 'left',
    },
    { id: 'x', label: 'X', char: 'x', shiftChar: 'X', finger: 'left_ring', hand: 'left' },
    { id: 'c', label: 'C', char: 'c', shiftChar: 'C', finger: 'left_middle', hand: 'left' },
    { id: 'v', label: 'V', char: 'v', shiftChar: 'V', finger: 'left_index', hand: 'left' },
    { id: 'b', label: 'B', char: 'b', shiftChar: 'B', finger: 'left_index', hand: 'left' },
    { id: 'n', label: 'N', char: 'n', shiftChar: 'N', finger: 'right_index', hand: 'right' },
    { id: 'm', label: 'M', char: 'm', shiftChar: 'M', finger: 'right_index', hand: 'right' },
    { id: ',', label: ',', shiftLabel: '<', char: ',', shiftChar: '<', finger: 'right_middle', hand: 'right' },
    { id: '.', label: '.', shiftLabel: '>', char: '.', shiftChar: '>', finger: 'right_ring', hand: 'right' },
    { id: '/', label: '/', shiftLabel: '?', char: '/', shiftChar: '?', finger: 'right_pinky', hand: 'right' },
    { id: 'ShiftRight', label: 'Shift', width: 2.75, finger: 'right_pinky', hand: 'right' },
  ];

  const rowSpace: KeySpec[] = [
    { id: 'ControlLeft', label: 'Ctrl', width: 1.25, finger: 'left_pinky', hand: 'left' },
    { id: 'WinLeft', label: 'Win', width: 1.25, finger: 'left_thumb', hand: 'left' },
    { id: 'AltLeft', label: 'Alt', width: 1.25, finger: 'left_thumb', hand: 'left' },
    { id: ' ', label: 'Space', char: ' ', width: 6.25, finger: 'right_thumb', hand: 'right' },
    { id: 'AltRight', label: 'Alt', width: 1.25, finger: 'right_thumb', hand: 'right' },
    { id: 'Fn', label: 'Fn', width: 1.25, finger: 'right_pinky', hand: 'right' },
    { id: 'ControlRight', label: 'Ctrl', width: 1.25, finger: 'right_pinky', hand: 'right' },
  ];

  return [rowNum, rowTop, rowHome, rowBottom, rowSpace];
}

const FUNCTION_ROW = [
  'Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
];

// Anatomical SVG Dual-Hand Placement Component
const DualHandPlacementVisual: React.FC<{
  activeFinger: FingerId | null;
  needsShift: 'ShiftLeft' | 'ShiftRight' | null;
  targetChar?: string;
}> = ({ activeFinger, needsShift, targetChar }) => {
  const isLit = (f: FingerId) =>
    activeFinger === f ||
    (needsShift === 'ShiftLeft' && f === 'left_pinky') ||
    (needsShift === 'ShiftRight' && f === 'right_pinky');

  const fingerStyle = (f: FingerId) => {
    const lit = isLit(f);
    return {
      fill: lit ? FINGER_META[f].fillColor : 'rgba(226, 232, 240, 0.85)',
      stroke: lit ? '#0F172A' : '#64748B',
      strokeWidth: lit ? 2.2 : 1.3,
      transform: lit ? 'translateY(-4px)' : 'translateY(0px)',
      transition: 'all 140ms ease-out',
    };
  };

  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-6 py-2">
      {/* Left Hand SVG */}
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 210 145" className="w-48 h-32 drop-shadow-xs" aria-label="Left hand finger placement">
          {/* Wrist & Palm */}
          <path
            d="M42,140 L42,95 C42,74 55,66 75,66 L128,66 C145,66 155,76 155,95 L155,140 Z"
            fill="rgba(241, 245, 249, 0.9)"
            stroke="#94A3B8"
            strokeWidth="1.5"
          />
          {/* Left Pinky (A) */}
          <g style={fingerStyle('left_pinky')}>
            <rect x="44" y="34" width="20" height="44" rx="10" fill={isLit('left_pinky') ? '#7C3AED' : '#EDE9FE'} stroke={isLit('left_pinky') ? '#4C1D95' : '#8B5CF6'} strokeWidth="1.6" />
            <text x="54" y="54" textAnchor="middle" fontSize="10" fontWeight="700" fill={isLit('left_pinky') ? '#FFFFFF' : '#5B21B6'}>A</text>
          </g>
          {/* Left Ring (S) */}
          <g style={fingerStyle('left_ring')}>
            <rect x="69" y="18" width="21" height="56" rx="10.5" fill={isLit('left_ring') ? '#2563EB' : '#DBEAFE'} stroke={isLit('left_ring') ? '#1E3A8A' : '#3B82F6'} strokeWidth="1.6" />
            <text x="79.5" y="40" textAnchor="middle" fontSize="10" fontWeight="700" fill={isLit('left_ring') ? '#FFFFFF' : '#1D4ED8'}>S</text>
          </g>
          {/* Left Middle (D) */}
          <g style={fingerStyle('left_middle')}>
            <rect x="95" y="10" width="22" height="62" rx="11" fill={isLit('left_middle') ? '#059669' : '#D1FAE5'} stroke={isLit('left_middle') ? '#064E3B' : '#10B981'} strokeWidth="1.6" />
            <text x="106" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill={isLit('left_middle') ? '#FFFFFF' : '#047857'}>D</text>
          </g>
          {/* Left Index (F) */}
          <g style={fingerStyle('left_index')}>
            <rect x="122" y="20" width="22" height="54" rx="11" fill={isLit('left_index') ? '#EA580C' : '#FFEDD5'} stroke={isLit('left_index') ? '#7C2D12' : '#F97316'} strokeWidth="1.6" />
            <text x="133" y="42" textAnchor="middle" fontSize="10" fontWeight="700" fill={isLit('left_index') ? '#FFFFFF' : '#C2410C'}>F</text>
          </g>
          {/* Left Thumb (Space) */}
          <g style={fingerStyle('left_thumb')}>
            <rect x="148" y="82" width="42" height="20" rx="10" transform="rotate(-18 165 92)" fill={isLit('left_thumb') ? '#475569' : '#E2E8F0'} stroke="#64748B" strokeWidth="1.6" />
          </g>
          <text x="98" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">LEFT HAND</text>
          <text x="98" y="129" textAnchor="middle" fontSize="9.5" fill="#64748B">Home: A · S · D · F</text>
        </svg>
      </div>

      {/* Center Instruction Callout */}
      <div className="min-w-52 max-w-xs text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3">
        {targetChar ? (
          <>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Proper Finger Movement
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {activeFinger ? (
                <>
                  Move <span className="text-blue-600 dark:text-blue-400">{FINGER_META[activeFinger].label}</span>
                  {FINGER_META[activeFinger].homeKey !== 'Space' && (
                    <> from <strong>{FINGER_META[activeFinger].homeKey}</strong></>
                  )}
                  {' → '}
                  <span className="font-mono-typing text-orange-600 dark:text-orange-400">
                    {targetChar === ' ' ? 'Spacebar' : targetChar}
                  </span>
                </>
              ) : (
                'Tap highlighted key'
              )}
            </p>
            {needsShift && (
              <p className="mt-1 text-xs font-semibold text-purple-600 dark:text-purple-400">
                Hold {needsShift === 'ShiftLeft' ? 'Left Shift (Left Pinky)' : 'Right Shift (Right Pinky)'}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Beginner Home Row Position
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Rest left fingers on <strong>A S D F</strong>, right fingers on <strong>J K L ;</strong>, and thumbs over <strong>Space</strong>.
            </p>
          </>
        )}
      </div>

      {/* Right Hand SVG */}
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 210 145" className="w-48 h-32 drop-shadow-xs" aria-label="Right hand finger placement">
          {/* Wrist & Palm */}
          <path
            d="M55,140 L55,95 C55,76 65,66 82,66 L135,66 C155,66 168,74 168,95 L168,140 Z"
            fill="rgba(241, 245, 249, 0.9)"
            stroke="#94A3B8"
            strokeWidth="1.5"
          />
          {/* Right Thumb (Space) */}
          <g style={fingerStyle('right_thumb')}>
            <rect x="20" y="82" width="42" height="20" rx="10" transform="rotate(18 45 92)" fill={isLit('right_thumb') ? '#475569' : '#E2E8F0'} stroke="#64748B" strokeWidth="1.6" />
          </g>
          {/* Right Index (J) */}
          <g style={fingerStyle('right_index')}>
            <rect x="66" y="20" width="22" height="54" rx="11" fill={isLit('right_index') ? '#D97706' : '#FEF3C7'} stroke={isLit('right_index') ? '#78350F' : '#F59E0B'} strokeWidth="1.6" />
            <text x="77" y="42" textAnchor="middle" fontSize="10" fontWeight="700" fill={isLit('right_index') ? '#FFFFFF' : '#B45309'}>J</text>
          </g>
          {/* Right Middle (K) */}
          <g style={fingerStyle('right_middle')}>
            <rect x="93" y="10" width="22" height="62" rx="11" fill={isLit('right_middle') ? '#0D9488' : '#CCFBF1'} stroke={isLit('right_middle') ? '#134E4A' : '#14B8A6'} strokeWidth="1.6" />
            <text x="104" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill={isLit('right_middle') ? '#FFFFFF' : '#0F766E'}>K</text>
          </g>
          {/* Right Ring (L) */}
          <g style={fingerStyle('right_ring')}>
            <rect x="120" y="18" width="21" height="56" rx="10.5" fill={isLit('right_ring') ? '#0284C7' : '#E0F2FE'} stroke={isLit('right_ring') ? '#0C4A6E' : '#0EA5E9'} strokeWidth="1.6" />
            <text x="130.5" y="40" textAnchor="middle" fontSize="10" fontWeight="700" fill={isLit('right_ring') ? '#FFFFFF' : '#0369A1'}>L</text>
          </g>
          {/* Right Pinky (;) */}
          <g style={fingerStyle('right_pinky')}>
            <rect x="146" y="34" width="20" height="44" rx="10" fill={isLit('right_pinky') ? '#C026D3' : '#FAE8FF'} stroke={isLit('right_pinky') ? '#701A75' : '#D946EF'} strokeWidth="1.6" />
            <text x="156" y="54" textAnchor="middle" fontSize="11" fontWeight="700" fill={isLit('right_pinky') ? '#FFFFFF' : '#A21CAF'}>;</text>
          </g>
          <text x="112" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">RIGHT HAND</text>
          <text x="112" y="129" textAnchor="middle" fontSize="9.5" fill="#64748B">Home: J · K · L · ;</text>
        </svg>
      </div>
    </div>
  );
};

export const InteractiveKeyboard: React.FC<InteractiveKeyboardProps> = ({
  targetChar,
  pressedChar,
  layout = 'qwerty_us',
  showFingerGuides = true,
  highlightShortcut = [],
  highlightKeys = [],
  showNumpadAndNav = true,
  onVirtualKeyClick,
}) => {
  const [showHandsOverlay, setShowHandsOverlay] = useState(true);

  const rows = getMainRows(layout);
  const allKeys = rows.flat();

  let activeKey: KeySpec | undefined;
  let needsShift: 'ShiftLeft' | 'ShiftRight' | null = null;

  if (targetChar) {
    activeKey = allKeys.find(
      (k) => k.char === targetChar || k.shiftChar === targetChar
    );
    if (activeKey && activeKey.shiftChar === targetChar && activeKey.char !== targetChar) {
      needsShift = activeKey.hand === 'left' ? 'ShiftRight' : 'ShiftLeft';
    }
  }

  const normalizedShortcut = highlightShortcut.map((s) => s.toLowerCase());
  const normalizedMulti = highlightKeys.map((s) => s.toLowerCase());

  const isKeyHighlighted = (key: KeySpec): boolean => {
    if (activeKey && activeKey.id === key.id) return true;
    if (needsShift && key.id === needsShift) return true;
    if (key.char && normalizedMulti.includes(key.char.toLowerCase())) return true;
    if (normalizedShortcut.length > 0) {
      if (normalizedShortcut.includes('control') && (key.id === 'ControlLeft' || key.id === 'ControlRight')) return true;
      if (normalizedShortcut.includes('alt') && (key.id === 'AltLeft' || key.id === 'AltRight')) return true;
      if (normalizedShortcut.includes('tab') && key.id === 'Tab') return true;
      if (key.char && normalizedShortcut.includes(key.char.toLowerCase())) return true;
    }
    return false;
  };

  const isKeyPressed = (key: KeySpec): boolean => {
    if (!pressedChar) return false;
    return (
      key.char === pressedChar ||
      key.shiftChar === pressedChar ||
      key.id.toLowerCase() === pressedChar.toLowerCase()
    );
  };

  const activeFinger: FingerId | null = activeKey ? activeKey.finger : null;
  const isHomeAnchor = (id: string) => id === 'f' || id === 'j';
  const isHomeRowKey = (id: string) => ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'].includes(id);

  return (
    <div className="w-full select-none rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/90 p-3 sm:p-4">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Interactive Windows Keyboard · Tactile bumps on F & J
        </span>
        {showFingerGuides && (
          <button
            type="button"
            onClick={() => setShowHandsOverlay((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
          >
            <Hand className="h-3.5 w-3.5 text-blue-600" />
            {showHandsOverlay ? 'Hide Hand Placement Guide' : 'Show Hand Placement Guide'}
          </button>
        )}
      </div>

      <div className="flex flex-col xl:flex-row gap-3 items-stretch justify-center">
        {/* Main Keyboard + Function Row */}
        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Function Keys Row */}
          <div className="hidden sm:grid grid-cols-13 gap-1 pb-1">
            {FUNCTION_ROW.map((fn) => (
              <div
                key={fn}
                className={`flex h-7 items-center justify-center rounded-md border text-[11px] font-medium font-mono-typing transition-colors ${
                  pressedChar === fn
                    ? 'bg-blue-600 text-white border-blue-700'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {fn}
              </div>
            ))}
          </div>

          {/* 5 Main Rows */}
          {rows.map((row, rowIdx) => (
            <div key={rowIdx} className="flex gap-1 w-full">
              {row.map((key) => {
                const highlighted = isKeyHighlighted(key);
                const pressed = isKeyPressed(key);
                const fingerInfo = FINGER_META[key.finger];
                const flexGrow = key.width || 1;
                const homeKey = isHomeRowKey(key.id);

                return (
                  <button
                    key={key.id}
                    type="button"
                    onClick={() => onVirtualKeyClick?.(key.char || key.id)}
                    style={{ flex: `${flexGrow} 1 0%` }}
                    aria-label={key.label}
                    className={`relative flex h-10 sm:h-11 flex-col items-center justify-center rounded-lg border text-xs sm:text-sm font-medium transition-all duration-100 ${
                      highlighted
                        ? 'bg-blue-600 text-white border-blue-700 ring-2 ring-blue-400/60 scale-[1.04] z-10 font-bold'
                        : pressed
                        ? 'bg-orange-500 text-white border-orange-600 scale-95'
                        : showFingerGuides
                        ? `${fingerInfo.colorBg} ${fingerInfo.colorRing} ${homeKey ? 'ring-1 ring-slate-400/50' : ''}`
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {key.shiftLabel && (
                      <span className="text-[9px] leading-none opacity-65 mb-0.5">
                        {key.shiftLabel}
                      </span>
                    )}
                    <span className="leading-none font-mono-typing">{key.label}</span>
                    {isHomeAnchor(key.id) && (
                      <span
                        className={`mt-1 h-0.5 w-3.5 rounded-full ${
                          highlighted ? 'bg-white' : 'bg-slate-600 dark:bg-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Navigation Cluster + Arrows & Numeric Keypad */}
        {showNumpadAndNav && (
          <div className="hidden lg:flex gap-3 shrink-0">
            <div className="flex flex-col justify-between w-28 space-y-1.5">
              <div className="grid grid-cols-3 gap-1 pb-1">
                {['PrtSc', 'ScrLk', 'Pause'].map((k) => (
                  <div
                    key={k}
                    className="flex h-7 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[9px] font-mono-typing text-slate-500 dark:text-slate-400"
                  >
                    {k}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {['Ins', 'Home', 'PgUp', 'Del', 'End', 'PgDn'].map((k) => (
                  <div
                    key={k}
                    className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-mono-typing text-slate-600 dark:text-slate-300"
                  >
                    {k}
                  </div>
                ))}
              </div>
              <div className="h-11" />
              <div className="grid grid-cols-3 gap-1">
                <div />
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">▲</div>
                <div />
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">◀</div>
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">▼</div>
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">▶</div>
              </div>
            </div>

            <div className="hidden xl:flex flex-col justify-end w-36 space-y-1.5">
              <div className="grid grid-cols-4 gap-1">
                {['Num', '/', '*', '-', '7', '8', '9', '+', '4', '5', '6', '', '1', '2', '3', 'Ent'].map((nk, idx) => {
                  if (nk === '') return <div key={`empty_${idx}`} />;
                  const isActive = targetChar && nk === targetChar;
                  return (
                    <div
                      key={`${nk}_${idx}`}
                      className={`flex h-11 items-center justify-center rounded-lg border text-xs font-mono-typing ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-700 font-bold'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {nk}
                    </div>
                  );
                })}
                <div className="col-span-2 flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-typing text-slate-700 dark:text-slate-200">0</div>
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-typing text-slate-700 dark:text-slate-200">.</div>
                <div />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Anatomical Dual-Hand Visual Placement Guide */}
      {showFingerGuides && showHandsOverlay && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <DualHandPlacementVisual
            activeFinger={activeFinger}
            needsShift={needsShift}
            targetChar={targetChar}
          />
        </div>
      )}
    </div>
  );
};
