# Directorio Eroski. Tarea semanal de Windows (lunes a las 07:40).
# Las credenciales se leen dentro de Node; no se imprimen ni pasan como argumentos.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path (Split-Path -Parent $repo) 'MercaAppMobile/.env.local'
if (-not (Test-Path -LiteralPath $envFile)) { throw "No existe $envFile" }
$logDir = Join-Path $repo 'outputs/eroski/logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir ("sync-{0}.log" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
$previousLocation = Get-Location
try {
  Set-Location -LiteralPath $repo
  & node "--env-file=$envFile" 'scripts/sync-eroski-stores.mjs' 2>&1 | Tee-Object -FilePath $log
  $result = $LASTEXITCODE
} finally {
  Set-Location -LiteralPath $previousLocation.Path
}
exit $result
