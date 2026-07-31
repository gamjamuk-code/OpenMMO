$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$runtimeDir = Join-Path $projectRoot '.runtime'

$targets = @(
    @{ Name = 'server'; Expected = (Join-Path $projectRoot 'target\debug\onlinerpg-server.exe') },
    @{ Name = 'client'; Expected = 'node.exe' }
)

foreach ($target in $targets) {
    $pidFile = Join-Path $runtimeDir "$($target.Name).pid"
    if (-not (Test-Path $pidFile)) {
        continue
    }

    $processId = [int](Get-Content -LiteralPath $pidFile -Raw)
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if (-not $process) {
        Remove-Item -LiteralPath $pidFile
        continue
    }

    $expected = $target.Expected
    $pathMatches = if ($target.Name -eq 'client') {
        [System.IO.Path]::GetFileName($process.Path) -ieq $expected
    }
    else {
        $process.Path -ieq $expected
    }
    if (-not $pathMatches) {
        throw "PID $processId no longer belongs to the local $($target.Name) process."
    }

    Stop-Process -Id $processId
    Remove-Item -LiteralPath $pidFile
    Write-Host "Stopped $($target.Name) process $processId"
}
