/**
 * Documented MIXEL TYPING APP WPM & Accuracy Formulas
 *
 * Standard word unit = 5 characters (including spaces and punctuation).
 *
 * 1. Gross WPM = (Total Characters Typed / 5) / Elapsed Minutes
 * 2. Net WPM   = max(0, ((Total Characters Typed / 5) - Uncorrected Errors) / Elapsed Minutes)
 * 3. CPM       = Correct Characters Typed / Elapsed Minutes
 * 4. Accuracy  = (Correct Keystrokes / Total Keystrokes) * 100
 * 5. Error %   = 100 - Accuracy
 */

export interface TypingMetricsSnapshot {
  wpm: number;
  grossWpm: number;
  cpm: number;
  accuracy: number;
  errorRate: number;
  correctChars: number;
  incorrectChars: number;
  totalKeystrokes: number;
  totalWords: number;
  elapsedSeconds: number;
}

export function calculateTypingMetrics(params: {
  targetText: string;
  typedText: string;
  totalKeystrokes: number;
  correctKeystrokes: number;
  elapsedMs: number;
}): TypingMetricsSnapshot {
  const { targetText, typedText, totalKeystrokes, correctKeystrokes, elapsedMs } = params;

  const elapsedSeconds = Math.max(1, Math.round(elapsedMs / 1000));
  const elapsedMinutes = Math.max(elapsedMs / 60000, 1 / 60); // floor at 1 second for stability

  let matchedChars = 0;
  let uncorrectedErrors = 0;
  for (let i = 0; i < typedText.length; i++) {
    if (typedText[i] === targetText[i]) {
      matchedChars++;
    } else {
      uncorrectedErrors++;
    }
  }

  const grossWpm = Math.round((typedText.length / 5) / elapsedMinutes);
  const netWpm = Math.max(
    0,
    Math.round((typedText.length / 5 - uncorrectedErrors) / elapsedMinutes)
  );
  const cpm = Math.round(matchedChars / elapsedMinutes);

  const safeKeystrokes = Math.max(1, totalKeystrokes);
  const accuracy = totalKeystrokes === 0
    ? 100
    : Math.max(0, Math.min(100, Math.round((correctKeystrokes / safeKeystrokes) * 100)));
  const errorRate = 100 - accuracy;

  const trimmed = typedText.trim();
  const totalWords = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;

  return {
    wpm: netWpm,
    grossWpm,
    cpm,
    accuracy,
    errorRate,
    correctChars: matchedChars,
    incorrectChars: uncorrectedErrors,
    totalKeystrokes,
    totalWords,
    elapsedSeconds,
  };
}

export function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
}
