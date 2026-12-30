@echo off
title ShortcutVault by WeskerGTX - Compilando .exe
cd /d "%~dp0"

echo =========================================================
echo   ShortcutVault by WeskerGTX - Generador de instalador
echo =========================================================
echo.

if not exist "node_modules" (
  echo Instalando dependencias, puede tardar un rato...
  call npm install
  if errorlevel 1 (
    echo.
    echo Fallo la instalacion de dependencias. Revisa que tengas Node.js instalado ^(node -v^).
    pause
    exit /b 1
  )
  echo.
)

echo Compilando el instalador .exe con electron-builder...
echo ^(la primera vez descarga unos componentes extra, puede tardar varios minutos^)
echo.
call npm run dist

if errorlevel 1 (
  echo.
  echo Algo fallo al compilar. Revisa el mensaje de arriba.
  pause
  exit /b 1
)

echo.
echo =========================================================
echo   Listo! El instalador quedo en la carpeta "dist"
echo =========================================================
echo.

if exist "dist" (
  explorer "dist"
)

pause
