import {useCallback, useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {useDati, type Prova} from './dati';
import {config, leggi, scrivi} from './lib/config';
import {collega, segnaVisto} from './lib/jellyfin';
import {T, cambiaLingua, useLingua} from './lib/lingua';
import {spegniPannello, suTV} from './lib/tv';
import {Home, type Comando} from './home/Home';
import {useUscita} from './lib/uscita';
import {Palette} from './home/Palette';
import {componiRighe, daGuardare, giorno, hhmm, type Sezione, type Voce} from './tipi';

const PRESSIONE = 550;   // OK tenuto premuto: menu
const USCITA = 430;      // quanto dura l'apertura prima di lanciare davvero
const PASSO = 65;        // tenendo premuta una freccia, non più veloce di così
const INDIETRO = [461, 27, 8];
type Pannello = null | {tipo: 'menu'; id: string; i: number} | {tipo: 'jellyfin'; codice: string};
interface Ordine {ids: string[]; nascoste: string[]}

function sistema (sezioni: Sezione[], o: Ordine): Sezione[] {
	return sezioni.map((s) => {
		const voci = s.voci.filter((v) => !o.nascoste.includes(v.di || v.id));
		if (s.tipo !== 'app') return {...s, voci};
		const pos = (v: Voce) => { const p = o.ids.indexOf(v.id); return p < 0 ? 1000 + voci.indexOf(v) : p; };
		return {...s, voci: [...voci].sort((a, b) => pos(a) - pos(b)).map((v, i) => (i < 9 ? {...v, tasto: String(i + 1)} : v))};
	}).filter((s) => s.voci.length);
}

export interface PropsApp {prova?: Prova; adesso?: Date}

export function App ({prova, adesso}: PropsApp) {
	useLingua();
	const [ordine, setOrdine] = useState<Ordine>(() => leggi('ordine', {ids: [], nascoste: []}));
	const [vera, setVera] = useState(() => new Date());
	const [fuoco, setFuoco] = useState('');
	const [parte, setParte] = useState<string | null>(null);
	const [pannello, setPannello] = useState<Pannello>(null);
	const [avviso, setAvviso] = useState('');
	const [premuta, setPremuta] = useState<string | null>(null);
	const [urto, setUrto] = useState({verso: 1, n: 0});
	const [riposo, setRiposo] = useState(false);
	const [scarto, setScarto] = useState([0, 0]);
	const palco = useRef<HTMLDivElement>(null);
	const ora = adesso || vera;

	const dici = useCallback((t: string) => setAvviso(t), []);
	useEffect(() => { if (!avviso) return; const t = window.setTimeout(() => setAvviso(''), 3500); return () => window.clearTimeout(t); }, [avviso]);

	const [aggancio, setAggancio] = useState(0);
	const {sezioni: grezze, pronto, meteo, prossimo, ricarica, aperta} = useDati(prova, useCallback(() => setAggancio((n) => n + 1), []));
	const sezioni = useMemo(() => sistema(grezze, ordine), [grezze, ordine]);
	const tinte = useMemo(() => new Map(grezze.filter((s) => !daGuardare(s.tipo)).reduce<Voce[]>((a, s) => a.concat(s.voci), []).map((v, i) => [v.id, i] as [string, number])), [grezze]);
	const righe = useMemo(() => componiRighe(sezioni), [sezioni]);
	const tutte = righe.reduce<Voce[]>((a, r) => a.concat(r), []);
	const voce = tutte.find((v) => v.id === fuoco) || tutte[0];

	// Orologio al cambio del minuto, e un piccolo scarto dell'immagine ogni due minuti e mezzo a protezione dell'OLED.
	useEffect(() => {
		let t = 0;
		const batti = () => { setVera(new Date()); window.clearTimeout(t); t = window.setTimeout(batti, 60_050 - Date.now() % 60_000); };
		batti();
		const j = window.setInterval(() => setScarto([Math.round(Math.random() * 4) - 2, Math.round(Math.random() * 4) - 2]), 150_000);
		const vis = () => { if (!document.hidden) { batti(); setParte(null); } };
		document.addEventListener('visibilitychange', vis);
		return () => { window.clearTimeout(t); window.clearInterval(j); document.removeEventListener('visibilitychange', vis); };
	}, []);

	// Collegamento a Jellyfin.
	useEffect(() => {
		if (!aggancio) return;
		let via = false;
		setPannello({tipo: 'jellyfin', codice: ''});
		collega((codice) => { if (!via) setPannello({tipo: 'jellyfin', codice}); }, () => via)
			.then(() => { if (!via) { setPannello(null); ricarica(); } })
			.catch((e: Error) => { if (!via) { setPannello(null); dici(T().nonCollegato(e.message)); } });
		return () => { via = true; };
	}, [aggancio]);   // eslint-disable-line react-hooks/exhaustive-deps

	const apri = useCallback((v: Voce) => {
		if (parte) return;
		const vai = () => Promise.resolve().then(v.apri).then(() => aperta(v)).catch(() => { setParte(null); dici(T().nonApre(v.titolo)); });
		if (v.resta) { void vai(); return; }
		setParte(v.id);
		window.setTimeout(() => { void vai(); }, USCITA);
		window.setTimeout(() => setParte((p) => (p === v.id ? null : p)), USCITA + 2500);
	}, [parte, dici, aperta]);

	// --- movimento ---
	const memoria = useRef<Record<string, string>>({});
	const muovi = (dx: number, dy: number) => {
		const r = righe.findIndex((x) => x.includes(voce));
		if (r < 0) return;
		const riga = righe[r], c = riga.indexOf(voce);
		if (dx) {
			if (riga[c + dx]) setFuoco(riga[c + dx].id); else setUrto((u) => ({verso: dx, n: u.n + 1}));
			return;
		}
		const nuova = righe[r + dy];
		if (!nuova) return;
		memoria.current[r] = voce.id;
		let meta = nuova.find((v) => v.id === memoria.current[r + dy]) || nuova[0];
		if (!memoria.current[r + dy] && palco.current) {
			const centro = (id: string) => {
				const e = palco.current!.querySelector(`[data-id="${CSS.escape(id)}"]`);
				if (!e) return 1e6;
				const b = e.getBoundingClientRect();
				return b.left + b.width / 2;
			};
			const qui = centro(voce.id);
			meta = nuova.reduce((a, b) => (Math.abs(centro(b.id) - qui) < Math.abs(centro(a.id) - qui) ? b : a));
		}
		setFuoco(meta.id);
	};

	// --- pannelli ---
	const chiudi = () => {
		if (pannello?.tipo === 'jellyfin') setAggancio(0);
		setPannello(null);
	};
	const salva = (o: Ordine) => { setOrdine(o); scrivi('ordine', o); };
	const nelMenu = pannello?.tipo === 'menu' ? tutte.find((v) => v.id === pannello.id) : undefined;
	const lingua = {nome: T().altra, fai: () => { setPannello(null); cambiaLingua(); }};
	const appIds = (sezioni.find((s) => s.tipo === 'app')?.voci || []).map((v) => v.id), posto = nelMenu ? appIds.indexOf(nelMenu.id) : -1;
	const nascoste = ordine.nascoste.length ? [{nome: T().mostra(ordine.nascoste.length), fai: () => { salva({...ordine, nascoste: []}); setPannello(null); }}] : [];
	const comandi: Comando[] = !nelMenu ? [] : nelMenu.tipo === 'ingressi' || nelMenu.tipo === 'recenti' || nelMenu.resta ? [...nascoste, lingua] : nelMenu.tipo === 'canali' ? [
		{nome: T().nascondi, fai: () => {
			const vicini = righe[0], n = vicini.indexOf(nelMenu);
			setFuoco((vicini[n + 1] || vicini[n - 1] || righe[1][0]).id);
			salva({...ordine, nascoste: [...ordine.nascoste, nelMenu.id]}); setPannello(null);
		}},
		...nascoste, lingua
	] : nelMenu.tipo === 'riprendi' ? [
		{nome: T().riprendi, fai: () => { setPannello(null); apri(nelMenu); }},
		{nome: T().visto, fai: () => { setPannello(null); segnaVisto(nelMenu.id).then(() => { dici(T().fattoVisto); ricarica(); }).catch(() => dici(T().jfMuto)); }},
		lingua
	] : [
		{nome: T().sinistra, spento: posto === 0, fai: () => sposta(-1)}, {nome: T().destra, spento: posto === appIds.length - 1, fai: () => sposta(1)},
		{nome: T().nascondi, spento: appIds.length < 2, fai: () => {
			setFuoco(appIds[posto + 1] || appIds[posto - 1]);   // la scelta passa alla vicina
			salva({...ordine, nascoste: [...ordine.nascoste, nelMenu.id]}); setPannello(null);
		}},
		...nascoste,
		lingua
	];
	const esegui = (i: number) => { if (comandi[i] && !comandi[i].spento) comandi[i].fai(); };
	const sposta = (d: number) => {
		if (posto < 0) return;
		const ids = [...appIds], a = posto, b = a + d;
		if (b < 0 || b >= ids.length) { setUrto((u) => ({verso: d, n: u.n + 1})); return; }
		[ids[a], ids[b]] = [ids[b], ids[a]];
		salva({...ordine, ids});
	};

	// --- telecomando e puntatore ---
	const ultimoPasso = useRef(0);
	const premuto = useRef({t: 0, lungo: false});
	const giu = (v: Voce) => {
		if (premuto.current.t) return;
		premuto.current.lungo = false;
		setPremuta(v.id);
		premuto.current.t = window.setTimeout(() => {
			premuto.current.t = 0; premuto.current.lungo = true; setPremuta(null);
			setPannello({tipo: 'menu', id: v.id, i: v.tipo === 'app' && appIds[0] === v.id && appIds.length > 1 ? 1 : 0});   // la prima non può andare a sinistra
		}, PRESSIONE);
	};
	const su = () => { setPremuta(null); if (!premuto.current.t) return false; window.clearTimeout(premuto.current.t); premuto.current.t = 0; return true; };

	const tasto = (e: KeyboardEvent) => {
		const k = e.keyCode, indietro = INDIETRO.includes(k);
		const f = {37: [-1, 0], 39: [1, 0], 38: [0, -1], 40: [0, 1]}[k];
		if (f || k === 13) e.preventDefault();
		if (pannello) {
			if (indietro) { e.preventDefault(); e.stopPropagation(); chiudi(); return; }
			if (e.repeat && k === 13) return;
			if (pannello.tipo === 'menu') {
				if (f && f[1]) setPannello({...pannello, i: Math.max(0, Math.min(comandi.length - 1, pannello.i + f[1]))});
				else if (f && f[0] && nelMenu?.tipo === 'app') {   // le frecce di lato spostano direttamente
					const t = Date.now();
					if (!e.repeat || t - ultimoPasso.current > 150) { ultimoPasso.current = t; sposta(f[0]); }
				}
				else if (k === 13) esegui(pannello.i);
			}
			return;
		}
		if (!voce || parte) return;
		if (f) {
			const t = Date.now();
			if (e.repeat && t - ultimoPasso.current < PASSO) return;
			ultimoPasso.current = t; su(); muovi(f[0], f[1]);
		}
		else if (k === 13) { if (!e.repeat) giu(voce); }
		else if (k >= 49 && k <= 57) {
			const v = tutte.find((x) => x.tasto === String(k - 48));
			if (v) { setFuoco(v.id); apri(v); }
		}
	};
	const tastoSu = (e: KeyboardEvent) => { if (e.keyCode === 13) premuto.current.lungo = false; if (e.keyCode === 13 && su() && !pannello && voce) apri(voce); };
	const ultimo = useRef({x: -99, y: -99});
	const idDi = (e: Event) => { const t = (e.target as Element).closest('[data-id]'); return t && tutte.find((v) => v.id === t.getAttribute('data-id')); };
	// il rilascio che segue una pressione lunga apre il menu: non deve anche sceglierne una voce o chiuderlo
	const dalPuntatore = (fai: () => void) => { if (premuto.current.lungo) premuto.current.lungo = false; else fai(); };
	const puntatore = {
		// Solo un movimento vero sposta la selezione: una riga che scorre sotto al puntatore fermo no.
		onMouseMove: (e: MouseEvent) => {
			if (pannello || Math.abs(e.clientX - ultimo.current.x) + Math.abs(e.clientY - ultimo.current.y) < 6) return;
			ultimo.current = {x: e.clientX, y: e.clientY};
			const v = idDi(e);
			if (v && v !== voce) setFuoco(v.id);
		},
		onMouseDown: (e: MouseEvent) => { const v = idDi(e); if (v && !pannello) { setFuoco(v.id); giu(v); } },
		// la rotella del Magic Remote scorre la riga
		onWheel: (e: WheelEvent) => {
			const t = Date.now();
			if (pannello || parte || t - ultimoPasso.current < 110 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 4) return;
			ultimoPasso.current = t; ultimo.current = {x: e.clientX, y: e.clientY};
			muovi((e.deltaY || e.deltaX) > 0 ? 1 : -1, 0);
		},
		onMouseUp: (e: MouseEvent) => {
			if (pannello?.tipo === 'menu') { if (!(e.target as Element).closest('.menu')) dalPuntatore(chiudi); return; }   // un clic fuori chiude
			const v = idDi(e); if (su() && v && !pannello) apri(v);
		}
	};

	const vivo = useRef({tasto, tastoSu, riposo, prova});
	vivo.current = {tasto, tastoSu, riposo, prova};
	useEffect(() => {
		let ultimaMossa = Date.now(), spento = false;
		const sveglia = () => { ultimaMossa = Date.now(); spento = false; if (!vivo.current.riposo) return false; setRiposo(false); return true; };
		let ingoiato = false;
		const kd = (e: KeyboardEvent) => { if (sveglia()) { ingoiato = true; e.preventDefault(); return; } vivo.current.tasto(e); };
		const ku = (e: KeyboardEvent) => { if (ingoiato) { ingoiato = false; return; } vivo.current.tastoSu(e); };
		const mm = (e: MouseEvent) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) sveglia(); };
		const torna = () => { if (!document.hidden) sveglia(); };
		window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('mousemove', mm); window.addEventListener('mousedown', sveglia);
		document.addEventListener('visibilitychange', torna); document.addEventListener('webOSRelaunch', torna);
		const t = window.setInterval(() => {
			const fermo = (Date.now() - ultimaMossa) / 60_000;
			if (!vivo.current.prova && fermo >= config.idleMinutes) setRiposo(true);
			if (!spento && fermo >= config.offMinutes && suTV() && !document.hidden) { spento = true; spegniPannello().catch(() => { /* senza root resta l'orologio */ }); }
		}, 1000);
		return () => {
			window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mousemove', mm); window.removeEventListener('mousedown', sveglia);
			document.removeEventListener('visibilitychange', torna); document.removeEventListener('webOSRelaunch', torna); window.clearInterval(t);
		};
	}, []);

	const [detto, dettoVia] = useUscita(avviso || null, 260);
	const m = ora.getHours() * 60 + ora.getMinutes();
	return (
		<div class="palco" ref={palco} {...puntatore}>
			<div class={'scena' + (riposo ? ' via' : '')} style={{transform: `translate(${scarto[0]}px,${scarto[1]}px)`}}>
				{voce && pronto ? <Home sezioni={sezioni} voce={voce} ora={ora} meteo={meteo} prossimo={prossimo} tinte={tinte} parte={parte} premuta={premuta} urto={urto}
					menu={nelMenu && pannello?.tipo === 'menu' ? {id: nelMenu.id, i: Math.min(pannello.i, comandi.length - 1), comandi, scegli: (i) => setPannello({...pannello, i}), esegui: (i) => dalPuntatore(() => esegui(i))} : null} /> : null}
			</div>

			{pannello?.tipo === 'jellyfin' && <div class="velo" onMouseUp={() => dalPuntatore(chiudi)} />}
			{pannello?.tipo === 'jellyfin' && (
				<div class="pannello">
					<h2>{T().collega}</h2>
					<p>{T().collegaPasso}</p>
					<Palette testo={pannello.codice || '······'} fondo="#1b1a1d" ink="#fff1da" misura={{w: 86, h: 122, col: 7, righe: 1}} />
				</div>
			)}
			{detto && <div class={'avviso' + (dettoVia ? ' via' : '')}>{detto}</div>}

			<div class={'riposo' + (riposo ? ' su' : '')} style={{transform: `translate(${120 + (m * 337) % 1000}px,${120 + (m * 211) % 620}px)`}}>
				{riposo && <Palette testo={hhmm(ora)} fondo="#17161a" ink="#7d756a" misura={{w: 118, h: 170, col: 5, righe: 1}} />}
				<span>{giorno(ora)}{meteo ? `, ${meteo.gradi}°` : ''}</span>
			</div>
		</div>
	);
}
