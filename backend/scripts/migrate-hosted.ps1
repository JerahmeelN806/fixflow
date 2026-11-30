# Run only deploy/status for hosted databases. Never use migrate dev or migrate reset here.
$exitCode = 0
$connectionString = $null
$bstr = [IntPtr]::Zero

try {
  $secureConnectionString = Read-Host -AsSecureString "Paste the HOSTED database connection string (input is hidden)"
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureConnectionString)
  $connectionString = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)

  if ($connectionString -notmatch '^(postgresql|postgres)://') {
    throw "The connection string must start with postgresql:// or postgres://."
  }

  try {
    $databaseUri = [Uri]$connectionString
    $host = $databaseUri.Host
    $databaseName = $databaseUri.AbsolutePath.Trim('/')
  } catch {
    throw "The connection string is not a valid PostgreSQL URI."
  }

  if ([string]::IsNullOrWhiteSpace($host) -or [string]::IsNullOrWhiteSpace($databaseName)) {
    throw "The connection string must include a host and database name."
  }
  if ($host -match '(?i)localhost|127\.0\.0\.1') {
    throw "Refusing to run hosted migrations against a local host."
  }

  Write-Host "Host: $host"
  Write-Host "Database: $databaseName"
  if ($host -match '-pooler') {
    $continue = Read-Host "This looks like a pooler host. Migrations need the direct connection. Continue? (yes/no)"
    if ($continue -ne "yes") { throw "Migration cancelled." }
  }

  $confirmation = Read-Host "Type YES to run migrations against host $host"
  if ($confirmation -cne "YES") { throw "Migration cancelled." }

  $env:DATABASE_URL = $connectionString
  & pnpm db:migrate:deploy
  if ($LASTEXITCODE -ne 0) { throw "prisma migrate deploy failed." }
  & pnpm db:migrate:status
  if ($LASTEXITCODE -ne 0) { throw "prisma migrate status failed." }
} catch {
  Write-Error $_.Exception.Message
  $exitCode = 1
} finally {
  Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
  $connectionString = $null
  if ($bstr -ne [IntPtr]::Zero) {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

exit $exitCode
