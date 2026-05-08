@echo off
setlocal
echo ==========================================
echo    FSSAI Standalone RAG Bot Launcher
echo ==========================================

:: Change to the backend directory
cd /d "%~dp0backend"

echo [1/3] Checking dependencies...
:: Try to install requirements if they aren't there
pip install fastapi uvicorn openai sentence-transformers faiss-cpu numpy python-multipart

echo [2/3] Starting FastAPI Backend on port 8001...
:: Use 'start' to run the backend in a separate window so the user can see logs
start "FSSAI RAG Backend" cmd /k "python main.py"

echo [3/3] Launching Frontend UI...
timeout /t 5 /nobreak > nul
start "" ".. \frontend\index.html"

echo.
echo Setup Complete! 
echo If the browser didn't open, manually open: frontend/index.html
echo The backend is running in the other window.
echo ==========================================
pause
