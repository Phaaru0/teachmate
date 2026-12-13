@echo off
setlocal
cd /d "%~dp0"
set PORT=8080
set URL=http://127.0.0.1:%PORT%/

echo Starting TeachMate on %URL%
echo Keep this window open while you use the app. Press Ctrl+C to stop.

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
