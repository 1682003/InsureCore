$ErrorActionPreference = "Continue"
Set-Location "E:\InsureCore\backend"

Write-Host "`n========== 1. SEARCH ORIGINAL API TEST NAMES ==========" -ForegroundColor Cyan

$searchTerms = @(
    "GET / returns backend service information",
    "GET /api/v1/policies returns paginated policies",
    "GET policy by policy number returns policy",
    "Invalid pagination limit is rejected",
    "Policy not found returns 404",
    "createQuoteRequest"
)

foreach ($term in $searchTerms) {
    Write-Host "`nSEARCH: $term" -ForegroundColor Yellow

    Get-ChildItem "E:\InsureCore" -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object {
            $_.FullName -notmatch '\\node_modules\\|\\.next\\|\\\.git\\'
        } |
        Select-String -SimpleMatch -Pattern $term -ErrorAction SilentlyContinue |
        Select-Object -First 15 Path, LineNumber, Line
}

Write-Host "`n========== 2. TEST AND BACKUP FILE INVENTORY ==========" -ForegroundColor Cyan

Get-ChildItem "E:\InsureCore" -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
        $_.FullName -notmatch '\\node_modules\\|\\.next\\' -and
        (
            $_.Name -match 'api|test|backup|bak|old|original|temp' -or
            $_.Extension -match '\.bak|\.old|\.tmp'
        )
    } |
    Select-Object FullName, Length, LastWriteTime |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 100

Write-Host "`n========== 3. TEST DIRECTORY CONTENTS ==========" -ForegroundColor Cyan

Get-ChildItem "tests" -Recurse -Force -ErrorAction SilentlyContinue |
    Select-Object FullName, Length, LastWriteTime

Write-Host "`n========== 4. QUOTE SERVICE FILES ==========" -ForegroundColor Cyan

Get-ChildItem "src" -Recurse -File |
    Select-String -SimpleMatch -Pattern "createQuoteRequest" |
    Select-Object Path, LineNumber, Line

Write-Host "`n========== 5. POWERSHELL HISTORY MATCHES ==========" -ForegroundColor Cyan

$historyPath = (Get-PSReadLineOption).HistorySavePath

Write-Host "History file: $historyPath"

if (Test-Path $historyPath) {
    Select-String -Path $historyPath -Pattern `
        "api.test.js|WriteAllText|createQuoteRequest|Replace-TestBlock|batch04" |
        Select-Object -Last 50
}

Write-Host "`n========== 6. PROJECT ROOT STRUCTURE ==========" -ForegroundColor Cyan

Get-ChildItem "E:\InsureCore" -Force |
    Select-Object Mode, Name, Length, LastWriteTime

Write-Host "`n========== 7. PACKAGE TEST CONFIGURATION ==========" -ForegroundColor Cyan

Get-Content "package.json" -Raw

Write-Host "`n========== RECOVERY AUDIT FINISHED — NO FILES MODIFIED ==========" -ForegroundColor Green