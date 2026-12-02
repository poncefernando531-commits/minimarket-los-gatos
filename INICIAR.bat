@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel% equ 0 (
  py -3 servidor.py
  goto fin
)
where python >nul 2>nul
if %errorlevel% equ 0 (
  python servidor.py
  goto fin
)
echo No se encontro Python. Abriendo index.html directamente.
start "" "%~dp0index.html"
:fin
pause
