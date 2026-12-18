# Aviso diario a IndexNow (Bing y demás) de las URLs nuevas o cambiadas en los
# sitemaps publicados. Las noticias ya avisan solas al publicar (noticias:publicar).
param([switch]$DryRun)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$log = Join-Path $logDir ('indexnow-{0}.log' -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
$dry = if ($DryRun) { ' --dry' } else { '' }
Push-Location $repo
try {
    & cmd.exe /d /c "node scripts/indexnow.mjs$dry 2>&1" | Tee-Object -FilePath $log
    $code = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $code
