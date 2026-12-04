@echo off
echo ============================================
echo   Iniciando LLM Panel Builder
echo ============================================
echo.
echo [1/3] Iniciando Backend (FastAPI)...
start "Backend" cmd /k "cd backend && call venv\Scripts\activate && python main.py"
timeout /t 3 /nobreak >nul

echo.
echo [2/3] Iniciando Frontend (React)...
start "Frontend" cmd /k "cd frontend && npm start"

echo.
echo ============================================
echo   ✅ Iniciado!
echo ============================================
echo.
echo   Backend:  http://localhost:8000
echo   API Docs: http://localhost:8000/docs
echo   Frontend: http://localhost:3000
echo   LLM:      Provedor configurado em backend\.env
echo   Status:   http://localhost:8000/health
echo.
echo   Pressione qualquer tecla para fechar este janela...
pause >nul
