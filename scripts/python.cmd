@echo off
rem Runs the project scripts with Python 3.11 or newer on Windows.
rem Set PYTHON to the path of a specific interpreter to use it instead.
setlocal
set "PYTHONDONTWRITEBYTECODE=1"
if not defined PYTHONUTF8 set "PYTHONUTF8=1"
if defined PYTHON goto chosen
where py.exe >nul 2>&1
if not errorlevel 1 goto launcher
python %*
exit /b %errorlevel%

:chosen
"%PYTHON%" %*
exit /b %errorlevel%

:launcher
py -3 %*
exit /b %errorlevel%
