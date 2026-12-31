@echo off
setlocal
cd /d "%~dp0"
set PORT=8080
set URL=http://127.0.0.1:%PORT%/

echo Starting TeachMate on %URL%
echo Keep this window open while you use the app. Press Ctrl+C to stop.

rem --- Make sure Ollama (offline AI) is running when it is installed ---
where ollama >nul 2>nul
if not %errorlevel%==0 goto :skipollama
curl -s -m 2 http://127.0.0.1:11434/api/tags >nul 2>nul
if %errorlevel%==0 goto :skipollama
echo Starting Ollama in a separate window (leave it minimised)...
start "Ollama" /min ollama serve
:skipollama

where py >nul 2>nul
if %errorlevel%==0 goto usepy

where python >nul 2>nul
if %errorlevel%==0 goto usepython

where node >nul 2>nul
if %errorlevel%==0 goto usenode

echo.
echo No Python or Node.js found.
echo Install Python from https://python.org (tick "Add to PATH") and run this file again.
echo.
pause
exit /b 1

:usepy
start "" "%URL%"
py -m http.server %PORT%
goto :eof

:usepython
start "" "%URL%"
python -m http.server %PORT%
goto :eof

:usenode
start "" "%URL%"
npx --yes serve -l %PORT% .
goto :eof
