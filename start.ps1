# Urban Sound Classification - Startup Script
# This script starts both backend and frontend servers

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Urban Sound Classification Dashboard" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Check if Python is installed
Write-Host "Checking Python..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "✓ $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Python not found. Please install Python 3.9+" -ForegroundColor Red
    exit 1
}

# Check if Node.js is installed
Write-Host "Checking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    Write-Host "✓ Node.js $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Please install Node.js LTS" -ForegroundColor Red
    exit 1
}

Write-Host "`nStarting Backend Server..." -ForegroundColor Yellow
Write-Host "⚠ The backend will process 8732+ audio files on first startup." -ForegroundColor Yellow
Write-Host "  This may take 2-5 minutes. Please wait for 'Application startup complete'`n" -ForegroundColor Yellow

# Start backend in a new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'H:\app\Major project Sem6\Urban_Sound_Classification\backend'; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

Write-Host "Waiting 10 seconds for backend to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host "`nStarting Frontend Server..." -ForegroundColor Yellow
# Start frontend in a new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'H:\app\Major project Sem6\Urban_Sound_Classification'; npm run dev"

Start-Sleep -Seconds 3

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Servers Starting!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Backend:  http://127.0.0.1:8000" -ForegroundColor White
Write-Host "Frontend: http://localhost:5173 (or another port)" -ForegroundColor White
Write-Host "`nNote: Wait for backend to finish loading before using the app." -ForegroundColor Yellow
Write-Host "Check the backend window for 'Application startup complete'`n" -ForegroundColor Yellow
