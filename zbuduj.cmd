@echo off
rem Buduje wersje do oddania: dist\kolonia.html i otwiera ja w przegladarce.
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run build
if exist dist\kolonia.html start "" "dist\kolonia.html"
pause
