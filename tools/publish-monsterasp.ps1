<#
  Frank (hosting) - publishes UniEvents to MonsterASP.NET with Web Deploy.

  First time:
    1. Install Web Deploy (Typical) from https://aka.ms/webdeploydownload
    2. Copy deploy\appsettings.Production.template.json to deploy\appsettings.Production.json
       and paste the database details from the MonsterASP Control Panel (this file is never committed).
  Every time (from the UniEvents folder, back end NOT running):
       .\tools\publish-monsterasp.ps1 -Site site12345
  It asks for the Web Deploy password (Control Panel > Websites > your site > Deploy > Visual Studio access).

  What it does: builds the React app, publishes the API (Release), puts the React app in wwwroot,
  adds appsettings.Production.json, and uploads only what changed. Uploaded posters (Uploads) and
  the key folder (App_Data) on the server are never deleted.
#>
param(
    [Parameter(Mandatory = $true)][string]$Site,   # e.g. site12345 (shown on the Deploy page)
    [string]$Password
)
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $root "publish\monsterasp"
$settings = Join-Path $root "deploy\appsettings.Production.json"
$msdeploy = "C:\Program Files (x86)\IIS\Microsoft Web Deploy V3\msdeploy.exe"
if (-not (Test-Path $msdeploy)) { $msdeploy = "C:\Program Files\IIS\Microsoft Web Deploy V3\msdeploy.exe" }

function Step($name) { Write-Host "`n=== $name ===" -ForegroundColor Cyan }
function Fail($text) { Write-Host $text -ForegroundColor Red; exit 1 }

if (-not (Test-Path $msdeploy)) { Fail "Web Deploy is not installed. Install it from https://aka.ms/webdeploydownload (Typical)." }
if (-not (Test-Path $settings)) {
    Fail "Missing deploy\appsettings.Production.json. Copy deploy\appsettings.Production.template.json to that name and fill in the database details."
}
$json = Get-Content $settings -Raw
if ($json -match "PASTE_") { Fail "deploy\appsettings.Production.json still has PASTE_... placeholders. Fill in the database details first." }

# A long random JWT key, made once and kept in the local settings file
if ($json -match "GENERATED_ON_FIRST_PUBLISH") {
    $bytes = New-Object byte[] 64
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $json = $json -replace "GENERATED_ON_FIRST_PUBLISH", [Convert]::ToBase64String($bytes)
    Set-Content -Path $settings -Value $json -Encoding UTF8
    Write-Host "Created a new Jwt:Key in deploy\appsettings.Production.json" -ForegroundColor Yellow
}

if (-not $Password) {
    $secure = Read-Host "Web Deploy password for $Site" -AsSecureString
    $Password = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}

Step "1/4 Build the React app"
Push-Location (Join-Path $root "frontend")
if (-not (Test-Path "node_modules")) { npm ci; if ($LASTEXITCODE) { Pop-Location; Fail "npm ci failed" } }
npm run build; if ($LASTEXITCODE) { Pop-Location; Fail "Front-end build failed" }
Pop-Location

Step "2/4 Publish the API (Release)"
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
dotnet publish (Join-Path $root "backend\UniEventsAPI\UniEventsAPI.csproj") --configuration Release --output $out
if ($LASTEXITCODE) { Fail "dotnet publish failed (is the API still running? stop it first)" }

Step "3/4 Add the React app and the production settings"
New-Item -ItemType Directory -Force (Join-Path $out "wwwroot") | Out-Null
Copy-Item (Join-Path $root "frontend\dist\*") (Join-Path $out "wwwroot") -Recurse -Force
Copy-Item $settings (Join-Path $out "appsettings.Production.json") -Force

Step "4/4 Upload to MonsterASP.NET (only changed files)"
$url = "https://$Site.siteasp.net:8172/msdeploy.axd?site=$Site"
$deployArgs = @(
    "-verb:sync",
    "-source:contentPath=$out",
    "-dest:contentPath=$Site,computerName=$url,userName=$Site,password=$Password,authtype=Basic,includeAcls=False",
    "-allowUntrusted",
    "-disableLink:AppPoolExtension", "-disableLink:ContentExtension", "-disableLink:CertificateExtension",
    "-enableRule:AppOffline",                                   # stops the site during the copy, so DLLs are not locked
    "-skip:objectName=dirPath,absolutePath=\\Uploads$",         # keep uploaded posters
    "-skip:objectName=dirPath,absolutePath=\\App_Data$",        # keep the data-protection keys (MFA)
    "-skip:objectName=dirPath,absolutePath=\\logs$"
)
& $msdeploy @deployArgs
if ($LASTEXITCODE) { Fail "Upload failed. Check the site ID and password, and that WebDeploy is Enabled on the Deploy page." }

Write-Host "`nPublished. Open your site address (Control Panel > Websites, e.g. https://unievents.runasp.net)." -ForegroundColor Green
