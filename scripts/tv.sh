#!/usr/bin/env bash
# WebOS Launcher on the TV. Usage: scripts/tv.sh <command>
#   key         create the SSH key and copy it to the TV (once, rooted TV)
#   install     build, install and make WebOS Launcher the TV's Home (rooted TV). Also used to update
#   developer   build and install as a regular app (TV without root, in Developer Mode)
#   status      check that everything is in place, without changing anything
#   block-ads   block LG's ad and telemetry servers (optional, rooted TV)
#   remove      bring LG's Home back and remove everything
set -eu
cd "$(dirname "$0")/.."
APP=app.weboslauncher.home
AIUTO=/var/lib/webosbrew/webos-launcher-helper
AVVIO=/var/lib/webosbrew/init.d
SERVIZIO=/media/developer/apps/usr/palm/services/$APP.service

if [ ! -f tv.env ]; then cp tv.example.env tv.env; echo "I created tv.env: put the TV's address in it and run this again."; exit 1; fi
. ./tv.env
di() { printf '\n== %s\n' "$*"; }
errore() { echo "ERROR: $*" >&2; exit 1; }
tv()  { ssh -i "$KEY" -o BatchMode=yes -o ConnectTimeout=8 -o LogLevel=ERROR "root@$TV" "$@"; }
tvt() { ssh -tt -i "$KEY" -o BatchMode=yes -o ConnectTimeout=8 -o LogLevel=ERROR "root@$TV" "$@"; }   # luna-send needs a terminal
raggiungi() { tv true 2>/dev/null || errore "the TV at $TV is not answering over SSH. Is it on? Is SSH enabled in Homebrew Channel? Did you run 'scripts/tv.sh key'?"; }

compila() {
	di "Building"
	command -v node >/dev/null || errore "Node.js is missing (https://nodejs.org, version 20 or later)"
	( cd app && npm install --no-audit --no-fund --loglevel=error && npm run --silent build )
	mkdir -p release && rm -f release/*.ipk
	npx --yes -p @webos-tools/cli ares-package app/dist app/service -o release --no-minify >/dev/null
	IPK=$(ls release/${APP}_*.ipk | head -1)
	echo "   $IPK"
}

# Reads defaultApps, changes only "home" and writes the rest back as it was. $1 = app id, empty = LG's Home
home_predefinita() {
	local ora nuovo
	ora=$(tvt "luna-send -n 1 -f luna://com.webos.settingsservice/getSystemSettings '{\"category\":\"general\",\"keys\":[\"defaultApps\"]}'") || true
	nuovo=$(printf '%s' "$ora" | node -e '
		const t = require("fs").readFileSync(0, "utf8"), [app, nostra] = process.argv.slice(1);
		const d = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
		if (d.returnValue === false || !d.settings) process.exit(3);
		const m = d.settings.defaultApps || {};
		if (app) m.home = app; else for (const k in m) if (m[k] === nostra) delete m[k];
		console.log(JSON.stringify({category: "general", settings: {defaultApps: m}}));' "$1" "$APP") || return 1
	tvt "luna-send -n 1 -f luna://com.webos.settingsservice/setSystemSettings '$nuovo'" | grep -q '"returnValue": *true'
}

case "${1:-}" in
key)
	[ -f "$KEY" ] || ssh-keygen -q -t rsa -b 3072 -N "" -C webos-launcher -f "$KEY"
	echo "Homebrew Channel's password, unless you changed it, is: alpine"
	ssh "root@$TV" 'mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys' < "$KEY.pub"
	raggiungi; echo "Done: the TV recognises this computer."
	;;

install)
	raggiungi; compila
	di "Installing on the TV"
	mio=${COMPUTER:-$(tv 'echo ${SSH_CONNECTION%% *}')}
	[ -n "$mio" ] || errore "I can't tell this computer's address: set it in tv.env (COMPUTER=...)"
	nome=$(basename "$IPK"); impronta=$(shasum -a 256 "$IPK" | cut -d' ' -f1)
	node -e 'const [f, ip] = process.argv.slice(1); require("http").createServer((q, r) => require("fs").createReadStream(f).pipe(r)).listen(1759, ip)' "$IPK" "$mio" & server=$!
	trap 'kill $server 2>/dev/null || true' EXIT
	sleep 1
	esito=$(tvt "timeout 150 luna-send -i -f luna://org.webosbrew.hbchannel.service/install '{\"ipkUrl\":\"http://$mio:1759/$nome\",\"ipkHash\":\"$impronta\",\"subscribe\":true}'" 2>&1) || true
	printf '%s' "$esito" | grep -q '"finished": *true' || { printf '%s\n' "$esito" | tail -5; errore "installation failed. If your Mac asks to accept incoming connections for node, allow it and try again."; }

	di "Autostart and Home button"
	# The service runs as root: it must run from a copy only root can change, not from the apps folder.
	tv "set -e; rm -rf $AIUTO.new; mkdir -p $AIUTO.new $AVVIO; cp $SERVIZIO/service.js $SERVIZIO/package.json $SERVIZIO/services.json $SERVIZIO/autostart.sh $AIUTO.new/
		chown -R root:root $AIUTO.new; chmod 755 $AIUTO.new $AIUTO.new/autostart.sh; chmod 644 $AIUTO.new/*.js $AIUTO.new/*.json
		rm -rf $AIUTO; mv $AIUTO.new $AIUTO; ln -sfn $AIUTO/autostart.sh $AVVIO/50-webos-launcher"
	home_predefinita "$APP" || echo "   This webOS version won't take a different Home: the service handles it, bringing WebOS Launcher back whenever LG's Home shows up."
	tv "sh $AIUTO/autostart.sh"
	echo; echo "Done. WebOS Launcher is on the TV: press Home."
	;;

developer)
	compila
	di "Installing on the TV in Developer Mode"
	npx --yes -p @webos-tools/cli ares-install --device webos-launcher "$IPK"
	npx --yes -p @webos-tools/cli ares-launch --device webos-launcher "$APP"
	;;

status)
	raggiungi
	tv "p=\$(cat /tmp/webos-launcher.pid 2>/dev/null || true)
		if [ -n \"\$p\" ] && [ -d /proc/\$p ]; then echo 'Service: running'; else echo 'Service: STOPPED'; fi
		if [ -e $AVVIO/50-webos-launcher ]; then echo 'Autostart: yes'; else echo 'Autostart: NO'; fi
		echo 'Last log lines:'; tail -5 /tmp/webos-launcher.log 2>/dev/null | cut -c1-160"
	;;

block-ads)
	raggiungi
	tv "mkdir -p /var/lib/webosbrew/telemetry-block $AVVIO; cat > /var/lib/webosbrew/telemetry-block/hosts.txt" < scripts/ads-hosts.txt
	tv "cat > $AVVIO/60-block-ads; chmod 755 $AVVIO/60-block-ads; sh $AVVIO/60-block-ads" < scripts/60-block-ads
	echo "Done. To undo: scripts/tv.sh remove, then restart the TV."
	;;

remove)
	raggiungi
	di "Bringing LG's Home back"
	home_predefinita "" || echo "   (there was nothing to restore)"
	tvt "luna-send -n 1 luna://com.webos.settingsservice/setSystemSettings '{\"category\":\"general\",\"settings\":{\"screenSaverEnabled\":\"on\"}}'" >/dev/null || true
	di "Removing the service and the app"
	tv "rm -f $AVVIO/50-webos-launcher $AVVIO/60-block-ads; rm -rf /var/lib/webosbrew/telemetry-block
		p=\$(cat /tmp/webos-launcher.pid 2>/dev/null || true); [ -z \"\$p\" ] || { pkill -P \$p; kill \$p; } 2>/dev/null; rm -rf $AIUTO; true"
	tvt "luna-send -n 1 -w 30000 luna://com.webos.appInstallService/remove '{\"id\":\"$APP\"}'" >/dev/null || true
	echo "Done. Restart the TV to finish cleaning up."
	;;

*) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 2;;
esac
