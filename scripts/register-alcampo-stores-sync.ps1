# Register the same weekly Monday cadence as the other store directory tasks.
$ErrorActionPreference = 'Stop'
$taskName = 'QueFalta - Sync Tiendas Alcampo'
$repo = Split-Path -Parent $PSScriptRoot
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
    throw 'La tarea ya existe; revisarla antes de sustituirla'
}
$template = Get-ScheduledTask -TaskName 'QueFalta - Sync Tiendas Sorli'
$runner = Join-Path $PSScriptRoot 'run-alcampo-stores-sync.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $repo -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}"' -f $runner)
$trigger = New-ScheduledTaskTrigger -Weekly -WeeksInterval 1 -DaysOfWeek Monday -At '08:00'
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $template.Principal -Settings $template.Settings -Description 'Directorio Alcampo: ubicaciones y horarios oficiales. Sin telefonos. Lunes 08:00.' | Out-Null
$task = Get-ScheduledTask -TaskName $taskName
$info = Get-ScheduledTaskInfo -TaskName $taskName
[pscustomobject]@{ TaskName = $task.TaskName; DaysOfWeek = $task.Triggers.DaysOfWeek; WeeksInterval = $task.Triggers.WeeksInterval; NextRunTime = $info.NextRunTime } | Format-List
