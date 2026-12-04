@echo off
echo ============================================
echo   LLM Panel Builder - Setup
echo ============================================
echo.

REM --- Step 1: Ollama ---
echo [1/3] Configurando ambiente...
echo   ✅ API vLLM configurada no .env.example
echo   🔗 Endpoint: http://ia.phcnet.usp.br:8000/v1
echo   🤖 Modelo: nvidia/Qwen3.6-35B-A3B-NVFP4

REM Verificar se .env existe
if not exist "backend\.env" (
    echo   ⚠️  Criando .env a partir de .env.example...
    copy /Y "backend\.env.example" "backend\.env" >nul 2>&1
    echo   ✅ .env criado. Edite se necessario.
)

echo.
echo [2/3] Configurando Backend Python...

REM Verificar Python
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo   ❌ Python nao encontrado! Instale Python 3.10+.
    pause
    exit /b 1
)

REM Criar venv
if not exist "backend\venv" (
    echo   Criando ambiente virtual...
    python -m venv backend\venv
)

REM Ativar venv e instalar
call backend\venv\Scripts\activate
echo   Instalando dependencias...
pip install -r backend\requirements.txt --quiet

echo.
echo [3/3] Configurando Frontend...

REM Instalar Node dependencies
if not exist "frontend\node_modules" (
    echo   Instalando pacotes Node...
    cd frontend
    call npm install
    cd ..
)

echo.
echo ============================================
echo   ✅ Setup completo!
echo ============================================
echo.
echo Para iniciar:
echo.
echo   1. Verifique a conexao com a API vLLM:
echo      curl http://ia.phcnet.usp.br:8000/v1/models
echo.
echo   2. Inicie o Backend:
echo      start /b cmd /c "backend\venv\Scripts\activate ^& python main.py"
echo      (Ou abra outro terminal e rode: cd backend ^& python main.py)
echo.
echo   3. Inicie o Frontend:
echo      start /b cmd /c "cd frontend ^& npm start"
echo      (Ou abra outro terminal e rode: cd frontend ^& npm start)
echo.
echo   4. Acesse: http://localhost:3000
echo.
pause
