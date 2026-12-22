# WebOS Launcher

A better minimal launcher for LG rooted TVs.

**English** | [Italiano](README.it.md)

A home screen for LG webOS TVs, without ads or sponsored suggestions. Every film and every app is a bold, flat-colour poster, with the title and the clock spelled out on the split flaps of a station departures board.

![WebOS Launcher in motion](docs/launcher.gif)

[Watch the full video](docs/launcher.mp4)

| ![A film](docs/film.jpg) | ![An app](docs/app.jpg) |
|---|---|
| Each film takes its colours from its own artwork. | Each app has a composition of its own. |
| ![Night and snow](docs/notte.jpg) | ![Without Jellyfin](docs/canali.jpg) |
| At night the letters light up; if it snows, it snows. | Without Jellyfin, the row belongs to your TV channels. |

- **Continue watching** from Jellyfin, with minutes left, the time it ends, and the next episode coming up. Poster colours are picked from the artwork.
- **On TV now**: your regular channels with the programme that's on, right on the Home. OK tunes in. Live TV is also the first app, always there.
- **Always the same shape**: poster on top, things to watch in the middle, apps and inputs at the bottom. With no films and no channels, the middle row shows what you opened last.
- **Apps and HDMI inputs**: with root they show up on their own, with their real icons. Inputs with no signal are dimmed.
- **Starts full**: it remembers titles, apps and icons, then refreshes quietly. If the server is off, the last titles stay.
- **Mirrors the outdoors**: a dark palette with lit letters and a few stars at night. Clouds, fog, rain, storms and snow become part of the poster. If the TV struggles, turn them off with `effects: false`.
- **English and Italian**: hold OK on any tile to switch, or set `language` in `config.js`.
- **Kind to the panel**: when idle, only a clock is left, moving to a new spot every minute.

## First things first: is the TV rooted?

Taking over from LG's Home (Home button, power-on, list of installed apps) needs **root**. Without it, WebOS Launcher works as a regular app you open yourself.

1. On the TV, open Settings, Support, TV Information. Note the **model** and the **software version**.
2. **Turn off automatic updates** and don't update: LG's updates close the holes used to get root.
3. Look up model and version on <https://cani.rootmy.tv>.
   - If it can be rooted, follow the guide for the method it names: <https://www.webosbrew.org/rooting/>. You end up with the **Homebrew Channel** app. Go to route A.
   - If it can't, use route B and keep updates off: a new method may come out.

Rooting may void the warranty, and a wrong change to the system can make the TV unusable. WebOS Launcher doesn't touch system files and comes off with one command, but the choice is yours.

> So far tested only against a simulated TV, not on a real one yet. If you install it, please open an issue saying how it went, with your model and webOS version.

## What you need on the computer

- A Mac or Linux computer with **Node.js** 20 or later, from <https://nodejs.org> (take the LTS version).
- This folder. Open Terminal, type `cd `, drag the folder onto it and press Enter.
- Computer and TV on the same network.

## Try it on the computer

```sh
cd app
npm install
npm run dev
```

It opens in the browser with sample data. Arrows to move, Enter to open (hold it for the menu). When you're done, `cd ..` takes you back to the main folder.

## Your settings

`npm run dev` creates `app/public/config.js`. If you haven't run it, copy the file yourself:

```sh
cp app/config.example.js app/public/config.js
```

Inside: language, place for the weather, Jellyfin address, HDMI names, minutes before the idle screen. Git ignores this file because it holds your server's address.

## Route A: rooted TV

1. On the TV, open **Homebrew Channel**, Settings, turn on **SSH Server** and restart the TV.
2. On the computer, create the file with the TV's address:

   ```sh
   cp tv.example.env tv.env
   open -e tv.env
   ```

   You'll find the address on the TV in Settings, Network, under the connection you use. On Linux, use any text editor instead of `open -e`.
3. Let the TV recognise your computer, once. It asks whether to trust the TV (`yes`) and for the password, which is `alpine` by default:

   ```sh
   scripts/tv.sh key
   ```

4. Install. If your Mac asks to accept connections for `node`, allow it: the TV downloads the app from there.

   ```sh
   scripts/tv.sh install
   ```

5. Press Home. Then turn the TV off and on again, and check:

   ```sh
   scripts/tv.sh status
   ```

**To update** after a change: `scripts/tv.sh install` again.

**Optional**: `scripts/tv.sh block-ads` blocks LG's ad and telemetry servers across the whole TV. If an app or LG Content Store starts misbehaving afterwards, suspect this first.

**To remove everything** and go back to LG's Home: `scripts/tv.sh remove`. Use this rather than just uninstalling the app.

## Route B: TV without root

1. Create a free account at <https://webostv.developer.lge.com>.
2. On the TV, install the **Developer Mode** app, sign in with that account and turn on **Dev Mode Status**. The TV restarts.
3. Open Developer Mode again and press **Key Server**. A six-character code appears at the bottom.
4. On the computer, register the TV under the name `webos-launcher` (use your own address):

   ```sh
   npx -p @webos-tools/cli ares-setup-device --add webos-launcher -i "host=192.168.1.50" -i "port=9922" -i "username=prisoner"
   npx -p @webos-tools/cli ares-novacom --device webos-launcher --getkey
   ```

   When the second command asks, type the code, minding upper and lower case.
5. Install:

   ```sh
   scripts/tv.sh developer
   ```

   The first time it creates `tv.env` and stops: run the same command again.

Limits of this route: you open it yourself from the app list, the Home button still goes to LG's Home, and you get the starting list of apps (add more under `apps` in `config.js`). Developer Mode **expires**: remember to press **Extend** in the Developer Mode app, or the TV uninstalls WebOS Launcher.

## From the sofa

| Button | What it does |
|---|---|
| Arrows, OK | move and open. The pointer works too |
| 1–9 | open the first nine apps |
| Hold OK on an app | a small menu opens on the tile: move it or hide it. With the menu open, ◀ ▶ move it directly |
| Hold OK on a film | resume it or mark it as watched |
| Hold OK on a channel | hide it |
| Hold OK on anything | the last menu entry switches language |
| Magic Remote wheel | scrolls the row |

After a minute without input only the clock is left on black, moving every minute; after thirty the panel turns off (with root).

## TV channels

With root, and after the TV has scanned its channels, WebOS Launcher shows the first 16. To choose which ones and in what order, list their numbers in `config.js`: `channels: [1, 2, 3, 5, 7]`.

Programme names come from the TV's own guide. After power-on it may be empty until you've watched a channel for a moment; until then you see just the channel. Without root there are no channel cards, but the Live TV tile still works.

Titles from Netflix, Prime Video and the like can't be shown: those apps don't share them with anyone else on the TV.

## Jellyfin

Put its address in `config.js`. "Connect Jellyfin" appears on the TV and gives you a code to approve from your phone (Quick Connect must be on in the server). With [Jellyfin Native](https://github.com/SchulzCode/WebOS-Jellyfin-Native) films resume where you left off; with the official Jellyfin app, it just opens the app.

## If something goes wrong

- **The TV doesn't answer**: is it on? Is the address still the same? It helps to reserve it in the router.
- **The Home button goes to LG's Home**: `scripts/tv.sh status`. If the service is stopped, restart the TV; if it stays stopped, `scripts/tv.sh install`.
- **An app is missing**: hold OK on another app and choose "Show hidden".

## How it's built

The code and its comments are mostly in Italian.

| | |
|---|---|
| `app/src/home/Palette.tsx` | the turning letters (canvas) |
| `app/src/home/Manifesto.tsx`, `stampe.ts` | compositions, palette and colour picking |
| `app/src/home/Cielo.tsx` | night sky and weather |
| `app/src/home/Home.tsx` | the structure of the Home |
| `app/src/App.tsx` | remote, menus, idle screen |
| `app/src/lib/lingua.ts` | all the text, in English and Italian |
| `app/src/dati.ts`, `app/src/lib/` | Jellyfin, channels, apps, inputs, weather |
| `app/service/` | the service on the TV: power-on, Home button, safeguards |
| `scripts/tv.sh` | install and remove |

Vite and Preact, built for Chromium 68 (webOS 5) and later.

## Publishing a version

Update the number in `app/package.json` and `app/public/appinfo.json`, then create a tag such as `v3.1.0`: GitHub builds the `.ipk` and attaches it to the release. That package uses the example settings, without Jellyfin: for your own, build with `scripts/tv.sh`.

The interactive preview goes to GitHub Pages on its own once **GitHub Actions** is selected in Settings, Pages, Source.

## Licence

0BSD. The TV service and the ad blocking are adapted from [WebOS-Minimal-Launcher](https://github.com/SchulzCode/WebOS-Minimal-Launcher) by SchulzCode (0BSD). How to read and open TV channels was learned from [cleanyourtv-WebOS](https://github.com/lasharor/cleanyourtv-WebOS) and [Glasshouse](https://github.com/rorygallagher2024/glasshouse) (MIT). Fonts are under the SIL Open Font License. Weather by [Open-Meteo](https://open-meteo.com) (CC BY 4.0). Unofficial project, not affiliated with LG. Netflix, YouTube and the other names belong to their owners. The films in the images are made up.
