@echo off
rem Uruchamia wersje robocza (serwer Vite). Zamknij okno albo Ctrl+C, zeby zatrzymac.
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run dev
pause
