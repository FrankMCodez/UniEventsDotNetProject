# Run this before every push:   .\check.ps1
# It builds and tests the back end and the front end. Push only if it ends with "ALL CHECKS PASSED".
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

function Step($name, [scriptblock]$action) {
    Write-Host "`n=== $name ===" -ForegroundColor Cyan
    & $action
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAILED: $name" -ForegroundColor Red
        exit 1
    }
}

Set-Location $root
Step "Back end: build and test" { dotnet test UniEvents.slnx }

Set-Location (Join-Path $root "frontend")
if (-not (Test-Path "node_modules")) {
    Step "Front end: install packages" { npm ci }
}
Step "Front end: tests" { npm test }
Step "Front end: production build" { npm run build }

Set-Location $root
Write-Host "`nALL CHECKS PASSED - safe to commit and push." -ForegroundColor Green
