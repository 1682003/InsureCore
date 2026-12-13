$ErrorActionPreference = "Stop"
Set-Location "E:\InsureCore"

$Files = @(
    "CONTRIBUTING.md",
    ".github\CODEOWNERS",
    ".github\pull_request_template.md",
    ".github\ISSUE_TEMPLATE\bug_report.md",
    ".github\ISSUE_TEMPLATE\feature_request.md",
    ".github\ISSUE_TEMPLATE\config.yml",
    "docs\git-change-governance.md",
    "docs\migration-review-checklist.md",
    "docs\release-management.md",
    "docs\code-review-checklist.md",
    "docs\issue-traceability.md",
    "docs\ASSESSMENT-10-GIT-CHANGE-GOVERNANCE.md"
)

$Failed = 0
$Passed = 0

foreach ($File in $Files) {
    if (Test-Path -LiteralPath $File -PathType Leaf) {
        Write-Host "[PASS] $File" -ForegroundColor Green
        $Passed++
    }
    else {
        Write-Host "[FAIL] $File" -ForegroundColor Red
        $Failed++
    }
}

$ContentChecks = @(
    @{File="CONTRIBUTING.md"; Pattern="Branch strategy"},
    @{File="docs\git-change-governance.md"; Pattern="Protected branch policy"},
    @{File="docs\migration-review-checklist.md"; Pattern="Rollback"},
    @{File="docs\release-management.md"; Pattern="Semantic versioning"},
    @{File="docs\issue-traceability.md"; Pattern="Issue -> Branch"}
)

foreach ($Check in $ContentChecks) {
    $Text = Get-Content -LiteralPath $Check.File -Raw
    if ($Text.Contains($Check.Pattern)) {
        Write-Host "[PASS] Content: $($Check.File)" -ForegroundColor Green
        $Passed++
    }
    else {
        Write-Host "[FAIL] Content: $($Check.File)" -ForegroundColor Red
        $Failed++
    }
}

Write-Host "`nPassed: $Passed"
Write-Host "Failed: $Failed"

if ($Failed -gt 0) {
    exit 1
}

Write-Host "LOCAL GOVERNANCE VALIDATION PASSED" -ForegroundColor Green
exit 0
