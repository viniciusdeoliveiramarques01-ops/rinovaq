
@echo off
cd /d "%~dp0"
title RINOVAQ

start "" /min cmd /c "cd /d ""%~dp0"" && node server.js"

timeout /t 3 /nobreak >nul

start "" "http://rinovaq.local"

exit