param(
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$runtimeDir = Join-Path $projectRoot '.runtime'
$clientDir = Join-Path $projectRoot 'client'
$serverExe = Join-Path $projectRoot 'target\debug\onlinerpg-server.exe'
$viteEntry = Join-Path $clientDir 'node_modules\vite\bin\vite.js'

New-Item -ItemType Directory -Force -Path $runtimeDir | Out-Null

function Test-LocalPort([int]$Port) {
    $socket = [System.Net.Sockets.TcpClient]::new()
    try {
        $pending = $socket.ConnectAsync('127.0.0.1', $Port)
        return $pending.Wait(300) -and $socket.Connected
    }
    catch {
        return $false
    }
    finally {
        $socket.Dispose()
    }
}

if ((Test-LocalPort 10004) -or (Test-LocalPort 10006) -or (Test-LocalPort 10007)) {
    throw 'A local game port is already in use. Run scripts\stop-local.ps1 or close the existing process.'
}

if (-not $SkipBuild) {
    $cargo = Join-Path $env:USERPROFILE '.cargo\bin\cargo.exe'
    if (-not (Test-Path $cargo)) {
        throw 'Cargo was not found. Complete the development environment setup first.'
    }
    $env:Path = "$(Split-Path -Parent $cargo);$env:Path"
    $vsDevCmd = 'C:\Program Files\Microsoft Visual Studio\2022\Community\Common7\Tools\VsDevCmd.bat'
    if (-not (Test-Path $vsDevCmd)) {
        throw 'Visual Studio C++ development tools were not found.'
    }

    & $env:ComSpec /d /s /c "`"$vsDevCmd`" -no_logo && `"$cargo`" build -p onlinerpg-server --locked"
    if ($LASTEXITCODE -ne 0) {
        throw 'Server build failed.'
    }

    Push-Location $clientDir
    try {
        & npm.cmd run build:wasm
        if ($LASTEXITCODE -ne 0) {
            throw 'WASM build failed.'
        }
    }
    finally {
        Pop-Location
    }
}

if (-not (Test-Path $serverExe)) {
    throw 'Server executable is missing. Run without -SkipBuild first.'
}
if (-not (Test-Path $viteEntry)) {
    throw 'Frontend dependencies are missing. Run npm ci in client first.'
}

$nodeExe = (Get-Command node.exe -ErrorAction Stop).Source
$env:VITE_LOCAL_PLAY = '1'
$serverOut = Join-Path $runtimeDir 'server.out.log'
$serverErr = Join-Path $runtimeDir 'server.err.log'
$clientOut = Join-Path $runtimeDir 'client.out.log'
$clientErr = Join-Path $runtimeDir 'client.err.log'

$server = Start-Process -FilePath $serverExe `
    -ArgumentList '--allow-local-auth' `
    -WorkingDirectory $projectRoot `
    -WindowStyle Hidden `
    -RedirectStandardOutput $serverOut `
    -RedirectStandardError $serverErr `
    -PassThru

$client = Start-Process -FilePath $nodeExe `
    -ArgumentList "`"$viteEntry`" --host 127.0.0.1 --port 10004" `
    -WorkingDirectory $clientDir `
    -WindowStyle Hidden `
    -RedirectStandardOutput $clientOut `
    -RedirectStandardError $clientErr `
    -PassThru

Set-Content -LiteralPath (Join-Path $runtimeDir 'server.pid') -Value $server.Id
Set-Content -LiteralPath (Join-Path $runtimeDir 'client.pid') -Value $client.Id

$deadline = [DateTime]::UtcNow.AddSeconds(20)
do {
    if ($server.HasExited) {
        throw "Server exited during startup. See $serverErr"
    }
    if ($client.HasExited) {
        throw "Client exited during startup. See $clientErr"
    }
    if ((Test-LocalPort 10004) -and (Test-LocalPort 10006) -and (Test-LocalPort 10007)) {
        Write-Host 'Small Adventure is ready: http://127.0.0.1:10004'
        Write-Host "Server PID $($server.Id), client PID $($client.Id)"
        exit 0
    }
    Start-Sleep -Milliseconds 250
} while ([DateTime]::UtcNow -lt $deadline)

throw "Startup timed out. See logs in $runtimeDir"
