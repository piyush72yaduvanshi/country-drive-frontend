# Country Drive - Start All Applications
# PowerShell script to start all frontend and backend services

Write-Host "🚀 Country Drive - Starting All Services" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Check if backend directory exists
$backendPath = "..\rental-vehicle-backend"
if (-not (Test-Path $backendPath)) {
    Write-Host "❌ Backend directory not found at: $backendPath" -ForegroundColor Red
    Write-Host "Please ensure the rental-vehicle-backend folder is in the parent directory" -ForegroundColor Yellow
    exit 1
}

Write-Host "📦 Starting Backend Server (Port 4000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendPath'; Write-Host '🔧 Backend Server' -ForegroundColor Cyan; npm run dev"

Start-Sleep -Seconds 2

Write-Host "👥 Starting User Frontend (Port 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '.\User'; Write-Host '👤 User Frontend' -ForegroundColor Blue; npm run dev"

Start-Sleep -Seconds 1

Write-Host "🔧 Starting Admin Frontend (Port 5174)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '.\Admin'; Write-Host '⚙️  Admin Frontend' -ForegroundColor Magenta; npm run dev"

Start-Sleep -Seconds 1

Write-Host "🚗 Starting Vendor Frontend (Port 3000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '.\Vendor'; Write-Host '🏪 Vendor Frontend' -ForegroundColor Yellow; npm run dev"

Write-Host "`n✅ All services are starting!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "🌐 Access URLs:" -ForegroundColor Cyan
Write-Host "   Backend:  http://localhost:4000" -ForegroundColor White
Write-Host "   User:     http://localhost:5173" -ForegroundColor White
Write-Host "   Admin:    http://localhost:5174" -ForegroundColor White
Write-Host "   Vendor:   http://localhost:3000" -ForegroundColor White
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "💡 Tip: Close all terminal windows to stop all services" -ForegroundColor Yellow
Write-Host "Press any key to exit this launcher..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
