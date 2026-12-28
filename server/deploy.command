#!/bin/bash
# Double-click in Finder: puts the multiplayer relay on Cloudflare and connects the game to it.
cd "$(dirname "$0")" || exit 1
stop() { echo; echo "STOPPED: $1"; echo "Nothing was pushed. Copy the text above if you need help."; read -r -p "Press Enter to close. "; exit 1; }
step() { echo; echo "=== $1"; }

step "1/5 Checking Node.js"
command -v node >/dev/null || stop "Node.js is missing. Install the LTS version from https://nodejs.org, then open this file again."
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||a===22&&b>=19?0:1)' || stop "Node.js $(node --version) is too old, 22.19 or newer is needed. Install the LTS version from https://nodejs.org, then open this file again."
echo "Node.js $(node --version)"

step "2/5 Installing the Cloudflare tool (only in this folder)"
npm ci --no-fund --no-audit || stop "The installation failed."

step "3/5 Signing in to Cloudflare"
if ! npx wrangler whoami 2>/dev/null | grep -qi "account id"; then
  echo "Your browser opens now. Check that the address is dash.cloudflare.com, then allow access."
  npx wrangler login || stop "Signing in failed."
fi

step "4/5 Starting the relay"
echo "If you are asked about a workers.dev subdomain, type y and then a name, for example your own."
OUT=$(mktemp -d)/deploy.ndjson
WRANGLER_OUTPUT_FILE_PATH="$OUT" npx wrangler deploy || stop "The relay was not deployed."
URL=$(node -e 'const l=require("fs").readFileSync(process.argv[1],"utf8").trim().split("\n").map(JSON.parse);console.log((l.filter(e=>e.type==="deploy").flatMap(e=>e.targets||[]).find(t=>/^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(t)))||"")' "$OUT")
[ -n "$URL" ] || stop "The relay has no workers.dev address."
echo "Waiting for $URL (a new address can take a few minutes)"
for i in $(seq 1 60); do curl -fs -m 10 "$URL/" | grep -q "room server is running" && ok=1 && break; sleep 5; done
[ -n "$ok" ] || stop "$URL does not answer yet. Wait a few minutes and open this file again."

step "4b Password for the statistics page"
if ! npx wrangler secret list 2>/dev/null | grep -q STATS_KEY; then
  while :; do
    read -r -s -p "Choose a password for your statistics page (at least 8 characters, nothing is shown while you type): " P; echo
    [ ${#P} -ge 8 ] && break; echo "Too short."
  done
  printf '%s' "$P" | npx wrangler secret put STATS_KEY || echo "The password was not saved. Open this file again to try once more."
  unset P
fi
echo "Your statistics: $URL/stats"

step "5/5 Connecting the game"
cd .. || exit 1
node -e 'const fs=require("fs"),f="js/online.js",s=fs.readFileSync(f,"utf8"),n=s.replace(/export const ROOM_SERVER = .*;/,()=>"export const ROOM_SERVER = \x27"+process.argv[1].replace("https:","wss:")+"\x27;");if(!n.includes(process.argv[1].slice(6)))process.exit(1);fs.writeFileSync(f,n)' "$URL" || stop "js/online.js could not be changed."
git diff --quiet -- js/online.js || git commit -q -m "Connect the game to the multiplayer relay" -- js/online.js || stop "The commit failed."
echo "Relay: $URL"
echo; git --no-pager log --oneline origin/main..HEAD 2>/dev/null
read -r -p "Publish these commits on GitHub now? (y/n) " a
if [ "$a" = y ] || [ "$a" = Y ]; then git push || stop "The push failed."; echo "Done. The website updates in a minute or two."; else echo "Not pushed. Run git push when you are ready."; fi
read -r -p "Press Enter to close. "
