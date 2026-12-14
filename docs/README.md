# MIXEL TYPING APP — Documentation & Windows Build Guide

## 1. Windows 10 / 11 Desktop Packaging (Tauri + SQLite)
Because this workspace executes in a Linux browser sandbox, building the native Windows binaries (`MixelTypingSetup.exe` and `.msi`) must be run on a Windows 10 or Windows 11 machine (or Windows GitHub Actions runner) with Node.js 20+ and Rust installed:

1. Install Rust via `winget install Rustlang.Rustup`
2. Install Visual Studio C++ Build Tools (Desktop development with C++)
3. From the project root:
   ```powershell
   npm install
   npm run build
   npx @tauri-apps/cli@2 build --target x86_64-pc-windows-msvc
   ```
4. Output installers are generated in:
   - `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/MIXEL TYPING APP_1.0.0_x64-setup.exe` (rename/distribute as `MixelTypingSetup.exe`)
   - `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/msi/MIXEL TYPING APP_1.0.0_x64_en-US.msi`
5. `installMode` is configured to `"currentUser"` so families and schools do not require Administrator privileges.

## 2. Documented WPM, CPM & Accuracy Formulas
- **Standard Word Unit**: `5 characters` (including spaces and punctuation)
- **Gross WPM**: `(Total Characters Typed / 5) / Elapsed Minutes`
- **Net WPM**: `max(0, ((Total Characters Typed / 5) - Uncorrected Errors) / Elapsed Minutes)`
- **CPM**: `Correct Characters / Elapsed Minutes`
- **Accuracy %**: `(Correct Keystrokes / Total Keystrokes) * 100`
- **Error %**: `100 - Accuracy %`

## 3. Local Persistence & Backup / Recovery
- Web & Tauri UI stores profiles, sessions, keystroke diagnostics, stories, and certificates locally in `localStorage` + `IndexedDB` mirror (`MixelTypingLocalDB`).
- Native Tauri entrypoint (`src-tauri/src/main.rs`) initializes `mixel_typing.db` (SQLite WAL mode) inside the user's local AppData folder.
- **Encrypted Backups**: Under **Settings → Encrypted Local Backup & Data Recovery**, users can export an AES-256-GCM PBKDF2-protected `.mixelbak.json` file and restore it onto another Windows laptop offline.
- **Reports**: Under **Parent Dashboard** (default local PIN `1234`), parents can export CSV spreadsheets and print/save PDF progress reports.
