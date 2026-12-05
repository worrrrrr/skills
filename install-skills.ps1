param(
  [string]$Dest = (Join-Path $env:USERPROFILE ".config\opencode\skills")
)

$ErrorActionPreference = "Stop"
$skills = @(
  "atomic-plan",
  "anti-slop-ui",
  "real-wiring-tdd",
  "browser-dom-qa",
  "show-me-your-work",
  "sharpen-and-spec",
  "wstack-conductor"
)

New-Item -ItemType Directory -Force -Path $Dest | Out-Null

foreach ($skill in $skills) {
  $src = Join-Path $PSScriptRoot $skill
  if (-not (Test-Path (Join-Path $src "SKILL.md"))) {
    throw "Missing skill folder or SKILL.md: $src"
  }
  $target = Join-Path $Dest $skill
  if (Test-Path $target) {
    Remove-Item -Recurse -Force $target
  }
  Copy-Item -Recurse -Force $src $target
  Write-Host "Installed $skill -> $target"
}

Write-Host ""
Write-Host "Done. Restart or reload OpenCode if the new skills are not listed yet."
