$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$desktop = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktop 'ShortcutVault.lnk'

$wshell = New-Object -ComObject WScript.Shell
$shortcut = $wshell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = Join-Path $scriptDir 'run.bat'
$shortcut.WorkingDirectory = $scriptDir
$shortcut.IconLocation = "$env:SystemRoot\System32\SHELL32.dll,165"
$shortcut.Description = 'Abrir ShortcutVault'
$shortcut.WindowStyle = 1
$shortcut.Save()

Write-Host ""
Write-Host "Listo. Se creo 'ShortcutVault' en el escritorio." -ForegroundColor Green
Write-Host ""
