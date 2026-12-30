@echo off
title ShortcutVault
cd /d "%~dp0"

if not exist "node_modules" (
  echo Primera vez que la corres: instalando dependencias, puede tardar un rato...
  call npm install
  if errorlevel 1 (
    echo.
    echo Fallo la instalacion. Revisa que tengas Node.js instalado ^(node -v^).
    pause
    exit /b 1
  )
)

call npm start

if errorlevel 1 (
  echo.
  echo La app se cerro con un error. Revisa el mensaje de arriba.
  pause
)
