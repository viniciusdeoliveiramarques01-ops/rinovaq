@echo off
title RINOVAQ - Servidor
cd /d "%~dp0"

echo Iniciando o RINOVAQ...
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"

node server.js

echo.
echo O servidor foi encerrado. Pressione qualquer tecla para fechar.
pause >nul