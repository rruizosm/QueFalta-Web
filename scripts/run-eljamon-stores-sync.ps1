# Manual store directory sync. Credentials stay in the existing local env file.
param([switch]$DryRun)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$candidates = @((Join-Path $repo '.env.local'), (Join-Path (Split-Path -Parent $repo) 'MercaAppMobile/.env.local'))
$envFile = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $envFile) { throw 'No se encuentra .env.local para el sync de tiendas' }
$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$log = Join-Path $logDir ('eljamon-stores-{0}.log' -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
Push-Location $repo
$previousDryRun = $env:DRY_RUN
try {
    $env:DRY_RUN = if ($DryRun) { '1' } else { '0' }
    # Los avisos por stderr no deben cortar el sync en PowerShell 5.1.
    $ErrorActionPreference = 'Continue'
    & node "--env-file=$envFile" scripts/sync-eljamon-stores.mjs 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $log
    $code = $LASTEXITCODE
} finally {
    $env:DRY_RUN = $previousDryRun
    Pop-Location
}
exit $code
