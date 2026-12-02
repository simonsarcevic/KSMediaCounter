$ErrorActionPreference = 'Stop'

$php = (Get-Command php -ErrorAction Stop).Source
$phpDirectory = Split-Path -Parent $php
$extensionDirectory = Join-Path $phpDirectory 'ext'

$arguments = @()
if (Test-Path -LiteralPath (Join-Path $extensionDirectory 'php_openssl.dll')) {
  $arguments += '-d', "extension_dir=$extensionDirectory", '-d', 'extension=openssl'
}
if (Test-Path -LiteralPath (Join-Path $extensionDirectory 'php_curl.dll')) {
  $arguments += '-d', 'extension=curl'
}

$caCandidates = @(
  (Join-Path $phpDirectory 'extras\ssl\cacert.pem'),
  (Join-Path $env:ProgramFiles 'Git\mingw64\ssl\certs\ca-bundle.crt'),
  (Join-Path $env:ProgramFiles 'Git\usr\ssl\certs\ca-bundle.crt')
)
$caBundle = $caCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if ($caBundle) {
  $arguments += '-d', "curl.cainfo=$caBundle", '-d', "openssl.cafile=$caBundle"
}

$arguments += '-S', '127.0.0.1:3000', '-t', 'public'
& $php @arguments
exit $LASTEXITCODE
