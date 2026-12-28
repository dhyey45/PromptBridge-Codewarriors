@echo off
cd /d "%~dp0"
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
echo.
echo OCR note: install Tesseract OCR for Windows and add its install folder to PATH.
echo Download: https://github.com/UB-Mannheim/tesseract/wiki
pause
