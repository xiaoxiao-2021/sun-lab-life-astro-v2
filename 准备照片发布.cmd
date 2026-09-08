@echo off
cd /d "%~dp0"
set ASTRO_TELEMETRY_DISABLED=1
call npm run build
if errorlevel 1 (
  echo Build failed. Photos have not been published.
  pause
  exit /b 1
)
echo Ready. Commit generated album data and web images, then push to GitHub to publish.
pause
