import React from 'react';
import { FingerId, KeyboardLayoutId } from '../types/mixel';

interface KeySpec {
  id: string;
  label: string;
  shiftLabel?: string;
  char?: string;
  shiftChar?: string;
  width?: number; // unit width, 1 = standard 1u key
  finger: FingerId;
  hand: 'left' | 'right';
}

interface InteractiveKeyboardProps {
  targetChar?: string;
  pressedChar?: string | null;
  layout?: KeyboardLayoutId;
  showFingerGuides?: boolean;
  highlightShortcut?: string[]; // e.g., ['Control', 'c']
  showNumpadAndNav?: boolean;
  onVirtualKeyClick?: (keyValue: string) => void;
}

const FINGER_META: Record<
  FingerId,
  { label: string; hand: 'Left' | 'Right'; colorBg: string; colorRing: string; dotColor: string }
> = {
  left_pinky: {
    label: 'Left Pinky',
    hand: 'Left',
    colorBg: 'bg-purple-100/80 dark:bg-purple-950/60 text-purple-900 dark:text-purple-100',
    colorRing: 'border-purple-300 dark:border-purple-700',
    dotColor: '#7C3AED',
  },
  left_ring: {
    label: 'Left Ring',
    hand: 'Left',
    colorBg: 'bg-blue-100/80 dark:bg-blue-950/60 text-blue-900 dark:text-blue-100',
    colorRing: 'border-blue-300 dark:border-blue-700',
    dotColor: '#2563EB',
  },
  left_middle: {
    label: 'Left Middle',
    hand: 'Left',
    colorBg: 'bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100',
    colorRing: 'border-emerald-300 dark:border-emerald-700',
    dotColor: '#059669',
  },
  left_index: {
    label: 'Left Index',
    hand: 'Left',
    colorBg: 'bg-orange-100/80 dark:bg-orange-950/60 text-orange-900 dark:text-orange-100',
    colorRing: 'border-orange-300 dark:border-orange-700',
    dotColor: '#EA580C',
  },
  left_thumb: {
    label: 'Left Thumb',
    hand: 'Left',
    colorBg: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100',
    colorRing: 'border-slate-300 dark:border-slate-600',
    dotColor: '#64748B',
  },
  right_thumb: {
    label: 'Right Thumb',
    hand: 'Right',
    colorBg: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100',
    colorRing: 'border-slate-300 dark:border-slate-600',
    dotColor: '#64748B',
  },
  right_index: {
    label: 'Right Index',
    hand: 'Right',
    colorBg: 'bg-amber-100/80 dark:bg-amber-950/60 text-amber-900 dark:text-amber-100',
    colorRing: 'border-amber-300 dark:border-amber-700',
    dotColor: '#D97706',
  },
  right_middle: {
    label: 'Right Middle',
    hand: 'Right',
    colorBg: 'bg-teal-100/80 dark:bg-teal-950/60 text-teal-900 dark:text-teal-100',
    colorRing: 'border-teal-300 dark:border-teal-700',
    dotColor: '#0D9488',
  },
  right_ring: {
    label: 'Right Ring',
    hand: 'Right',
    colorBg: 'bg-sky-100/80 dark:bg-sky-950/60 text-sky-900 dark:text-sky-100',
    colorRing: 'border-sky-300 dark:border-sky-700',
    dotColor: '#0284C7',
  },
  right_pinky: {
    label: 'Right Pinky',
    hand: 'Right',
    colorBg: 'bg-fuchsia-100/80 dark:bg-fuchsia-950/60 text-fuchsia-900 dark:text-fuchsia-100',
    colorRing: 'border-fuchsia-300 dark:border-fuchsia-700',
    dotColor: '#C026D3',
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

export const InteractiveKeyboard: React.FC<InteractiveKeyboardProps> = ({
  targetChar,
  pressedChar,
  layout = 'qwerty_us',
  showFingerGuides = true,
  highlightShortcut = [],
  showNumpadAndNav = true,
  onVirtualKeyClick,
}) => {
  const rows = getMainRows(layout);
  const allKeys = rows.flat();

  // Locate target key & shift necessity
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

  const isKeyHighlighted = (key: KeySpec): boolean => {
    if (activeKey && activeKey.id === key.id) return true;
    if (needsShift && key.id === needsShift) return true;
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
  const activeFingerMeta = activeFinger ? FINGER_META[activeFinger] : null;

  const isHomeAnchor = (id: string) => id === 'f' || id === 'j';

  return (
    <div className="w-full select-none rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/90 p-3 sm:p-4">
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

                return (
                  <button
                    key={key.id}
                    type="button"
                    onClick={() => onVirtualKeyClick?.(key.char || key.id)}
                    style={{ flex: `${flexGrow} 1 0%` }}
                    aria-label={key.label}
                    className={`relative flex h-10 sm:h-11 flex-col items-center justify-center rounded-lg border text-xs sm:text-sm font-medium transition-all duration-100 ${
                      highlighted
                        ? 'bg-blue-600 text-white border-blue-700 ring-2 ring-blue-400/60 scale-[1.03] z-10 font-bold'
                        : pressed
                        ? 'bg-orange-500 text-white border-orange-600 scale-95'
                        : showFingerGuides
                        ? `${fingerInfo.colorBg} ${fingerInfo.colorRing}`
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
                        className={`mt-1 h-0.5 w-3 rounded-full ${
                          highlighted ? 'bg-white' : 'bg-slate-500 dark:bg-slate-400'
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
            {/* Navigation & Arrow Cluster */}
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
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
                  ▲
                </div>
                <div />
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
                  ◀
                </div>
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
                  ▼
                </div>
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
                  ▶
                </div>
              </div>
            </div>

            {/* Numeric Keypad */}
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
                <div className="col-span-2 flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-typing text-slate-700 dark:text-slate-200">
                  0
                </div>
                <div className="flex h-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-typing text-slate-700 dark:text-slate-200">
                  .
                </div>
                <div />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Hand & Finger Placement Guide */}
      {showFingerGuides && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            {/* Left Hand Visual */}
            <div className="flex items-end gap-1.5" aria-label="Left hand finger guide">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
                Left Hand
              </span>
              {(
                [
                  { id: 'left_pinky', h: 'h-5', name: 'P' },
                  { id: 'left_ring', h: 'h-7', name: 'R' },
                  { id: 'left_middle', h: 'h-8', name: 'M' },
                  { id: 'left_index', h: 'h-7', name: 'I' },
                  { id: 'left_thumb', h: 'h-4', name: 'T' },
                ] as const
              ).map((f) => {
                const isTarget = activeFinger === f.id || (needsShift === 'ShiftLeft' && f.id === 'left_pinky');
                return (
                  <div
                    key={f.id}
                    title={FINGER_META[f.id].label}
                    className={`w-4 ${f.h} rounded-t-full border flex items-center justify-center text-[9px] font-bold transition-transform ${
                      isTarget
                        ? 'bg-blue-600 text-white border-blue-700 -translate-y-1 scale-110'
                        : `${FINGER_META[f.id].colorBg} ${FINGER_META[f.id].colorRing}`
                    }`}
                  >
                    {f.name}
                  </div>
                );
              })}
            </div>

            {/* Right Hand Visual */}
            <div className="flex items-end gap-1.5" aria-label="Right hand finger guide">
              {(
                [
                  { id: 'right_thumb', h: 'h-4', name: 'T' },
                  { id: 'right_index', h: 'h-7', name: 'I' },
                  { id: 'right_middle', h: 'h-8', name: 'M' },
                  { id: 'right_ring', h: 'h-7', name: 'R' },
                  { id: 'right_pinky', h: 'h-5', name: 'P' },
                ] as const
              ).map((f) => {
                const isTarget = activeFinger === f.id || (needsShift === 'ShiftRight' && f.id === 'right_pinky');
                return (
                  <div
                    key={f.id}
                    title={FINGER_META[f.id].label}
                    className={`w-4 ${f.h} rounded-t-full border flex items-center justify-center text-[9px] font-bold transition-transform ${
                      isTarget
                        ? 'bg-blue-600 text-white border-blue-700 -translate-y-1 scale-110'
                        : `${FINGER_META[f.id].colorBg} ${FINGER_META[f.id].colorRing}`
                    }`}
                  >
                    {f.name}
                  </div>
                );
              })}
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 ml-1">
                Right Hand
              </span>
            </div>
          </div>

          {/* Live Next-Key Finger Instruction */}
          <div className="text-slate-700 dark:text-slate-200 font-medium">
            {targetChar ? (
              <span>
                Next key:{' '}
                <strong className="font-mono-typing text-blue-600 dark:text-blue-400">
                  {targetChar === ' ' ? 'Spacebar' : targetChar}
                </strong>
                {activeFingerMeta && (
                  <>
                    {' '}· Use <strong className="text-slate-900 dark:text-white">{activeFingerMeta.label}</strong>
                  </>
                )}
                {needsShift && (
                  <span className="text-orange-600 dark:text-orange-400 font-semibold">
                    {' '}· Hold {needsShift === 'ShiftLeft' ? 'Left Shift' : 'Right Shift'}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                Rest fingers gently on A S D F and J K L ;
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
