$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot

try {
    Write-Host '=== 1/3 Backend pytest ===' -ForegroundColor Cyan
    $pythonExe = Join-Path $repoRoot 'backend\venv\Scripts\python.exe'
    if (-not (Test-Path $pythonExe)) {
        $pythonExe = 'python'
    }
    Push-Location (Join-Path $repoRoot 'backend')
    & $pythonExe -m pytest
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Pop-Location

    Write-Host '=== 2/3 Frontend vitest ===' -ForegroundColor Cyan
    Push-Location (Join-Path $repoRoot 'frontend')
    npx vitest run
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host '=== 3/3 Frontend next build ===' -ForegroundColor Cyan
    npm run build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Pop-Location

    Write-Host 'All verification checks passed.' -ForegroundColor Green
}
finally {
    Set-Location $repoRoot
}
