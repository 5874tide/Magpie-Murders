@echo off
rem ============================================================
rem  Magpie Mystery - Complete Edition  /  launcher
rem  Opens index.html in an Edge/Chrome app window (no browser UI).
rem  Pure ASCII: safe under any Windows code page.
rem ============================================================
setlocal EnableExtensions
set "ROOT=%~dp0"
set "GAME=%ROOT%index.html"
title Magpie Mystery

if not exist "%GAME%" (
  echo.
  echo  [ERROR] index.html was not found next to this launcher.
  echo  Please keep the whole game folder together and try again.
  echo.
  pause
  exit /b 1
)

rem Convert the local path to a percent-encoded file:/// URL.
rem This fixes launch failures caused by non-ASCII characters in the path.
set "URL="
for /f "usebackq delims=" %%I in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "[uri]::new($env:GAME).AbsoluteUri" 2^>nul`) do set "URL=%%I"
if not defined URL set "URL=%GAME%"

set "EDGE_A=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "EDGE_B=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
set "CHROME_A=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "CHROME_B=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
set "CHROME_C=%LocalAppData%\Google\Chrome\Application\chrome.exe"

set "BROWSER="
if exist "%EDGE_A%" set "BROWSER=%EDGE_A%"
if not defined BROWSER if exist "%EDGE_B%" set "BROWSER=%EDGE_B%"
if not defined BROWSER if exist "%CHROME_A%" set "BROWSER=%CHROME_A%"
if not defined BROWSER if exist "%CHROME_B%" set "BROWSER=%CHROME_B%"
if not defined BROWSER if exist "%CHROME_C%" set "BROWSER=%CHROME_C%"

if defined BROWSER (
  start "" "%BROWSER%" --app="%URL%" --window-size=1180,900 --no-first-run --no-default-browser-check
  exit /b 0
)

echo.
echo  Edge / Chrome was not found. Opening with the default browser...
echo  For the intended full-window experience, install Microsoft Edge.
start "" "%GAME%"
exit /b 0
