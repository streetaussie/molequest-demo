@echo off
cd /d "%~dp0"
title MoleQuest card registration
call PREPARE_WINDOWS.bat
if errorlevel 1 goto end
"runtime\python.exe" "program\register_cards.py"
:end
echo.
echo Press any key to close this window.
pause >nul
