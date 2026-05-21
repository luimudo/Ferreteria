$ftpHost   = "ftp://win1033.site4now.net"
$ftpUser   = "market"
$ftpPass   = "F@milia2022"
$localFile = "D:\Desarrollos\Ferreteria\deploy.zip"
$remoteFile = "$ftpHost/deploy.zip"

Write-Host "Subiendo deploy.zip al servidor FTP..."

$request = [System.Net.FtpWebRequest]::Create($remoteFile)
$request.Method = [System.Net.WebRequestMethods+Ftp]::UploadFile
$request.Credentials = New-Object System.Net.NetworkCredential($ftpUser, $ftpPass)
$request.UseBinary = $true
$request.UsePassive = $true
$request.KeepAlive = $false

$fileBytes = [System.IO.File]::ReadAllBytes($localFile)
$request.ContentLength = $fileBytes.Length

Write-Host ("Tamano: {0:N1} MB" -f ($fileBytes.Length / 1MB))

$requestStream = $request.GetRequestStream()
$requestStream.Write($fileBytes, 0, $fileBytes.Length)
$requestStream.Close()

$response = $request.GetResponse()
Write-Host "Respuesta FTP: $($response.StatusDescription)"
$response.Close()

Write-Host "UPLOAD OK"
