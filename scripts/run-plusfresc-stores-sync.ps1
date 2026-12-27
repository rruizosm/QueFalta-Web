# Weekly store directory sync. Credentials stay in the existing local env file.
param([switch]$DryRun)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$candidates = @((Join-Path $repo '.env.local'), (Join-Path (Split-Path -Parent $repo) 'MercaAppMobile/.env.local'))
$envFile = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $envFile) { throw 'No se encuentra .env.local para el sync de tiendas' }
$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$log = Join-Path $logDir ('plusfresc-stores-{0}.log' -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
Push-Location $repo
$previousDryRun = $env:DRY_RUN
try {
    if ($DryRun) { $env:DRY_RUN = '1' }
    # Los avisos por stderr no deben cortar el sync en PowerShell 5.1.
    $ErrorActionPreference = 'Continue'
    & node "--env-file=$envFile" scripts/sync-plusfresc-stores.mjs 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $log
    $code = $LASTEXITCODE
} finally {
    $env:DRY_RUN = $previousDryRun
    Pop-Location
}
exit $code
