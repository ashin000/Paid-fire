$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$version = '45.8.3'
$sha256 = 'ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600'
$archive = "electron-v${version}-win32-x64.zip"
$runtime = Join-Path $env:RUNNER_TEMP $archive
$game = Join-Path $env:RUNNER_TEMP 'LastShore'
$ProgressPreference = 'SilentlyContinue'
Invoke-WebRequest -Uri "https://github.com/electron/electron/releases/download/v$version/$archive" -OutFile $runtime -MaximumRetryCount 3
if ((Get-FileHash -Algorithm SHA256 $runtime).Hash -ne $sha256) { throw 'Unexpected Windows runtime digest' }
Expand-Archive -Path $runtime -DestinationPath $game
node desktop/pack.cjs $game
if ($LASTEXITCODE -ne 0) { throw 'Could not package game' }
$exe = Join-Path $game 'LastShore.exe'
$test = Start-Process -FilePath $exe -ArgumentList '--verify-game' -Wait -PassThru
if ($test.ExitCode -ne 0) { throw "Windows offline controls test failed with exit code $($test.ExitCode)" }
Write-Output 'Windows offline game, jump, scope, pause and renderer isolation passed'
$build = New-Item -Path build -ItemType Directory -Force
$zip = Join-Path $build.FullName 'LastShore-Windows-x64.zip'
Push-Location $env:RUNNER_TEMP
try {
    7z a -tzip -mx=5 -bso0 $zip LastShore
    if ($LASTEXITCODE -ne 0) { throw 'Archive failed' }
    7z t -bso0 $zip
    if ($LASTEXITCODE -ne 0) { throw 'Archive validation failed' }
} finally { Pop-Location }
$hash = (Get-FileHash -Algorithm SHA256 $zip).Hash.ToLowerInvariant()
Set-Content -Path "$zip.sha256" -Value "$hash  LastShore-Windows-x64.zip" -Encoding ascii -NoNewline
