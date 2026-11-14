$ErrorActionPreference = 'Stop'

$frontendPath = $PSScriptRoot
$backendCandidate = Join-Path $frontendPath '..\rental-vehicle-backend'
if (-not (Test-Path $backendCandidate)) {
  $backendCandidate = Join-Path $frontendPath '..\Backend'
}
$backendPath = (Resolve-Path $backendCandidate).Path
$composeFile = Join-Path $backendPath 'docker-compose.yml'

foreach ($requiredPath in @(
  (Join-Path $backendPath '.env'),
  (Join-Path $frontendPath 'Admin\node_modules'),
  (Join-Path $frontendPath 'User\node_modules'),
  (Join-Path $frontendPath 'Vendor\node_modules')
)) {
  if (-not (Test-Path $requiredPath)) {
    throw "Required setup is missing: $requiredPath. See README.md for setup instructions."
  }
}

docker info --format '{{.ServerVersion}}' *> $null
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Desktop is not running. Start Docker Desktop and run this script again.'
}

$originalDatabaseUrl = $env:DATABASE_URL
Push-Location $backendPath
try {
  $dockerDatabaseUrl = @'
require("dotenv").config();
const value = process.env.DATABASE_URL;
if (!value) process.exit(2);
const url = new URL(value);
if (["localhost", "127.0.0.1"].includes(url.hostname)) {
  url.hostname = "postgres";
  url.port = "5432";
}
process.stdout.write(url.toString());
'@ | node -
  if ($LASTEXITCODE -ne 0 -or -not $dockerDatabaseUrl) {
    throw 'DATABASE_URL is missing or invalid in Backend/.env.'
  }

  $env:DATABASE_URL = $dockerDatabaseUrl
  $composeArgs = @('compose', '--project-directory', $backendPath, '-f', $composeFile)

  Write-Host 'Starting PostgreSQL, Redis, MinIO, and Mailpit...' -ForegroundColor Cyan
  & docker @composeArgs up -d postgres redis minio mailpit
  if ($LASTEXITCODE -ne 0) {
    throw 'Failed to start backend Docker dependencies.'
  }

  Write-Host 'Enabling the PostGIS extension for the local database...' -ForegroundColor Cyan
  $databaseName = ([System.Uri]$dockerDatabaseUrl).AbsolutePath.Trim('/')
  & docker @composeArgs exec -T --user postgres postgres psql -U postgres -d $databaseName -v ON_ERROR_STOP=1 -c "CREATE EXTENSION IF NOT EXISTS postgis;"
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not enable PostGIS in the local database.'
  }

  Write-Host 'Building the API image and synchronizing the local Prisma schema...' -ForegroundColor Cyan
  & docker @composeArgs run --build --rm --no-deps api npx prisma db push
  if ($LASTEXITCODE -ne 0) {
    throw 'Database schema setup failed. Review Backend/.env and Docker logs.'
  }

  Write-Host 'Building and starting the backend API...' -ForegroundColor Cyan
  & docker @composeArgs up -d --build api
  if ($LASTEXITCODE -ne 0) {
    throw 'Failed to build or start the backend API.'
  }
}
finally {
  if ($null -eq $originalDatabaseUrl) {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
  } else {
    $env:DATABASE_URL = $originalDatabaseUrl
  }
  Pop-Location
}

Write-Host 'Waiting for the backend health check...' -ForegroundColor Cyan
$apiReady = $false
for ($attempt = 0; $attempt -lt 60; $attempt++) {
  try {
    $health = Invoke-RestMethod -Uri 'http://127.0.0.1:4000/api/v1/health' -TimeoutSec 3
    if ($health.success -and $health.data.database -eq 'connected') {
      $apiReady = $true
      break
    }
  } catch {
    Start-Sleep -Seconds 2
  }
}

if (-not $apiReady) {
  throw 'The API did not become healthy. Check it with: cd ..\Backend; npm run docker:logs'
}

$apps = @(
  @{ Name = 'User'; Directory = (Join-Path $frontendPath 'User'); Port = 5173; Command = 'npm run dev -- --host 0.0.0.0' },
  @{ Name = 'Admin'; Directory = (Join-Path $frontendPath 'Admin'); Port = 5174; Command = 'npm run dev -- --host 0.0.0.0' },
  @{ Name = 'Vendor'; Directory = (Join-Path $frontendPath 'Vendor'); Port = 5175; Command = 'npm run dev -- --host 0.0.0.0' }
)

foreach ($app in $apps) {
  $listener = Get-NetTCPConnection -LocalPort $app.Port -State Listen -ErrorAction SilentlyContinue |
    Select-Object -First 1
  if ($listener) {
    Write-Warning "$($app.Name) port $($app.Port) is already in use; leaving that process untouched."
    continue
  }

  $command = $app.Command
  Start-Process -FilePath 'powershell.exe' `
    -WorkingDirectory $app.Directory `
    -ArgumentList @('-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', $command)

  $ready = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if (Get-NetTCPConnection -LocalPort $app.Port -State Listen -ErrorAction SilentlyContinue) {
      $ready = $true
      break
    }
    Start-Sleep -Seconds 1
  }
  if (-not $ready) {
    Write-Warning "$($app.Name) did not open port $($app.Port) yet; check its terminal for startup errors."
  }
}

Write-Host ''
Write-Host 'CountryDrive development stack is ready:' -ForegroundColor Green
Write-Host '  User:    http://localhost:5173'
Write-Host '  Admin:   http://localhost:5174'
Write-Host '  Vendor:  http://localhost:5175'
Write-Host '  API:     http://localhost:4000/api/v1/health'
Write-Host '  MinIO:   http://localhost:9001'
Write-Host '  Mailpit: http://localhost:8025'
Write-Host 'Close each frontend terminal to stop its dev server; use stop-all.ps1 to stop Docker services.'
