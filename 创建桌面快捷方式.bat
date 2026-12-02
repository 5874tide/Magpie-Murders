@echo off
rem Create a desktop shortcut with the game.ico icon.
setlocal EnableExtensions
set "ROOT=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%tools\create-shortcut.ps1"
if errorlevel 1 (
  echo.
  echo  [ERROR] Could not create the shortcut. See the message above.
  echo.
)
pause
