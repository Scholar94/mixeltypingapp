#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use rusqlite::{Connection, Result};
use std::fs;
use std::path::PathBuf;
use tauri::Manager;

fn init_local_sqlite(app_data_dir: PathBuf) -> Result<()> {
    fs::create_dir_all(&app_data_dir).ok();
    let db_path = app_data_dir.join("mixel_typing.db");
    let conn = Connection::open(db_path)?;

    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS profiles (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            age INTEGER NOT NULL,
            learning_level TEXT NOT NULL,
            avatar_id TEXT NOT NULL,
            stars INTEGER DEFAULT 0,
            streak_days INTEGER DEFAULT 1,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            profile_id TEXT NOT NULL,
            mode TEXT NOT NULL,
            lesson_id TEXT,
            title TEXT NOT NULL,
            wpm INTEGER NOT NULL,
            accuracy INTEGER NOT NULL,
            duration_sec INTEGER NOT NULL,
            passed INTEGER NOT NULL,
            timestamp TEXT NOT NULL,
            FOREIGN KEY(profile_id) REFERENCES profiles(id)
        );
        CREATE TABLE IF NOT EXISTS certificates (
            id TEXT PRIMARY KEY,
            certificate_number TEXT UNIQUE NOT NULL,
            profile_id TEXT NOT NULL,
            level_title TEXT NOT NULL,
            wpm INTEGER NOT NULL,
            accuracy INTEGER NOT NULL,
            achieved_at TEXT NOT NULL,
            FOREIGN KEY(profile_id) REFERENCES profiles(id)
        );
        ",
    )?;
    Ok(())
}

#[tauri::command]
fn get_app_version() -> &'static str {
    "1.0.0"
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            if let Ok(app_dir) = app.path().app_local_data_dir() {
                if let Err(err) = init_local_sqlite(app_dir) {
                    eprintln!("SQLite initialization warning: {}", err);
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_app_version])
        .run(tauri::generate_context!())
        .expect("error while running MIXEL TYPING APP");
}
