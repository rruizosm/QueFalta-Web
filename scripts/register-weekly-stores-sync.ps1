# Register the weekly Monday store directory tasks for the chains that had none.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$template = Get-ScheduledTask -TaskName 'QueFalta - Sync Tiendas Sorli'
$chains = [ordered]@{
    aldi = @('Aldi', '08:30'); caprabo = @('Caprabo', '08:40'); condis = @('Condis', '08:50')
    hiperdino = @('HiperDino', '09:10'); eljamon = @('El Jamon', '09:20'); plusfresc = @('Plusfresc', '09:40')
}
foreach ($id in $chains.Keys) {
    $name, $time = $chains[$id]
    $taskName = "QueFalta - Sync Tiendas $name"
    if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) { Write-Output "Ya existe: $taskName"; continue }
    $runner = Join-Path $PSScriptRoot "run-$id-stores-sync.ps1"
    if (-not (Test-Path -LiteralPath $runner)) { throw "No existe $runner" }
    $action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $repo -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}"' -f $runner)
    $trigger = New-ScheduledTaskTrigger -Weekly -WeeksInterval 1 -DaysOfWeek Monday -At $time
    Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $template.Principal -Settings $template.Settings -Description "Directorio de tiendas $name. Lunes $time." | Out-Null
}
Get-ScheduledTask -TaskName 'QueFalta - Sync Tiendas*' | Where-Object { $_.TaskName -match 'Aldi|Caprabo|Condis|HiperDino|Jamon|Plusfresc' } | ForEach-Object {
    [pscustomobject]@{ TaskName = $_.TaskName; Next = (Get-ScheduledTaskInfo -TaskName $_.TaskName).NextRunTime }
} | Format-Table -AutoSize
