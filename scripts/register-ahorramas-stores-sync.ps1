# Register a daily refresh of the official store directory and dated exceptions.
$ErrorActionPreference = 'Stop'
$taskName = 'QueFalta - Sync Tiendas Ahorramas'
$repo = Split-Path -Parent $PSScriptRoot
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
    throw 'La tarea ya existe; revisarla antes de sustituirla'
}
$template = Get-ScheduledTask -TaskName 'QueFalta - Sync Tiendas Sorli'
$runner = Join-Path $PSScriptRoot 'run-ahorramas-stores-sync.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $repo -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}"' -f $runner)
$trigger = New-ScheduledTaskTrigger -Daily -At '06:45'
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $template.Principal -Settings $template.Settings -Description 'Directorio Ahorramas: ubicaciones y horarios oficiales. Sin telefonos. Diario 06:45.' | Out-Null
$task = Get-ScheduledTask -TaskName $taskName
$info = Get-ScheduledTaskInfo -TaskName $taskName
[pscustomobject]@{ TaskName = $task.TaskName; DaysInterval = $task.Triggers.DaysInterval; NextRunTime = $info.NextRunTime } | Format-List
