@echo off
cd /d "%~dp0"
title MoleQuest
call PREPARE_WINDOWS.bat
if errorlevel 1 goto end
"runtime\python.exe" "program\game.py"
:end
echo.
echo Press any key to close this window.
pause >nul
