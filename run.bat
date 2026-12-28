@echo off
cd /d "%~dp0"
set PROMPTBRIDGE_HOST=127.0.0.1
set PROMPTBRIDGE_PORT=8765
python main.py
pause
