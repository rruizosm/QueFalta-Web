# Daily update: the official BM calendar covers only the next seven days.
param([switch]$DryRun)
$ErrorActionPreference = 'Stop'
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = $OutputEncoding
$repo = Split-Path -Parent $PSScriptRoot
$candidates = @((Join-Path $repo '.env.local'), (Join-Path (Split-Path -Parent $repo) 'MercaAppMobile/.env.local'))
$envFile = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $envFile) { throw 'No se encuentra .env.local para el sync de tiendas' }
$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$log = Join-Path $logDir ('bm-stores-{0}.log' -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
Push-Location $repo
$previousDryRun = $env:DRY_RUN
try {
    if ($DryRun) { $env:DRY_RUN = '1' } else { $env:DRY_RUN = $null }
    & node "--env-file=$envFile" scripts/sync-bm-stores.mjs 2>&1 | Tee-Object -FilePath $log
    $code = $LASTEXITCODE
} finally {
    $env:DRY_RUN = $previousDryRun
    Pop-Location
}
exit $code
