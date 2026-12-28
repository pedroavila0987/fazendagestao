@echo off
chcp 65001 >nul
title Grupo Avila Rural
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Falta instalar o Node.js. Vou abrir a pagina de download.
  echo   Instale a versao LTS e abra este arquivo de novo.
  start https://nodejs.org/pt/download
  pause
  exit /b 1
)
if not exist .env copy .env.example .env >nul
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
node servidor\iniciar.mjs
pause
