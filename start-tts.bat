@echo off
cd /d "%~dp0services\tts-vieneu"
set "VIENEU_PY=%~dp0services\tts-vieneu\.venv\Scripts\python.exe"
if not exist "%VIENEU_PY%" (
  echo [ERROR] Khong tim thay Python venv tai: %VIENEU_PY%
  pause
  exit /b 1
)
echo Dang khoi dong VieNeu-TTS Local tai http://127.0.0.1:8000 ...
"%VIENEU_PY%" -m uvicorn app:app --host 127.0.0.1 --port 8000
