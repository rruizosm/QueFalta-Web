$ErrorActionPreference = 'Stop'
$taskName = 'QueFalta - Sync Tiendas BM'
$repo = Split-Path -Parent $PSScriptRoot
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
    throw 'La tarea ya existe; revisarla antes de sustituirla'
}
$template = Get-ScheduledTask -TaskName 'QueFalta - Sync Tiendas Mercadona'
$runner = Join-Path $PSScriptRoot 'run-bm-stores-sync.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $repo -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}"' -f $runner)
$trigger = New-ScheduledTaskTrigger -Daily -At '07:50'
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $template.Principal -Settings $template.Settings -Description 'BM: ubicaciones, calendario oficial de siete dias y servicios. Sin telefonos. Diario 07:50 (hora local de Madrid). No despliega la web.' | Out-Null
$task = Get-ScheduledTask -TaskName $taskName
$info = Get-ScheduledTaskInfo -TaskName $taskName
[pscustomobject]@{ TaskName = $task.TaskName; DaysInterval = $task.Triggers.DaysInterval; NextRunTime = $info.NextRunTime } | Format-List
