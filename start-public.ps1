$ErrorActionPreference = "Continue"

Set-Location $PSScriptRoot

$webPort = "3001"
if (Test-Path ".env") {
    $envLine = Get-Content ".env" | Where-Object { $_ -match '^\s*WEB_PORT\s*=\s*(\d+)' } | Select-Object -First 1
    if ($envLine -match '^\s*WEB_PORT\s*=\s*(\d+)') {
        $webPort = $matches[1]
    }
}
$localWebUrl = "http://localhost:$webPort"

Write-Host "[1/2] Dang khoi dong Docker (mysql, backend, frontend, mobile-web)..." -ForegroundColor Cyan
docker compose up -d mysql backend frontend mobile-web
if ($LASTEXITCODE -ne 0) {
    Write-Error "Docker Compose khoi dong that bai. Hay kiem tra Docker Desktop da mo chua."
    exit 1
}

$cloudflaredCmd = Get-Command cloudflared -ErrorAction SilentlyContinue
$cloudflaredPath = if ($cloudflaredCmd) {
    $cloudflaredCmd.Source
} elseif (Test-Path "C:\Program Files (x86)\cloudflared\cloudflared.exe") {
    "C:\Program Files (x86)\cloudflared\cloudflared.exe"
} elseif (Test-Path "C:\Program Files\cloudflared\cloudflared.exe") {
    "C:\Program Files\cloudflared\cloudflared.exe"
} else {
    Write-Error "Khong tim thay cloudflared.exe. Hay cai dat bang: winget install Cloudflare.cloudflared"
    exit 1
}

# Dung tien trinh cloudflared cu (neu co) de tranh trung lap
Stop-Process -Name cloudflared -ErrorAction SilentlyContinue

Write-Host "[2/2] Dang mo Cloudflare Tunnel toi $localWebUrl ..." -ForegroundColor Cyan

$printedUrl = $false

& $cloudflaredPath tunnel --url $localWebUrl --no-autoupdate 2>&1 | ForEach-Object {
    $line = "$_"

    if (-not $printedUrl -and $line -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
        $publicUrl = $matches[0]
        $printedUrl = $true
        try {
            $publicUrl | Set-Clipboard
            $copiedNote = "(Da tu dong copy link Web vao Clipboard - nhan Ctrl+V de dan)"
        } catch {
            $copiedNote = "(Copy link phia tren de su dung)"
        }

        Write-Host ""
        Write-Host "============================================================" -ForegroundColor Green
        Write-Host "  HE THONG DA PUBLIC THANH CONG!" -ForegroundColor Green
        Write-Host "  Web Quan Tri : $publicUrl/" -ForegroundColor Yellow
        Write-Host "  Mobile Web   : $publicUrl/mobile/" -ForegroundColor Yellow
        Write-Host "  $copiedNote" -ForegroundColor Gray
        Write-Host "============================================================" -ForegroundColor Green
        Write-Host "Giu cua so Terminal nay mo trong luc su dung (nhan Ctrl+C de tat)." -ForegroundColor Cyan
    }

    if ($line -match 'ERR|Registered tunnel connection') {
        Write-Host $line
    }
}
