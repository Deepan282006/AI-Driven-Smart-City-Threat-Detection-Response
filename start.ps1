# start.ps1
# This script starts all 4 services in new windows and launches the browser

Write-Host "Starting Simulation Engine (Port 8000)..." -ForegroundColor Cyan
Start-Process -FilePath "python" -ArgumentList "-m uvicorn main:app --reload --port 8000" -WorkingDirectory ".\simulation-engine"

Write-Host "Starting Guardian Service (Port 8080)..." -ForegroundColor Cyan
Start-Process -FilePath "node" -ArgumentList "index.js" -WorkingDirectory ".\guardian-service"

# Give the simulation engine 2 seconds to start before anomaly detector connects
Start-Sleep -Seconds 2

Write-Host "Starting Anomaly Detector..." -ForegroundColor Cyan
Start-Process -FilePath "python" -ArgumentList "detector.py" -WorkingDirectory ".\anomaly-detector"

Write-Host "Starting Security Dashboard (Port 5174)..." -ForegroundColor Cyan
Start-Process -FilePath "node" -ArgumentList "./node_modules/vite/bin/vite.js", "--port", "5174" -WorkingDirectory ".\security-dashboard"

# Wait a moment for Vite to start
Start-Sleep -Seconds 3

Write-Host "Opening Dashboard in Browser..." -ForegroundColor Green
Start-Process "http://localhost:5174"
