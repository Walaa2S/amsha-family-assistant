D="$1"; DB=$HOME/.n8n/database.sqlite; N="$APPDATA/npm/n8n.cmd"
node "$D/test.js" "$D" || exit 1
powershell -NoProfile -Command '$o=(Get-NetTCPConnection -LocalPort 5678 -State Listen -ErrorAction SilentlyContinue|Select-Object -First 1).OwningProcess; if($o){$p=Get-CimInstance Win32_Process -Filter "ProcessId=$o"; if($p.CommandLine -match "n8n"){Stop-Process -Id $o -Force; Start-Sleep 2; "stopped $o"}else{"port owned by something else"; exit 1}}' || exit 1
node --no-warnings "$D/state.js" $DB "$D/static.json" && node "$D/test.js" "$D" "$D/static.json" >/dev/null && "$N" import:workflow --input="$D/bot.json" 2>&1 | tail -1 && "$N" publish:workflow --id=FamilyBot0000001 2>&1 | grep -i publishing
powershell -NoProfile -Command 'Start-Process (Join-Path ([Environment]::GetFolderPath("Startup")) "n8n.lnk")'
for i in $(seq 1 40); do curl -s -m 2 http://localhost:5678/healthz | grep -q ok && break; sleep 1; done; echo "healthy after ~${i}s"; sleep 6
node --no-warnings "$D/state.js" $DB; node --no-warnings "$D/alarms.js" $DB; date -u +"now UTC %H:%M:%S"
