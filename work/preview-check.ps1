# Check the production build: start vite preview, confirm every JS chunk returns 200, then open the spellbook on the built page
$ErrorActionPreference = 'Continue'
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match 'huna-' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
$pv = Start-Process -FilePath 'node' -ArgumentList 'node_modules/vite/bin/vite.js', 'preview', '--port', '4188', '--strictPort' -RedirectStandardOutput work/preview.log -RedirectStandardError work/preview.err -WindowStyle Hidden -PassThru
for ($i = 0; $i -lt 40; $i++) {
  if (Get-NetTCPConnection -LocalPort 4188 -State Listen -ErrorAction SilentlyContinue) { break }
  Start-Sleep -Milliseconds 500
}
if (-not (Get-NetTCPConnection -LocalPort 4188 -State Listen -ErrorAction SilentlyContinue)) { 'preview DOWN'; exit 1 }
'preview up'
foreach ($f in Get-ChildItem dist/assets -Filter *.js) {
  try { $code = (Invoke-WebRequest -UseBasicParsing -Uri "http://localhost:4188/assets/$($f.Name)" -Method Head).StatusCode } catch { $code = $_.Exception.Message }
  "$($f.Name) -> $code"
}
$env:GAME_URL = 'http://localhost:4188/'
$env:SIZES = '1280x800,390x844'
node work/book-shots.mjs 2>&1 | Select-String -Pattern 'final|done|errors|TIMEOUT|not ready'
Stop-Process -Id $pv.Id -Force -ErrorAction SilentlyContinue
'preview stopped'
