@echo off
setlocal
set "PYTHONDONTWRITEBYTECODE=1"
set "TWIN_RUNTIME=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if exist "%TWIN_RUNTIME%" goto bundled
where py.exe >nul 2>&1
if not errorlevel 1 goto launcher
python %*
exit /b %errorlevel%

:launcher
py -3 %*
exit /b %errorlevel%

:bundled
"%TWIN_RUNTIME%" %*
exit /b %errorlevel%
