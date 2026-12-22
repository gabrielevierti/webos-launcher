import {useCallback, useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {config, leggi, scrivi} from './lib/config';
import {NonCollegato, continua, prossimo as leggiProssimo, type Titolo} from './lib/jellyfin';
import {T, useLingua} from './lib/lingua';
import {leggiMeteo} from './lib/meteo';
import {appInstallate, apriJellyfin, iconaApp, lancia, porte, apriCanale, canali as leggiCanali, suTV, type AppTV, type Canale, type Porta} from './lib/tv';
import {seme, type Arrivo, type Meteo, type Sezione, type Voce} from './tipi';

// Nomi e ordine di partenza. Con il servizio installato si vedono solo quelle presenti, più tutte le altre che trova.
const TV = 'com.webos.app.livetv';
const NOTE: [string, string][] = [
	[TV, 'Live TV'],
	['netflix', 'Netflix'], ['youtube.leanback.v4', 'YouTube'], ['amazon', 'Prime Video'], ['com.disney.disneyplus-prod', 'Disney+'],
	['spotify-beehive', 'Spotify'], ['com.apple.appletv', 'Apple TV'], ['tld.my.jfnative', 'Jellyfin'],
	['org.jellyfin.webos', 'Jellyfin'], ['com.webos.app.browser', 'Browser'],
	['org.webosbrew.hbchannel', 'Homebrew'], ['com.palm.app.settings', 'Settings']
];
const SISTEMA = new Set(['com.webos.app.livetv', 'com.webos.app.browser', 'com.palm.app.settings']);
const DI_PARTENZA = new Set([...SISTEMA, 'netflix', 'youtube.leanback.v4', 'amazon']);

/** Dati finti per provare WebOS Launcher fuori dalla TV. */
export interface Prova {sezioni: Sezione[]; meteo: Meteo; prossimo: Arrivo | null}

/** Stato che sopravvive allo spegnimento: la Home compare subito piena, poi si aggiorna. */
function useMemoria<T> (chiave: string, base: T): [T, (v: T) => void] {
	const [v, setV] = useState<T>(() => leggi(chiave, base));
	const testo = useRef('');
	const metti = useCallback((n: T) => {
		const t = JSON.stringify(n);
		if (t === testo.current) return;   // niente di nuovo: non ridisegno
		testo.current = t; setV(n); scrivi(chiave, n);
	}, [chiave]);
	return [v, metti];
}

/** Le icone delle app possono essere enormi: ne tengo una copia a 160 px. */
function riduci (uri: string): Promise<string> {
	return new Promise((si) => {
		const i = new Image();
		i.onload = () => {
			const c = document.createElement('canvas'), k = Math.min(1, 160 / Math.max(i.width, i.height));
			c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
			c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
			try { si(c.toDataURL('image/png')); } catch { si(uri); }
		};
		i.onerror = () => si('');
		i.src = uri;
	});
}

export function useDati (prova: Prova | undefined, collegaJellyfin: () => void) {
	const [titoli, setTitoli] = useMemoria<Titolo[]>('titoli', []);
	const [prossimo, setProssimo] = useMemoria<Arrivo | null>('arrivo', null);
	const [app, setApp] = useMemoria<AppTV[] | null>('app', null);
	const [icone, setIcone] = useMemoria<Record<string, string>>('icone', {});
	const [canali, setCanali] = useMemoria<Canale[]>('canali', []);
	const [recenti, setRecenti] = useMemoria<string[]>('recenti', []);
	const [minuto, setMinuto] = useState(0);
	const [hdmi, setHdmi] = useMemoria<Porta[]>('hdmi', []);
	const lingua = useLingua();
	const [meteo, setMeteo] = useState<Meteo | null>(null);
	const [daCollegare, setDaCollegare] = useState(false);
	const [pronto, setPronto] = useState(!!prova || titoli.length > 0 || canali.length > 0 || (!config.jellyfin && !suTV()));

	const ricarica = useCallback(() => {
		if (prova || document.hidden) return;
		if (suTV()) {
			porte().then(setHdmi).catch(() => { /* tengo l'ultimo stato */ });
			leggiCanali(config.channels).then(setCanali).catch(() => { /* senza root o senza antenna: niente canali */ }).then(() => { if (!config.jellyfin) setPronto(true); });
			appInstallate().then(setApp).catch(() => { /* senza root: elenco di partenza */ });
		}
		if (!config.jellyfin) { setTitoli([]); return; }
		continua().then((t) => { setTitoli(t); setDaCollegare(false); })
			.catch((e) => { if (e instanceof NonCollegato) { setTitoli([]); setDaCollegare(true); } })   // server spento: restano gli ultimi titoli
			.then(() => setPronto(true));
		leggiProssimo().then(setProssimo).catch(() => { /* resta quello di prima */ });
	}, [prova, setTitoli, setProssimo, setApp, setHdmi, setCanali]);

	useEffect(() => {
		if (prova) return;
		const clima = () => { if (!document.hidden) leggiMeteo().then(setMeteo).catch(() => { /* resta quello di prima */ }); };
		const spine = () => { if (suTV() && !document.hidden) porte().then(setHdmi).catch(() => { /* idem */ }); };
		const torna = () => { ricarica(); };
		ricarica(); clima();
		const primo = window.setTimeout(() => setPronto(true), 2500);
		const tele = () => { setMinuto((n) => n + 1); if (suTV() && !document.hidden) leggiCanali(config.channels).then(setCanali).catch(() => { /* idem */ }); };
		const t = [window.setInterval(tele, 60_000), window.setInterval(spine, 10_000), window.setInterval(ricarica, 5 * 60_000), window.setInterval(clima, 20 * 60_000)];
		document.addEventListener('visibilitychange', torna);
		return () => { window.clearTimeout(primo); t.forEach((x) => window.clearInterval(x)); document.removeEventListener('visibilitychange', torna); };
	}, [prova, ricarica, setHdmi, setCanali]);

	// Le icone vere, una alla volta e solo quelle che mancano.
	useEffect(() => {
		if (!app || prova || !suTV()) return;
		let via = false;
		(async () => {
			const tutte: Record<string, string> = {};
			for (const a of app) if (icone[a.id]) tutte[a.id] = icone[a.id];
			for (const a of app) {
				if (tutte[a.id] || (a.system && !SISTEMA.has(a.id))) continue;
				const i = await iconaApp(a.id).then(riduci).catch(() => '');
				if (via) return;
				if (i) { tutte[a.id] = i; setIcone({...tutte}); }
			}
		})();
		return () => { via = true; };
	}, [app]);   // eslint-disable-line react-hooks/exhaustive-deps

	const sezioni = useMemo((): Sezione[] => {
		if (prova) return prova.sezioni;
		const riprendi: Voce[] = titoli.map((t) => ({...t, nota: t.nota || T().film, tipo: 'riprendi', seme: seme(t.id), apri: () => apriJellyfin(t.id)}));
		if (daCollegare) riprendi.push({id: 'collega', tipo: 'riprendi', titolo: T().collega, nota: T().collegaNota, seme: 7, resta: true, apri: collegaJellyfin});

		const nomi = new Map<string, string>([...NOTE, ['com.webos.app.livetv', T().diretta], ['com.palm.app.settings', T().impostazioni], ...Object.entries(config.apps)]);
		let ids: string[];
		if (app) {
			const qui = new Map(app.map((a) => [a.id, a]));
			ids = [...nomi.keys()].filter((i) => i === TV || qui.has(i));   // la TV c'è sempre
			for (const a of app) if (!nomi.has(a.id) && a.visible && !a.system && a.id !== 'app.weboslauncher.home') { nomi.set(a.id, a.title); ids.push(a.id); }
		} else ids = [...NOTE.map((n) => n[0]).filter((i) => DI_PARTENZA.has(i)), ...Object.keys(config.apps)];
		const lista: Voce[] = [...new Set(ids)].map((id) => ({id, tipo: 'app', titolo: nomi.get(id)!, icona: icone[id], seme: seme(id), apri: () => lancia(id)}));

		const p: Porta[] = hdmi.length ? hdmi : [1, 2, 3].map((n) => ({id: 'HDMI_' + n, appId: 'com.webos.app.hdmi' + n, label: '', rinominata: false, collegata: false}));
		const ingressi: Voce[] = p.map((x) => {
			const porta = x.id.replace('_', ' '), nome = x.rinominata ? x.label : config.hdmi[x.id];
			return {id: x.appId, tipo: 'ingressi', titolo: nome || porta, nota: nome ? porta : undefined, seme: seme(x.appId),
				spenta: hdmi.length > 0 && !x.collegata, accesa: x.collegata, apri: () => lancia(x.appId)};
		});
		const adesso = Date.now();
		const tele: Voce[] = canali.map((c) => {
			const p = c.now && c.now.to > adesso ? c.now : null;
			return {id: 'tv:' + c.id, tipo: 'canali', titolo: c.name, numero: c.n, nota: p ? p.title : T().canale(c.n), trama: p ? p.text : undefined, seme: seme(c.id),
				minuti: p ? Math.max(1, Math.round((p.to - adesso) / 60_000)) : undefined, visto: p ? Math.min(1, Math.max(.01, (adesso - p.from) / (p.to - p.from))) : undefined, apri: () => apriCanale(c.id)};
		});
		// Senza film e senza canali la riga non resta vuota: ci vanno le ultime cose aperte, completate con le prime app.
		const tutte = [...lista, ...ingressi];
		const ultime = [...new Set([...recenti, ...lista.map((v) => v.id)])].map((i) => tutte.find((v) => v.id === i)).filter((v): v is Voce => !!v).slice(0, 6)
			.map((v): Voce => ({...v, id: 'ultima:' + v.id, di: v.id, tipo: 'recenti'}));
		return ([
			{tipo: 'riprendi', nome: T().continua, voci: riprendi}, {tipo: 'canali', nome: T().canali, voci: tele},
			{tipo: 'recenti', nome: T().recenti, voci: riprendi.length || tele.length ? [] : ultime}, {tipo: 'app', nome: T().app, voci: lista}, {tipo: 'ingressi', nome: T().ingressi, voci: ingressi}
		] as Sezione[]).filter((s) => s.voci.length);
	}, [prova, titoli, daCollegare, app, icone, hdmi, canali, recenti, minuto, collegaJellyfin, lingua]);

	/** Ricorda cosa si è aperto, per la riga delle recenti. */
	const aperta = useCallback((v: Voce) => {
		if (prova || v.tipo === 'riprendi' || v.tipo === 'canali') return;
		const id = v.di || v.id;
		setRecenti([id, ...recenti.filter((x) => x !== id)].slice(0, 12));
	}, [prova, recenti, setRecenti]);

	return {sezioni, pronto, meteo: prova ? prova.meteo : meteo, prossimo: prova ? prova.prossimo : titoli.length ? prossimo : null, ricarica, aperta};
}
