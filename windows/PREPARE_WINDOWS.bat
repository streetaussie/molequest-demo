@echo off
cd /d "%~dp0"
if exist "runtime\python.exe" if exist "runtime\python312._pth" if exist "runtime\python312.zip" goto serial_setup
echo Downloading the portable Python runtime from python.org...
if not exist runtime mkdir runtime
curl.exe --fail --location --retry 2 --output ".python-runtime.zip" "https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-amd64.zip"
if errorlevel 1 goto failed
tar.exe -xf ".python-runtime.zip" -C runtime
if errorlevel 1 goto failed
del ".python-runtime.zip"
:serial_setup
findstr /l /x /c:"..\program" "runtime\python312._pth" >nul
if errorlevel 1 echo ..\program>>"runtime\python312._pth"
if exist "runtime\serial\__init__.py" exit /b 0
echo Downloading the Python serial package from PyPI...
"runtime\python.exe" setup_runtime.py
if errorlevel 1 goto failed
exit /b 0
:failed
echo Setup could not finish. Check your internet connection and run again.
exit /b 1
