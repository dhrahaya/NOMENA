param([string]$Cli = "supabase")
$ErrorActionPreference = "Stop"
# CLI keys are scoped to this process. Never load the cloud .env.
$lines = & $Cli status -o env
if ($LASTEXITCODE) { throw "Supabase lokal belum aktif" }
$localKeys = @{}
foreach ($line in $lines) {
  if ($line -match '^([A-Z_]+)="?([^"]+)"?$') { $localKeys[$Matches[1]] = $Matches[2] }
}
if ($localKeys.API_URL -notin @("http://127.0.0.1:54321","http://localhost:54321")) {
  throw "URL stack lokal tidak sesuai"
}
try {
  $env:LOCAL_ANON_KEY = $localKeys.ANON_KEY
  $env:LOCAL_SERVICE_KEY = $localKeys.SERVICE_ROLE_KEY
  node "$PSScriptRoot/local/fe16.local.mjs"
  if ($LASTEXITCODE) { throw "Pengujian FE-16 gagal" }
} finally {
  $env:LOCAL_ANON_KEY = $null
  $env:LOCAL_SERVICE_KEY = $null
}
