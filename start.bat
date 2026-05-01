@echo off
echo ========================================
echo   MoneyCore SaaS - Iniciar Aplicativo
echo ========================================
echo.

REM Check if .env.local exists
if not exist ".env.local" (
    echo [AVISO] Arquivo .env.local nao encontrado!
    echo Copiando .env.example para .env.local...
    copy /Y ".env.example" ".env.local"
    echo [AVISO] Por favor, configure as variaveis no arquivo .env.local
    echo.
    pause
    exit /b 1
)

echo VerificandoNode.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Node.js nao encontrado!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo Verificando npm...
npm --version >nul 2>&1
if errorlevel 1 (
    echo [ERRO] npm nao encontrado!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo.
echo Instalando dependencias...
npm install

echo.
echo Iniciando servidor de desenvolvimento...
echo	Acesse: http://localhost:3000
echo.
pause /unique
npm run dev
