<#
  F2/F3 (Uwera) - measures the main API requests, for the before/after table in docs/performance-results.md.

  1. Start the API in Visual Studio (https profile). Make sure there are some events in the database.
  2. In the VS Code terminal, from the UniEvents folder:
        .\tools\measure-performance.ps1 -Label before      (on a commit without the F3 changes)
        .\tools\measure-performance.ps1 -Label after       (with the F3 changes)
  3. Copy the two tables into docs/performance-results.md.

  For each request it shows: average total time seen by the client, the server's own time (Server-Timing "app"),
  the database time (Server-Timing "db"), and the response size with and without compression.
#>
param(
    [string]$BaseUrl = "https://localhost:7244",
    [int]$Runs = 10,
    [string]$Label = "after"
)

$endpoints = @(
    "/api/events?page=1&pageSize=12",
    "/api/events?page=1&pageSize=50",
    "/api/categories",
    "/openapi/v1.json"
)

function Measure-Once([string]$url) {
    # No --compressed: the curl.exe that ships with Windows rejects it, and the API does not compress yet.
    $curlArgs = @("-s", "-k", "-D", "-", "-o", "NUL", "-w", "TIMING %{time_total} %{size_download}")
    $output = & curl.exe @curlArgs $url
    $result = [ordered]@{ total = 0.0; bytes = 0; app = 0.0; db = 0.0 }
    foreach ($line in $output) {
        if ($line -match '^TIMING ([\d\.,]+) (\d+)') {
            $result.total = [double]($Matches[1] -replace ',', '.') * 1000
            $result.bytes = [int]$Matches[2]
        }
        elseif ($line -match '^Server-Timing:') {
            if ($line -match 'app;[^,]*dur=([\d\.]+)') { $result.app = [double]$Matches[1] }
            if ($line -match 'db;[^,]*dur=([\d\.]+)') { $result.db = [double]$Matches[1] }
        }
    }
    return [pscustomobject]$result   # Windows PowerShell 5.1: Measure-Object needs real properties, not a hashtable
}

$rows = @()
foreach ($endpoint in $endpoints) {
    $url = "$BaseUrl$endpoint"
    Measure-Once $url | Out-Null   # warm-up (first call compiles queries)
    $samples = 1..$Runs | ForEach-Object { Measure-Once $url }
    if (($samples | Measure-Object total -Maximum).Maximum -eq 0) {
        Write-Host "No answer from $url - is the API running on $BaseUrl ?" -ForegroundColor Red; exit 1
    }
    $rows += [pscustomobject]@{
        Request          = "GET $endpoint"
        "Total ms (avg)" = [math]::Round(($samples | Measure-Object total -Average).Average, 1)
        "Server ms"      = [math]::Round(($samples | Measure-Object app -Average).Average, 1)
        "Database ms"    = [math]::Round(($samples | Measure-Object db -Average).Average, 1)
        "Size KB"        = [math]::Round($samples[0].bytes / 1KB, 1)
    }
}

$rows | Format-Table -AutoSize

$file = Join-Path $PSScriptRoot "..\docs\performance-$Label.md"
$lines = @("# Measurements: $Label ($(Get-Date -Format 'yyyy-MM-dd HH:mm'), $Runs runs each)", "",
    "| Request | Total ms (avg) | Server ms | Database ms | Size KB |",
    "|---|---|---|---|---|")
foreach ($r in $rows) {
    $lines += "| $($r.Request) | $($r.'Total ms (avg)') | $($r.'Server ms') | $($r.'Database ms') | $($r.'Size KB') |"
}
$lines | Set-Content -Path $file -Encoding UTF8
Write-Host "Saved to $file" -ForegroundColor Green
