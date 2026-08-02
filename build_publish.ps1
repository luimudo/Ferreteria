param(
  [string]$EnvFile = ".\\backend\\.env",
  [switch]$SkipArchive
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$finalPublish = Join-Path $root "publish"
$stagingPublish = Join-Path $root "publish_staging"
$publish = $stagingPublish
$zipFile = Join-Path $root "deploy.zip"
$envSource = Join-Path $root $EnvFile

if (!(Test-Path (Join-Path $frontend "node_modules"))) {
  throw "No existe frontend/node_modules. Instala las dependencias solo en tu equipo de desarrollo antes de publicar."
}

if (!(Test-Path (Join-Path $backend "node_modules"))) {
  throw "No existe backend/node_modules. Instala las dependencias solo en tu equipo de desarrollo antes de publicar."
}

if (!(Test-Path $envSource)) {
  throw "No se encontro el archivo de entorno: $envSource"
}

Push-Location $frontend
try {
  & npm.cmd run build
  if ($LASTEXITCODE -ne 0) { throw "La compilacion del frontend fallo." }
}
finally {
  Pop-Location
}

# El paquete se arma en staging. Asi una interrupcion no deja publish incompleto.
if (Test-Path $stagingPublish) { Remove-Item -LiteralPath $stagingPublish -Recurse -Force }
New-Item -ItemType Directory -Path $publish | Out-Null

foreach ($file in @("app.js", "server.js", "package.json", "package-lock.json", "web.config")) {
  Copy-Item -LiteralPath (Join-Path $backend $file) -Destination $publish -Force
}

foreach ($directory in @("config", "controllers", "middleware", "models", "routes", "utils", "node_modules")) {
  Copy-Item -LiteralPath (Join-Path $backend $directory) -Destination $publish -Recurse -Force
}

# Un solo sitio: el backend sirve el frontend compilado desde public/.
Copy-Item -LiteralPath (Join-Path $frontend "dist") -Destination (Join-Path $publish "public") -Recurse -Force
Copy-Item -LiteralPath $envSource -Destination (Join-Path $publish ".env") -Force

# Conserva documentos y adjuntos ya existentes cuando se publiquen desde desarrollo.
foreach ($directory in @("uploads", "comprobantes")) {
  $source = Join-Path $backend $directory
  $destination = Join-Path $publish $directory
  if (Test-Path $source) {
    Copy-Item -LiteralPath $source -Destination $destination -Recurse -Force
  }
  else {
    New-Item -ItemType Directory -Path $destination | Out-Null
  }
}
New-Item -ItemType Directory -Path (Join-Path $publish "logs") -Force | Out-Null

$required = @("app.js", "server.js", "web.config", ".env", "models\\index.js", "controllers", "middleware", "config", "routes", "utils", "public\\index.html", "node_modules\\express\\package.json")
$missing = $required | Where-Object { !(Test-Path (Join-Path $publish $_)) }
if ($missing) { throw "El paquete de publicacion esta incompleto: $($missing -join ', ')" }

if (Test-Path $finalPublish) { Remove-Item -LiteralPath $finalPublish -Recurse -Force }
Move-Item -LiteralPath $stagingPublish -Destination $finalPublish
$publish = $finalPublish

if (!$SkipArchive) {
  if (Test-Path $zipFile) { Remove-Item -LiteralPath $zipFile -Force }
  # tar.exe es el empaquetador ZIP incluido en Windows y resulta mucho mas rapido
  # que Compress-Archive al incluir node_modules.
  & tar.exe -a -c -f $zipFile -C $publish .
  if ($LASTEXITCODE -ne 0) { throw "No se pudo generar deploy.zip." }
}

Write-Host "Publicacion lista: $publish"
if (!$SkipArchive) { Write-Host "Archivo para FTP: $zipFile" }
