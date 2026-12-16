@echo off
setlocal
cd /d "%~dp0"
title "Studio2D (2D & 2.5D)"
if not exist ".env" (
  if exist ".env.example" copy /Y ".env.example" ".env" >nul
)
start "" /b cmd /c "timeout /t 4 /nobreak >nul && start http://127.0.0.1:3000"
call npm run dev
