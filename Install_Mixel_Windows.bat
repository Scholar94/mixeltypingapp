@echo off
title MIXEL TYPING APP - Windows Installer
cd /d "%~dp0"
set "MIXEL_DIR=%~dp0"
echo ====================================================
echo   MIXEL TYPING APP - One-Click Windows Setup
echo ====================================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [Error] Node.js was not found. Please install Node.js LTS from https://nodejs.org and run this file again.
    pause
    exit /b 1
)

echo [1/3] Installing local app packages...
call npm install --legacy-peer-deps
if %errorlevel% neq 0 (
    echo [Error] npm install failed. Check your internet connection for this one-time setup step.
    pause
    exit /b 1
)

echo.
echo [2/3] Building offline MIXEL TYPING APP bundle...
call npm run build
if %errorlevel% neq 0 (
    echo [Error] Build failed.
    pause
    exit /b 1
)

echo.
echo [3/3] Creating Desktop and Start Menu shortcuts...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d = $env:MIXEL_DIR.TrimEnd('\'); $q = [char]34; $ws = New-Object -ComObject WScript.Shell; $args = $q + $d + '\Launch_Mixel_Desktop.vbs' + $q; $icon = $d + '\src-tauri\icons\icon.ico'; $s1 = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\MIXEL TYPING APP.lnk'); $s1.TargetPath = 'wscript.exe'; $s1.Arguments = $args; $s1.WorkingDirectory = $d; $s1.IconLocation = $icon; $s1.Save(); $s2 = $ws.CreateShortcut([Environment]::GetFolderPath('StartMenu') + '\Programs\MIXEL TYPING APP.lnk'); $s2.TargetPath = 'wscript.exe'; $s2.Arguments = $args; $s2.WorkingDirectory = $d; $s2.IconLocation = $icon; $s2.Save()"

echo.
echo Installation complete! Launching MIXEL TYPING APP...
start "" wscript.exe "%~dp0Launch_Mixel_Desktop.vbs"
echo You can now open MIXEL TYPING APP anytime from your Desktop or Start Menu (even with Wi-Fi turned off).
pause
