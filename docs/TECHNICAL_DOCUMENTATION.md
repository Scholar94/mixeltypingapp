# MIXEL TYPING APP — Technical Documentation

## Architecture Overview
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite 8.
- **Audio Engine**: 100% offline Web Audio API oscillator synthesizer (`src/utils/soundEngine.ts`) requiring zero external audio downloads.
- **Local Persistence**: `localStorage` + `IndexedDB` mirror (`MixelTypingLocalDB`) for browser/webview execution (`src/utils/storage.ts`), paired with `rusqlite` SQLite WAL initialization in `src-tauri/src/main.rs` for desktop builds.
- **Adaptive Intelligence Engine**: Deterministic offline analytics (`src/utils/adaptiveEngine.ts`) computing per-key error rate, key latency (ms), per-row accuracy (`number`, `top`, `home`, `bottom`), mistyped word counts, accuracy-first prioritization, and dynamic drill generation.
- **Encryption**: Web Crypto API PBKDF2 (60,000 SHA-256 iterations) + AES-256-GCM encrypted offline backup export/import.

## WPM, CPM & Accuracy Formulas (`src/utils/typingMetrics.ts`)
- **Word Unit**: 5 characters (including spaces and punctuation)
- **Gross WPM**: `(Total Characters Typed / 5) / Elapsed Minutes`
- **Net WPM**: `max(0, ((Total Characters Typed / 5) - Uncorrected Errors) / Elapsed Minutes)`
- **CPM**: `Correct Characters / Elapsed Minutes`
- **Accuracy %**: `(Correct Keystrokes / Total Keystrokes) * 100`
- **Error %**: `100 - Accuracy %`
