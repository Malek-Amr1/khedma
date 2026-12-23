@echo off
REM Double-click this file on Windows: installs the packages (first time) and starts Khedma.
cd /d "%~dp0"

REM Step 1: check that Node.js (which includes npm) is installed
where npm >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js was not found on this computer.
  echo   1. Download the LTS version from https://nodejs.org and install it.
  echo      Keep the default options, so that it is added to PATH.
  echo   2. Restart the computer, then double-click this file again.
  echo.
  pause
  exit /b 1
)

REM Step 2: install the packages if they are missing (checks for express itself)
if not exist node_modules\express\package.json (
  echo Installing packages, please wait...
  call npm install
  if not exist node_modules\express\package.json (
    echo.
    echo npm install failed. Read the red error lines above, check your internet connection, and try again.
    pause
    exit /b 1
  )
)

REM Step 3: start the server
echo.
echo Open http://localhost:3000 in your browser. Press Ctrl+C to stop.
call npm start
pause
