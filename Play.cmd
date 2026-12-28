@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python Play.py
) else (
  py -3 Play.py
)
if errorlevel 1 (
  echo To play locally install Python 3, then run Play.cmd again.
  pause
)
