# 创建桌面快捷方式（由 创建桌面快捷方式.bat 调用）
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root '启动游戏.bat'
$icon = Join-Path $root 'game.ico'
$desktop = [Environment]::GetFolderPath('Desktop')
$name = (Get-Item $root).Name
if ($name -match '^(.+?)-') { $name = $matches[1] }
$link = Join-Path $desktop ($name + '.lnk')

if (-not (Test-Path $target)) { throw "找不到启动器：$target" }
if (-not (Test-Path $icon)) { Write-Warning '未找到 game.ico，将使用默认图标。' }

$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($link)
$sc.TargetPath = $target
$sc.WorkingDirectory = $root
$sc.Description = '喜鹊谜案 · 七声秘密 —— 完全版'
if (Test-Path $icon) { $sc.IconLocation = $icon + ',0' }
$sc.WindowStyle = 1
$sc.Save()

Write-Host ''
Write-Host '  快捷方式已创建：' -NoNewline
Write-Host $link -ForegroundColor Green
Write-Host '  双击桌面上的快捷方式即可开始阅读。'
Write-Host ''
