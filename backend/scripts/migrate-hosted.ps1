# Run only deploy/status for hosted databases. Never use migrate dev or migrate reset here.
$exitCode = 0
$connectionString = $null
$bstr = [IntPtr]::Zero
$previousDirectUrl = $env:DIRECT_URL

try {
  $secureConnectionString = Read-Host -AsSecureString "Paste the HOSTED database connection string (input is hidden)"
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureConnectionString)
  $connectionString = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)

  if ($connectionString -notmatch '^(postgresql|postgres)://') {
    throw "The connection string must start with postgresql:// or postgres://."
  }

  try {
    $databaseUri = [Uri]$connectionString
    $databaseHost = $databaseUri.Host
    $databaseName = $databaseUri.AbsolutePath.Trim('/')
  } catch {
    throw "The connection string is not a valid PostgreSQL URI."
  }

  if ([string]::IsNullOrWhiteSpace($databaseHost) -or [string]::IsNullOrWhiteSpace($databaseName)) {
    throw "The connection string must include a host and database name."
  }
  if ($databaseHost -match '(?i)localhost|127\.0\.0\.1') {
    throw "Refusing to run hosted migrations against a local host."
  }

  Write-Host "Host: $databaseHost"
  Write-Host "Database: $databaseName"
  if ($databaseHost -match '-pooler\.') {
    throw "Hosted migrations require the direct, unpooled connection URL."
  }

  $confirmation = Read-Host "Type YES to run migrations against host $databaseHost"
  if ($confirmation -cne "YES") { throw "Migration cancelled." }

  $env:DIRECT_URL = $connectionString
  & pnpm.cmd db:migrate:deploy
  if ($LASTEXITCODE -ne 0) { throw "prisma migrate deploy failed." }
  & pnpm.cmd db:migrate:status
  if ($LASTEXITCODE -ne 0) { throw "prisma migrate status failed." }
} catch {
  Write-Error $_.Exception.Message
  $exitCode = 1
} finally {
  $env:DIRECT_URL = $previousDirectUrl
  $connectionString = $null
  if ($bstr -ne [IntPtr]::Zero) {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

exit $exitCode
