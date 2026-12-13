$ErrorActionPreference = "Stop"
Set-Location "E:\InsureCore\backend"

Write-Host "`n========== BATCH 04 DIAGNOSTIC ==========" -ForegroundColor Cyan

$files = @(
    "tests\api.test.js",
    "tests\auth.test.js",
    "src\data\demo-data.js",
    "src\routes\policy.routes.js",
    "src\routes\claim.routes.js",
    "src\middleware\authenticate.js",
    "src\db\migrate.js"
)

foreach ($file in $files) {
    Write-Host "`n========== FILE: $file ==========" -ForegroundColor Yellow

    if (Test-Path $file) {
        $content = Get-Content $file -Raw
        Write-Host $content
    }
    else {
        Write-Host "FILE NOT FOUND" -ForegroundColor Red
    }
}

Write-Host "`n========== API TEST IMPORTS ==========" -ForegroundColor Cyan

if (Test-Path "tests\api.test.js") {
    Select-String -Path "tests\api.test.js" -Pattern "^\s*import|from\s+['""]"
}

Write-Host "`n========== ALL DEMO DATA FILES ==========" -ForegroundColor Cyan

Get-ChildItem "src" -Recurse -File |
    Where-Object { $_.Name -match "demo-data|policy|claim" } |
    Select-Object FullName, Length

Write-Host "`n========== GIT ROOT ==========" -ForegroundColor Cyan

git -C "E:\InsureCore" rev-parse --show-toplevel 2>&1

Write-Host "`n========== DIAGNOSTIC COMPLETE — NO FILES MODIFIED ==========" -ForegroundColor Green