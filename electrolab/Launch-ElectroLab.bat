@echo off
REM ElectroLab - offline launcher for Windows.
REM 1) If Node.js is installed, serves the production build on http://localhost:4173 and opens the browser.
REM 2) Otherwise opens the self-contained single-file build directly (no server, no internet needed).
title ElectroLab - The Invisible Force
cd /d "%~dp0"

where node >nul 2>nul
if %ERRORLEVEL%==0 (
  if exist "dist\index.html" (
    echo Starting ElectroLab on http://localhost:4173 ...
    echo Keep this window open during the presentation. Close it to stop.
    node serve.mjs
    goto :eof
  )
)

if exist "dist-single\index.html" (
  echo Opening the single-file version of ElectroLab...
  start "" "dist-single\index.html"
  goto :eof
)

echo Could not find a build. Run "npm install" then "npm run build" first.
pause
