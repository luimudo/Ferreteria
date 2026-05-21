param(
    [string]$PublishDir = (Join-Path $PSScriptRoot 'publish'),
    [string]$ArchivePath = (Join-Path $PSScriptRoot 'deploy.zip'),
    [string]$EnvFile = '',
    [switch]$SkipZip
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Resolve-WorkspacePath {
    param([string]$PathToResolve)

    if ([System.IO.Path]::IsPathRooted($PathToResolve)) {
        return [System.IO.Path]::GetFullPath($PathToResolve)
    }

    return [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot $PathToResolve))
}

function Assert-WorkspacePath {
    param([string]$PathToCheck)

    $fullPath = Resolve-WorkspacePath $PathToCheck
    $workspaceRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)

    if (-not $fullPath.StartsWith($workspaceRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "La ruta '$fullPath' esta fuera del workspace."
    }

    return $fullPath
}

function Copy-IfExists {
    param(
        [string]$Source,
        [string]$Destination
    )

    if (Test-Path $Source) {
        Copy-Item -Recurse -Force $Source $Destination
    }
}

$repoRoot = Assert-WorkspacePath $PSScriptRoot
$backendDir = Join-Path $repoRoot 'backend'
$frontendDir = Join-Path $repoRoot 'frontend'
$publishDirFull = Assert-WorkspacePath $PublishDir
$archivePathFull = Assert-WorkspacePath $ArchivePath

if (-not (Test-Path (Join-Path $frontendDir 'node_modules'))) {
    throw "Faltan dependencias en frontend. Ejecuta npm install localmente antes de publicar."
}

if (-not (Test-Path (Join-Path $backendDir 'node_modules'))) {
    throw "Faltan dependencias en backend. Ejecuta npm install localmente antes de publicar."
}

if ([string]::IsNullOrWhiteSpace($EnvFile)) {
    $publishEnv = Join-Path $backendDir '.env.publish'
    $defaultEnv = Join-Path $backendDir '.env'

    if (Test-Path $publishEnv) {
        $EnvFile = $publishEnv
    } elseif (Test-Path $defaultEnv) {
        $EnvFile = $defaultEnv
        Write-Warning "Usando backend\.env para empaquetar. Si tu hosting usa otra base de datos, crea backend\.env.publish y vuelve a ejecutar."
    }
}

if (-not [string]::IsNullOrWhiteSpace($EnvFile)) {
    $EnvFile = Assert-WorkspacePath $EnvFile

    if (-not (Test-Path $EnvFile)) {
        throw "No se encontro el archivo de entorno '$EnvFile'."
    }
}

Push-Location $frontendDir
try {
    Write-Host 'Construyendo frontend...'
    cmd /c npm run build
} finally {
    Pop-Location
}

if (Test-Path $publishDirFull) {
    Write-Host "Limpiando $publishDirFull ..."
    Remove-Item -Recurse -Force $publishDirFull
}

New-Item -ItemType Directory -Path $publishDirFull | Out-Null
New-Item -ItemType Directory -Path (Join-Path $publishDirFull 'logs') | Out-Null

Write-Host 'Copiando backend runtime...'
$runtimeItems = @(
    'app.js',
    'config',
    'controllers',
    'models',
    'routes',
    'node_modules',
    'package.json',
    'package-lock.json',
    'web.config'
)

foreach ($item in $runtimeItems) {
    Copy-Item -Recurse -Force (Join-Path $backendDir $item) $publishDirFull
}

Write-Host 'Copiando archivos publicos compilados...'
Copy-Item -Recurse -Force (Join-Path $frontendDir 'dist') (Join-Path $publishDirFull 'public')

Write-Host 'Copiando datos persistentes existentes...'
Copy-IfExists (Join-Path $backendDir 'uploads') (Join-Path $publishDirFull 'uploads')
Copy-IfExists (Join-Path $backendDir 'comprobantes') (Join-Path $publishDirFull 'comprobantes')

if (-not (Test-Path (Join-Path $publishDirFull 'uploads'))) {
    New-Item -ItemType Directory -Path (Join-Path $publishDirFull 'uploads') | Out-Null
}

if (-not (Test-Path (Join-Path $publishDirFull 'comprobantes'))) {
    New-Item -ItemType Directory -Path (Join-Path $publishDirFull 'comprobantes') | Out-Null
}

if (-not [string]::IsNullOrWhiteSpace($EnvFile)) {
    Write-Host "Copiando archivo de entorno desde $EnvFile ..."
    Copy-Item -Force $EnvFile (Join-Path $publishDirFull '.env')
} else {
    Write-Warning 'No se copio ningun .env. Debes subir uno manualmente antes de arrancar la app en el hosting.'
}

if (-not $SkipZip) {
    if (Test-Path $archivePathFull) {
        Remove-Item -Force $archivePathFull
    }

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    Write-Host "Generando zip $archivePathFull ..."
    [System.IO.Compression.ZipFile]::CreateFromDirectory($publishDirFull, $archivePathFull, [System.IO.Compression.CompressionLevel]::Optimal, $false)
}

$publishSizeMb = [math]::Round(((Get-ChildItem -Recurse -Force $publishDirFull | Measure-Object Length -Sum).Sum / 1MB), 2)
Write-Host "Publicacion lista en: $publishDirFull"
Write-Host "Tamano aproximado: $publishSizeMb MB"

if (-not $SkipZip) {
    $zipSizeMb = [math]::Round(((Get-Item $archivePathFull).Length / 1MB), 2)
    Write-Host "ZIP listo en: $archivePathFull"
    Write-Host "Tamano ZIP: $zipSizeMb MB"
}
