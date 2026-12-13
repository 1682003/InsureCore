$ErrorActionPreference = "Stop"
Set-Location "E:\InsureCore"

$Checks = @(
    ".github/workflows/ci.yml",
    "docs/ASSESSMENT-11-CICD-PIPELINE.md",
    "evidence/assessment-11/README.md",
    "frontend/Dockerfile",
    "backend/Dockerfile",
    "services/premium-engine/Dockerfile",
    "services/claims-analytics/Dockerfile"
)

$Passed = 0
$Failed = 0

Write-Host "`nINSURECORE ASSESSMENT 11 VALIDATOR" -ForegroundColor Cyan

foreach ($Path in $Checks) {
    if (Test-Path -LiteralPath $Path) {
        Write-Host "[PASS] $Path" -ForegroundColor Green
        $Passed++
    }
    else {
        Write-Host "[FAIL] $Path" -ForegroundColor Red
        $Failed++
    }
}

$Workflow = Get-Content ".github/workflows/ci.yml" -Raw

$RequiredTerms = @(
    "pull_request:",
    "workflow_dispatch:",
    "frontend:",
    "backend:",
    "premium-engine:",
    "claims-analytics:",
    "docker-build:",
    "pipeline-summary:",
    "actions/checkout@v4",
    "actions/setup-node@v4",
    "actions/setup-python@v5",
    "npm ci",
    "npm test",
    "python -m pytest",
    "postgres:16-alpine",
    "redis:7-alpine",
    "permissions:",
    "contents: read"
)

foreach ($Term in $RequiredTerms) {
    if ($Workflow.Contains($Term)) {
        Write-Host "[PASS] Workflow contains $Term" -ForegroundColor Green
        $Passed++
    }
    else {
        Write-Host "[FAIL] Workflow missing $Term" -ForegroundColor Red
        $Failed++
    }
}

Write-Host "`nPassed: $Passed"
Write-Host "Failed: $Failed"

if ($Failed -gt 0) {
    exit 1
}

Write-Host "`nASSESSMENT 11 STATIC VALIDATION PASSED" -ForegroundColor Green
exit 0
