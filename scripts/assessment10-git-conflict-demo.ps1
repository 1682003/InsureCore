$ErrorActionPreference = "Stop"

$Demo = Join-Path $env:TEMP ("insurecore-a10-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $Demo -Force | Out-Null

try {
    Set-Location $Demo

    & git init --quiet
    if ($LASTEXITCODE -ne 0) { throw "Demo initialization failed." }

    & git config user.name "InsureCore Demo"
    & git config user.email "assessment-demo@localhost"

    "base" | Set-Content "conflict.txt" -Encoding UTF8

    & git add "conflict.txt"
    & git commit -m "demo: base"
    if ($LASTEXITCODE -ne 0) { throw "Base commit failed." }

    $Base = (& git branch --show-current).Trim()

    & git switch -c reviewer
    if ($LASTEXITCODE -ne 0) { throw "Reviewer branch failed." }

    "reviewer change" | Set-Content "conflict.txt" -Encoding UTF8
    & git add "conflict.txt"
    & git commit -m "demo: reviewer change"
    if ($LASTEXITCODE -ne 0) { throw "Reviewer commit failed." }

    & git switch $Base
    if ($LASTEXITCODE -ne 0) { throw "Base branch switch failed." }

    "main change" | Set-Content "conflict.txt" -Encoding UTF8
    & git add "conflict.txt"
    & git commit -m "demo: main change"
    if ($LASTEXITCODE -ne 0) { throw "Main commit failed." }

    $null = & git merge reviewer 2>&1
    $MergeExit = $LASTEXITCODE

    $Unmerged = & git diff --name-only --diff-filter=U

    if ($MergeExit -eq 0 -or -not $Unmerged) {
        throw "Expected merge conflict was not detected."
    }

    Write-Host "[PASS] Expected merge conflict detected." -ForegroundColor Green

    & git merge --abort
    if ($LASTEXITCODE -ne 0) { throw "Merge abort failed." }

    $Status = & git status --porcelain
    if ($Status) { throw "Demo repository is not clean." }

    Write-Host "[PASS] Merge abort restored clean state." -ForegroundColor Green
}
finally {
    Set-Location $env:TEMP
    if (Test-Path $Demo) {
        Remove-Item -LiteralPath $Demo -Recurse -Force
    }
}
