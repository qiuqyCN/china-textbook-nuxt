$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

$env:PORT = '3001'
$env:HOST = '0.0.0.0'

& 'D:\Dev\fnm\aliases\default\node.exe' '.output\server\index.mjs'
