$ErrorActionPreference = 'Stop'

$backendPath = (Resolve-Path (Join-Path $PSScriptRoot '..\Backend')).Path
$composeFile = Join-Path $backendPath 'docker-compose.yml'

docker compose --project-directory $backendPath -f $composeFile stop api postgres redis minio mailpit
if ($LASTEXITCODE -ne 0) {
  throw 'Failed to stop the CountryDrive Docker services.'
}

Write-Host 'CountryDrive Docker services stopped. Frontend dev servers run in separate terminals; close those terminals to stop them.'
