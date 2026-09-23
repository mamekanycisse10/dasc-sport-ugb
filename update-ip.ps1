# update-ip.ps1 — Met à jour l'IP du serveur dans les deux fichiers concernés.
# Usage: .\update-ip.ps1 192.168.1.XX
# Ou sans argument pour détecter automatiquement l'IP Wi-Fi du PC.

param([string]$IP = "")

if (-not $IP) {
    $IP = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Wi-Fi*" -ErrorAction SilentlyContinue |
           Where-Object { $_.IPAddress -notlike "169.*" } |
           Select-Object -First 1).IPAddress
    if (-not $IP) {
        $IP = (Get-NetIPAddress -AddressFamily IPv4 |
               Where-Object { $_.IPAddress -match "^192\.168\." -or $_.IPAddress -match "^10\." } |
               Where-Object { $_.IPAddress -notlike "169.*" } |
               Select-Object -First 1).IPAddress
    }
    if (-not $IP) {
        Write-Error "IP introuvable automatiquement. Passez-la en parametre : .\update-ip.ps1 192.168.1.XX"
        exit 1
    }
    Write-Host "IP detectee automatiquement : $IP"
}

$appProps  = "backend-salle-sport\src\main\resources\application.properties"
$envProd   = "frontend-sport\src\environments\environment.production.ts"

# application.properties
(Get-Content $appProps) -replace 'app\.qr\.verification\.base-url=http://[^:]+:4200',
    "app.qr.verification.base-url=http://${IP}:4200" | Set-Content $appProps -Encoding UTF8
Write-Host "✓ $appProps mis a jour → http://${IP}:4200"

# environment.production.ts
(Get-Content $envProd) -replace "apiBase: 'http://[^']+:8080'",
    "apiBase: 'http://${IP}:8080'" | Set-Content $envProd -Encoding UTF8
Write-Host "✓ $envProd mis a jour → http://${IP}:8080"

Write-Host ""
Write-Host "Pour appliquer les changements :"
Write-Host "  Backend  : redemarrer avec .\mvnw.cmd spring-boot:run"
Write-Host "  Android  : ng build + npx cap sync + npx cap run android"
