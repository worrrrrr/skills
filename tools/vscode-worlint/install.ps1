$ErrorActionPreference = "Stop"
$extRoot = Join-Path $env:USERPROFILE ".vscode\extensions"
$target = Join-Path $extRoot "worrrrrr.wor-lint-1.0.0"
$source = Split-Path -Parent $MyInvocation.MyCommand.Path
New-Item -ItemType Directory -Force -Path $extRoot | Out-Null
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
New-Item -ItemType Directory -Force -Path $target | Out-Null
Copy-Item -Path (Join-Path $source "package.json") -Destination $target
Copy-Item -Path (Join-Path $source "extension.js") -Destination $target
Copy-Item -Path (Join-Path $source "README.md") -Destination $target -ErrorAction SilentlyContinue
Write-Output "Installed Wor Lint to $target"
Write-Output "Reload VS Code (Developer: Reload Window) to activate."
