# WebOS Launcher

A better minimal launcher for LG rooted TVs.

In italiano: un launcher minimale, fatto meglio, per TV LG con root.

[English](README.md) | **Italiano**

Una Home per le TV LG con webOS, senza pubblicità né consigli sponsorizzati. Ogni film e ogni app è un manifesto a colori pieni, con il titolo e l'orologio che girano sulle palette di un tabellone da stazione.

![WebOS Launcher in movimento](docs/launcher.gif)

[Guarda il video completo](docs/launcher.mp4)

| ![Un film](docs/film.jpg) | ![Un'app](docs/app.jpg) |
|---|---|
| Ogni film prende i colori dalla sua locandina. | Ogni app ha una composizione tutta sua. |
| ![Notte e neve](docs/notte.jpg) | ![Senza Jellyfin](docs/canali.jpg) |
| Di notte le lettere si accendono; se nevica, nevica. | Senza Jellyfin la riga è tutta dei canali TV. |

- **Continua a guardare** da Jellyfin, con minuti mancanti, ora di fine e prossima puntata in arrivo. I colori del manifesto si scelgono da soli in base all'immagine.
- **Adesso in TV**: i canali normali con il programma in onda, direttamente nella Home. Con OK ci vai. "TV in diretta" è anche la prima app, sempre presente.
- **Sempre la stessa forma**: manifesto in alto, cose da guardare in mezzo, app e ingressi in basso. Senza film e senza canali, in mezzo ci sono le ultime cose aperte.
- **App e ingressi HDMI**: con il root compaiono da sole, con la loro icona vera. Gli ingressi senza segnale sono spenti.
- **Parte già piena**: ricorda titoli, app e icone, e si aggiorna in silenzio. Se il server è spento restano gli ultimi titoli.
- **Riflette il fuori**: di notte la tavolozza diventa scura, con le lettere accese e un po' di stelle. Nuvole, nebbia, pioggia, temporale e neve entrano nel manifesto. Se la TV fatica, si spengono con `effects: false`.
- **In inglese e in italiano**: parte in inglese. Per passare all'italiano tieni premuto OK su una tessera qualsiasi e scegli "Passa all'italiano", oppure metti `language: 'it'` in `config.js`.
- **Rispetta lo schermo**: da ferma resta solo un orologio che cambia posto ogni minuto.

## Prima di tutto: la TV ha il root?

Per prendere il posto della Home di LG (tasto Home, accensione, elenco delle app installate) serve il **root**. Senza, WebOS Launcher funziona come una normale app da aprire a mano.

1. Sulla TV apri Impostazioni, Assistenza, Informazioni TV. Segna **modello** e **versione del software**.
2. **Spegni gli aggiornamenti automatici** e non aggiornare: gli aggiornamenti di LG chiudono le falle usate per il root.
3. Cerca modello e versione su <https://cani.rootmy.tv>.
   - Se risulta possibile, segui la guida del metodo indicato: <https://www.webosbrew.org/rooting/>. Alla fine avrai l'app **Homebrew Channel**. Vai alla strada A.
   - Se non lo è, usa la strada B e tieni fermi gli aggiornamenti: può uscire un metodo nuovo.

Il root può far decadere la garanzia, e una modifica sbagliata al sistema può rendere la TV inutilizzabile. WebOS Launcher non tocca i file di sistema e si toglie con un comando, ma la scelta è tua.

> Provata finora con una TV simulata, non ancora su una TV vera. Se la installi, racconta com'è andata in una issue, con modello e versione di webOS.

## Che cosa serve sul Mac

- **Node.js** 20 o più recente, da <https://nodejs.org> (prendi la versione LTS).
- Questa cartella. Apri il Terminale, scrivi `cd ` e trascinaci sopra la cartella, poi Invio.
- Mac e TV sulla stessa rete.

## Provarla sul computer

```sh
cd app
npm install
npm run dev
```

Si apre nel browser con dati di esempio. Frecce per muoverti, Invio per aprire (tenuto premuto: menu). Quando hai finito, `cd ..` per tornare alla cartella principale.

## Le tue impostazioni

`npm run dev` crea `app/public/config.js`. Se non l'hai lanciato, copialo tu:

```sh
cp app/config.example.js app/public/config.js
```

Dentro trovi: lingua, luogo per il meteo, indirizzo di Jellyfin, nomi degli HDMI, minuti prima dello schermo di riposo. Il file è escluso da git perché contiene l'indirizzo del tuo server.

## Strada A: TV con root

1. Sulla TV apri **Homebrew Channel**, Impostazioni, attiva **SSH Server** e riavvia la TV.
2. Sul Mac, crea il file con l'indirizzo della TV:

   ```sh
   cp tv.example.env tv.env
   open -e tv.env
   ```

   L'indirizzo lo trovi sulla TV in Impostazioni, Rete, nella connessione che usi.
3. Fai riconoscere il Mac alla TV, una volta sola. Ti chiede se fidarsi (`yes`) e la password, che di fabbrica è `alpine`:

   ```sh
   scripts/tv.sh key
   ```

4. Installa. Se il Mac chiede di accettare connessioni per `node`, consenti: la TV scarica l'app da lì.

   ```sh
   scripts/tv.sh install
   ```

5. Premi Home. Poi spegni e riaccendi, e controlla:

   ```sh
   scripts/tv.sh status
   ```

**Per aggiornare**, dopo una modifica: di nuovo `scripts/tv.sh install`.

**Facoltativo**: `scripts/tv.sh block-ads` blocca i server di pubblicità e telemetria di LG in tutta la TV. Se poi un'app o LG Content Store fa le bizze, il primo sospettato è questo.

**Per togliere tutto** e tornare alla Home di LG: `scripts/tv.sh remove`. Usa questo, invece di disinstallare solo l'app.

## Strada B: TV senza root

1. Crea un account gratuito su <https://webostv.developer.lge.com>.
2. Sulla TV installa l'app **Developer Mode**, accedi con quell'account e attiva **Dev Mode Status**. La TV si riavvia.
3. Riapri Developer Mode e premi **Key Server**. In basso compare un codice di sei caratteri.
4. Sul Mac registra la TV con il nome `webos-launcher` (metti il tuo indirizzo):

   ```sh
   npx -p @webos-tools/cli ares-setup-device --add webos-launcher -i "host=192.168.1.50" -i "port=9922" -i "username=prisoner"
   npx -p @webos-tools/cli ares-novacom --device webos-launcher --getkey
   ```

   Al secondo comando scrivi il codice, rispettando maiuscole e minuscole.
5. Installa:

   ```sh
   scripts/tv.sh developer
   ```

   La prima volta crea `tv.env` e si ferma: rilancia lo stesso comando.

Limiti di questa strada: la apri tu dall'elenco delle app, il tasto Home porta ancora a quella di LG, e l'elenco delle app è quello di partenza (puoi aggiungerne in `config.js`, alla voce `apps`). La Modalità sviluppatore **scade**: ricordati di premere **Extend** nell'app Developer Mode, altrimenti la TV disinstalla WebOS Launcher.

## Dal divano

| Tasto | Che cosa fa |
|---|---|
| Frecce, OK | ti muovi e apri. Vale anche il puntatore |
| 1–9 | aprono le prime nove app |
| OK tenuto premuto su un'app | si apre un piccolo menu sulla tessera: spostala o nascondila. A menu aperto, ◀ ▶ la spostano subito |
| OK tenuto premuto su un film | riprendilo o segnalo come visto |
| OK tenuto premuto su un canale | nascondilo |
| OK tenuto premuto ovunque | in fondo al menu c'è il cambio di lingua |
| Rotella del Magic Remote | scorre la riga |

Dopo un minuto fermo resta solo l'orologio su nero, che cambia posto ogni minuto; dopo trenta il pannello si spegne (con root).

## Canali TV

Con il root, e dopo la sintonizzazione dei canali sulla TV, WebOS Launcher mostra i primi 16. Per scegliere quali e in che ordine, scrivi i numeri in `config.js`: `channels: [1, 2, 3, 5, 7]`.

I nomi dei programmi arrivano dalla guida della TV. Dopo l'accensione può essere vuota finché non hai guardato un canale per un momento; intanto vedi solo il canale. Senza root i riquadri dei canali non ci sono, ma la tessera "TV in diretta" funziona lo stesso.

I titoli di Netflix, Prime Video e simili non si possono mostrare: quelle app non li passano a nessun'altra app della TV.

## Jellyfin

Metti l'indirizzo in `config.js`. Sulla TV compare "Connect Jellyfin" ("Collega Jellyfin" in italiano): ti dà un codice da approvare dal telefono (la connessione rapida va attivata sul server). Con [Jellyfin Native](https://github.com/SchulzCode/WebOS-Jellyfin-Native) i film ripartono dal punto giusto; con l'app Jellyfin ufficiale si apre l'app e basta.

## Se qualcosa non va

- **La TV non risponde**: è accesa? L'indirizzo è ancora quello? Conviene riservarlo nel router.
- **Il tasto Home porta alla Home di LG**: `scripts/tv.sh status`. Se il servizio è fermo, riavvia la TV; se resta fermo, `scripts/tv.sh install`.
- **Un'app non compare**: tieni premuto OK su un'altra app e scegli "Mostra le nascoste".

## Com'è fatta

| | |
|---|---|
| `app/src/home/Palette.tsx` | le lettere che girano (canvas) |
| `app/src/home/Manifesto.tsx`, `stampe.ts` | composizioni, tavolozza e scelta dei colori |
| `app/src/home/Home.tsx` | la struttura della Home |
| `app/src/App.tsx` | telecomando, menu, schermo di riposo |
| `app/src/lib/lingua.ts` | tutti i testi, in inglese e in italiano |
| `app/src/dati.ts`, `app/src/lib/` | Jellyfin, canali, app, ingressi, meteo |
| `app/service/` | il servizio sulla TV: accensione, tasto Home, salvaguardie |
| `scripts/tv.sh` | installazione e rimozione |

Vite e Preact, compilato per Chromium 68 (webOS 5) e successivi.

## Pubblicare una versione

Aggiorna il numero in `app/package.json` e `app/public/appinfo.json`, poi crea un tag come `v3.1.0`: GitHub compila e allega il pacchetto `.ipk` alla release. Quel pacchetto usa le impostazioni di esempio, senza Jellyfin: per le tue compila con `scripts/tv.sh`.

L'anteprima interattiva va su GitHub Pages da sola, dopo aver scelto **GitHub Actions** in Settings, Pages, Source.

## Licenza

0BSD. Il servizio sulla TV e il blocco della pubblicità sono adattati da [WebOS-Minimal-Launcher](https://github.com/SchulzCode/WebOS-Minimal-Launcher) di SchulzCode (0BSD). Come leggere e aprire i canali TV l'ho imparato da [cleanyourtv-WebOS](https://github.com/lasharor/cleanyourtv-WebOS) e [Glasshouse](https://github.com/rorygallagher2024/glasshouse) (MIT). I caratteri sono sotto SIL Open Font License. Meteo di [Open-Meteo](https://open-meteo.com) (CC BY 4.0). Progetto non ufficiale, senza legami con LG. Netflix, YouTube e gli altri nomi appartengono ai rispettivi proprietari. I film nelle immagini sono inventati.
