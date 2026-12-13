$ErrorActionPreference = "Stop"
$projectRoot = "E:\InsureCore"
Set-Location $projectRoot

Write-Host "`n========== INSURECORE ASSESSMENT 05 — PYTHON ENGINE ==========" -ForegroundColor Cyan

$archiveBase64 = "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WNlcy9wcmVtaXVtLWVuZ2luZS9SRUFETUUubWRQSwECFAMUAAAACAASKo1dg0NNxSYAAAApAAAAIgAAAAAAAAAAAAAAgAG8HAAAc2VydmljZXMvcHJlbWl1bS1lbmdpbmUvLmdpdGlnbm9yZVBLAQIUAxQAAAAIABIqjV2/wKY4lwAAANIAAAA0AAAAAAAAAAAAAACAASIdAABzZXJ2aWNlcy9wcmVtaXVtLWVuZ2luZS9zYW1wbGVzL3ByZW1pdW0tcmVxdWVzdC5qc29uUEsBAhQDFAAAAAgAEiqNXaHsCJeABAAAjQgAADAAAAAAAAAAAAAAAIABCx4AAGRvY3MvQVNTRVNTTUVOVC0wNS1QUkVNSVVNLUVMSUdJQklMSVRZLUVOR0lORS5tZFBLAQIUAxQAAAAIABIqjV2N3Mi8fwAAAMUAAAA4AAAAAAAAAAAAAACAAdkiAABzZXJ2aWNlcy9wcmVtaXVtLWVuZ2luZS9zYW1wbGVzL2VsaWdpYmlsaXR5LXJlcXVlc3QuanNvblBLAQIUAxQAAAAIABIqjV36XhOAggAAAOEAAAAyAAAAAAAAAAAAAACAAa4jAABzZXJ2aWNlcy9wcmVtaXVtLWVuZ2luZS9zYW1wbGVzL2NsYWltLXJlcXVlc3QuanNvblBLBQYAAAAADwAPABsFAACAJAAAAAA="
$archivePath = Join-Path $env:TEMP ("insurecore-assessment05-" + [guid]::NewGuid().ToString("N") + ".zip")
[System.IO.File]::WriteAllBytes($archivePath, [Convert]::FromBase64String($archiveBase64))

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($archivePath)
$backupStamp = Get-Date -Format "yyyyMMdd-HHmmss"

try {
    foreach ($entry in $archive.Entries) {
        $destination = Join-Path $projectRoot ($entry.FullName.Replace("/", "\"))
        $directory = Split-Path $destination -Parent

        if (-not (Test-Path $directory)) {
            New-Item -ItemType Directory -Path $directory -Force | Out-Null
        }

        if (Test-Path $destination -PathType Leaf) {
            $backupPath = "$destination.backup-$backupStamp"
            Copy-Item -LiteralPath $destination -Destination $backupPath
            Write-Host "Existing file backed up: $backupPath" -ForegroundColor Yellow
        }

        if (-not [string]::IsNullOrWhiteSpace($entry.Name)) {
            $inputStream = $entry.Open()
            try {
                $outputStream = [System.IO.File]::Create($destination)
                try {
                    $inputStream.CopyTo($outputStream)
                } finally {
                    $outputStream.Dispose()
                }
            } finally {
                $inputStream.Dispose()
            }
        }
    }
} finally {
    $archive.Dispose()
    Remove-Item -LiteralPath $archivePath -Force -ErrorAction SilentlyContinue
}

Write-Host "`n[1/7] Assessment 05 files created; pre-existing files were backed up." -ForegroundColor Green

$serviceRoot = Join-Path $projectRoot "services\premium-engine"
Set-Location $serviceRoot

Write-Host "`n[2/7] Checking Python..." -ForegroundColor Cyan
$pythonCommand = Get-Command python -ErrorAction SilentlyContinue

if ($pythonCommand) {
    & python --version
    if ($LASTEXITCODE -ne 0) { throw "Python launcher failed." }
    & python -m venv ".venv"
} else {
    $pyCommand = Get-Command py -ErrorAction SilentlyContinue
    if (-not $pyCommand) { throw "Python 3.12 is required but was not found." }
    & py -3.12 --version
    if ($LASTEXITCODE -ne 0) { throw "Python 3.12 was not found." }
    & py -3.12 -m venv ".venv"
}

if ($LASTEXITCODE -ne 0) { throw "Virtual environment creation failed." }

$venvPython = Join-Path $serviceRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPython)) { throw "Virtual environment Python executable is missing." }

Write-Host "`n[3/7] Installing isolated dependencies..." -ForegroundColor Cyan
& $venvPython -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw "pip upgrade failed." }

& $venvPython -m pip install -r "requirements.txt"
if ($LASTEXITCODE -ne 0) { throw "Python dependency installation failed." }

Write-Host "`n[4/7] Compiling Python source..." -ForegroundColor Cyan
& $venvPython -m compileall -q "app" "tests" "benchmark.py"
if ($LASTEXITCODE -ne 0) { throw "Python compilation failed." }
Write-Host "Python compilation: PASSED" -ForegroundColor Green

Write-Host "`n[5/7] Running pytest..." -ForegroundColor Cyan
$testOutput = & $venvPython -m pytest -q 2>&1
$testExitCode = $LASTEXITCODE
$testOutput | ForEach-Object { Write-Host $_ }
if ($testExitCode -ne 0) { throw "Assessment 05 pytest suite failed." }

Write-Host "`n[6/7] Running 10,000-iteration benchmark..." -ForegroundColor Cyan
$benchmarkOutput = & $venvPython "benchmark.py" 2>&1
$benchmarkExitCode = $LASTEXITCODE
$benchmarkOutput | ForEach-Object { Write-Host $_ }
if ($benchmarkExitCode -ne 0) { throw "Assessment 05 benchmark failed." }

Write-Host "`n[7/7] Saving verification evidence..." -ForegroundColor Cyan
Set-Location $projectRoot
$evidenceDirectory = Join-Path $projectRoot "evidence"
if (-not (Test-Path $evidenceDirectory)) {
    New-Item -ItemType Directory -Path $evidenceDirectory -Force | Out-Null
}
$evidencePath = Join-Path $evidenceDirectory "assessment-05-verification.txt"

$evidence = @(
    "INSURECORE PROJECT 12 — ASSESSMENT 05"
    "Python Premium and Eligibility Engine"
    "Verification date: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    "Python executable: $venvPython"
    ""
    "PYTEST OUTPUT:"
    ($testOutput | Out-String)
    ""
    "BENCHMARK OUTPUT:"
    ($benchmarkOutput | Out-String)
    ""
    "Scope: synthetic illustrative rating rules only."
    "No actuarial validation, quote persistence, claim approval, or payment."
)
[System.IO.File]::WriteAllText(
    $evidencePath,
    ($evidence -join [Environment]::NewLine),
    [System.Text.UTF8Encoding]::new($true)
)

Write-Host "`n========== ASSESSMENT 05 RESULT ==========" -ForegroundColor Cyan
Write-Host "Service: services\premium-engine" -ForegroundColor Green
Write-Host "Python compilation: PASSED" -ForegroundColor Green
Write-Host "Pytest: PASSED" -ForegroundColor Green
Write-Host "Benchmark: PASSED" -ForegroundColor Green
Write-Host "Evidence: evidence\assessment-05-verification.txt" -ForegroundColor Green
Write-Host "No database reset, Docker volume operation, Git operation, commit, or push was performed." -ForegroundColor Yellow