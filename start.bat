@echo off
title Food Investigation Bureau — Launcher
color 0A
cd /d "%~dp0"

echo.
echo ============================================================
echo   Food Investigation Bureau — Launcher
echo ============================================================
echo.

:: ── Clean up previous sessions (only OUR windows) ─────────────────────────────
echo [0/3] Cleaning up previous FIB sessions...
taskkill /FI "WINDOWTITLE eq Bridge Server*" /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Next.js Dev*"    /F >nul 2>nul
timeout /t 2 /nobreak >nul
echo [OK] Done.
echo.

:: ── Check Python ──────────────────────────────────────────────────────────────
echo [1/3] Checking Python...
python --version >nul 2>nul
if errorlevel 1 (
    color 0C
    echo [ERROR] Python not found! Please install Python 3.8+ and add it to PATH.
    echo         Download: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)
echo [OK] Python found.
echo.

:: ── Start Bridge Server ───────────────────────────────────────────────────────
set PROJ=%~dp0
echo [2/3] Starting Bridge Server (Selenium + ChatGPT)...
echo      This will:
echo        - Copy your Chrome cookies (ChatGPT Premium login)
echo        - Launch a minimized Chrome via Selenium
echo        - Start the Flask API on port 5888
echo.
start "Bridge Server" cmd /k "cd /d "%PROJ%" && python "%PROJ%bridge_server.py" || (echo. && echo [ERROR] Bridge server crashed! See error above. && pause)"

:: Wait for bridge server
echo      Waiting for Bridge Server to be ready...
set BS_COUNT=0
:WAIT_BRIDGE
timeout /t 2 /nobreak >nul
set /a BS_COUNT+=2
powershell -Command "try{$c=New-Object Net.Sockets.TcpClient;$c.Connect('127.0.0.1',5888);$c.Close();exit 0}catch{exit 1}" >nul 2>nul
if errorlevel 1 (
    if %BS_COUNT% GEQ 30 (
        color 0E
        echo [WARN] Bridge server not ready after 30s.
        echo        Check the "Bridge Server" window for errors.
        echo        Continuing with Next.js startup...
        goto :START_NEXT
    )
    echo      ...waiting (%BS_COUNT%s)
    goto WAIT_BRIDGE
)
echo [OK] Bridge Server ready on port 5888!
echo.

:: ── Start Next.js frontend ───────────────────────────────────────────────────
:START_NEXT
echo [3/3] Starting Next.js frontend...
start "Next.js Dev" cmd /k "cd /d "%PROJ%" && npm run dev || (echo. && echo [ERROR] Next.js crashed! See error above. && pause)"

:: Wait for Next.js
echo      Waiting for Next.js to be ready...
set NJ_COUNT=0
:WAIT_NEXT
timeout /t 2 /nobreak >nul
set /a NJ_COUNT+=2
powershell -Command "try{$c=New-Object Net.Sockets.TcpClient;$c.Connect('127.0.0.1',3000);$c.Close();exit 0}catch{exit 1}" >nul 2>nul
if errorlevel 1 (
    if %NJ_COUNT% GEQ 30 (
        color 0E
        echo [WARN] Next.js not ready after 30s.
        echo        Check the "Next.js Dev" window.
        goto :OPEN_APP
    )
    echo      ...waiting (%NJ_COUNT%s)
    goto WAIT_NEXT
)
echo [OK] Next.js ready on port 3000!
echo.

:: ── Open the app ──────────────────────────────────────────────────────────────
:OPEN_APP
start "" "http://localhost:3000"

color 0A
echo.
echo ============================================================
echo   ALL SERVICES RUNNING!
echo.
echo   Dashboard : http://localhost:3000
echo   Bridge    : http://localhost:5888/status
echo.
echo   HOW TO USE:
echo     1. Go to http://localhost:3000
echo     2. Upload a food image OR type a food name
echo     3. ChatGPT recognizes it automatically (minimized Chrome)
echo     4. The dashboard generates your investigative report
echo.
echo   NOTE: Keep the "Bridge Server" and "Next.js Dev" windows
echo         open. Closing them will stop the services.
echo ============================================================
echo.
echo Press any key to close this launcher (services keep running)...
pause >nul
