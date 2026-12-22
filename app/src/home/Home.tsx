import {useEffect, useRef, useState} from 'preact/hooks';
import {T, testoMeteo} from '../lib/lingua';
import {useUscita} from '../lib/uscita';
import {daGuardare, eNotte, fine, giorno, hhmm, quandoArriva, saluto, type Arrivo, type Meteo, type Sezione, type Voce} from '../tipi';
import {Precipita, cheTempo} from './Cielo';
import {Icona} from './Icona';
import {Manifesto} from './Manifesto';
import {Palette} from './Palette';
import {useStampe, type Stampa} from './stampe';
import './home.css';

const M = 96, FILM = 320, APP = 192, STACCO = 40;
const RIGA_FILM = 616, RIGA_APP = 926;   // dove cominciano le righe: uguali in home.css
const OROLOGIO = {w: 50, h: 72, col: 5, righe: 1};

export interface Comando {nome: string; spento?: boolean; fai: () => void}
export interface MenuAperto {id: string; i: number; comandi: Comando[]; scegli: (i: number) => void; esegui: (i: number) => void}
interface Riquadro {x: number; y: number; w: number; h: number}

interface Props {
	sezioni: Sezione[]; voce: Voce; ora: Date; meteo: Meteo | null; prossimo: Arrivo | null;
	tinte: Map<string, number>;                    // il colore di ogni app: suo, non del posto che occupa
	parte: string | null; premuta: string | null;
	urto: {verso: number; n: number};              // si è arrivati in fondo alla riga
	menu: MenuAperto | null;
}

/** Il titolo in alto segue la selezione con un attimo di ritardo: scorrendo veloce non si rincorre ogni passaggio. */
function useCalma<V extends {id: string}> (v: V, ms: number): V {
	const [fermo, setFermo] = useState(v);
	useEffect(() => { const t = window.setTimeout(() => setFermo(v), ms); return () => window.clearTimeout(t); }, [v.id]);   // eslint-disable-line react-hooks/exhaustive-deps
	return fermo.id === v.id ? v : fermo;
}
const descrivi = (v: Voce) => v.tipo === 'riprendi' || v.tipo === 'canali' ? v.nota : v.spenta ? T().nessuno : v.tipo === 'ingressi' ? (v.accesa ? T().collegato : T().ingresso) : '';

/** Il fumetto attaccato alla tessera. Segue la tessera quando si sposta, senza riaprirsi. */
function Menu ({m, r, via}: {m: MenuAperto; r: Riquadro; via: boolean}) {
	const w = 400, cx = r.x + r.w / 2, x = Math.max(40, Math.min(1920 - 40 - w, cx - w / 2));
	return (
		<div class={'menu' + (via ? ' via' : '')} key={m.id} style={{width: w, transform: `translate(${x}px,${r.y - 30}px)`, ['--punta' as string]: `${cx - x}px`}}>
			<div class="fumetto">
				{m.comandi.map((c, i) => <button key={c.nome} class={(i === m.i ? 'su' : '') + (c.spento ? ' spento' : '')} onMouseEnter={() => m.scegli(i)} onMouseUp={() => m.esegui(i)}>{c.nome}</button>)}
			</div>
			<i style={{transform: `translateX(${cx - x}px) rotate(45deg)`}} />
		</div>
	);
}

/** L'apertura: la tessera si allarga fino a riempire lo schermo. */
function Apertura ({v, r, s, via}: {v: Voce; r: Riquadro; s: Stampa; via: boolean}) {
	return (
		<div class={'apertura' + (via ? ' via' : '')}>
			<div class="campo" style={{background: s.carta, ['--da' as string]: `translate(${r.x}px,${r.y}px) scale(${r.w / 1920},${r.h / 1080})`}}>
				{v.immagine && <div style={{backgroundImage: `url("${v.immagine}")`}} />}
			</div>
			{!v.immagine && <div class="segno" style={{color: s.ink}}><Icona v={v} l={260} /></div>}
		</div>
	);
}

export function Home ({sezioni, voce, ora, meteo, prossimo, tinte, parte, premuta, urto, menu}: Props) {
	const unisci = (s: Sezione[]) => s.reduce<Voce[]>((a, g) => a.concat(g.voci), []);
	const sopra = sezioni.filter((s) => daGuardare(s.tipo)), gruppi = sezioni.filter((s) => !daGuardare(s.tipo));
	const film = unisci(sopra), altre = unisci(gruppi);
	const notte = eNotte(ora, meteo), tempo = cheTempo(meteo);
	const {stampa, rotte} = useStampe(film.filter((v) => v.tipo === 'riprendi'), tinte, notte);
	const intera = (v: Voce) => (rotte.has(v.id) ? {...v, immagine: undefined} : v);   // locandina che non si carica: composizione astratta
	const eroe = intera(useCalma(voce, 110)), st = stampa(eroe);

	// da che parte ci si è mossi, per srotolare il manifesto nel verso giusto
	const ordine = [...film, ...altre].findIndex((v) => v.id === eroe.id);
	const prima = useRef({id: eroe.id, i: ordine, verso: 1});
	if (prima.current.id !== eroe.id) prima.current = {id: eroe.id, i: ordine, verso: ordine < prima.current.i ? -1 : 1};
	else prima.current.i = ordine;

	const suFilm = daGuardare(voce.tipo);
	/** Mette in fila i gruppi di una riga, con uno stacco e un'etichetta per ognuno. */
	const infila = (g: Sezione[], passo: number) => {
		const posti = new Map<string, number>(), etichette: {nome: string; x: number}[] = [];
		let x = 0;
		g.forEach((s, k) => {
			if (k) x += STACCO;
			etichette.push({nome: s.nome, x});
			s.voci.forEach((v) => { posti.set(v.id, x); x += passo; });
		});
		return {posti, etichette, larga: x};
	};
	const F = infila(sopra, FILM), A = infila(gruppi, APP), largo = 1920 - M * 2;
	// ogni riga scorre solo quando la scelta si avvicina al bordo, e si ferma dov'era quando si passa all'altra
	const scorse = useRef({f: 0, a: 0});
	const segui = (ora: number, x: number, passo: number, vicino: number, larga: number, w: number) =>
		Math.max(0, Math.min(Math.max(x - passo * vicino, Math.min(ora, x - passo)), larga - (passo - w) - largo));
	const quiF = F.posti.get(voce.id), quiA = A.posti.get(voce.id);
	if (quiF !== undefined) scorse.current.f = segui(scorse.current.f, quiF, FILM, 3, F.larga, 296);
	if (quiA !== undefined) scorse.current.a = segui(scorse.current.a, quiA, APP, 7, A.larga, 172);
	scorse.current.f = Math.max(0, Math.min(scorse.current.f, F.larga - 24 - largo));
	const f = fine(eroe, ora), nota = descrivi(eroe);
	const segni = (v: Voce) => (v === voce ? ' su' : '') + (premuta === v.id ? ' premuta' : '') + (v.spenta ? ' spenta' : '');

	// il riquadro della tessera scelta sullo schermo: ci si appoggiano cornice, menu e apertura
	const r: Riquadro = quiF !== undefined ? {x: M + quiF - scorse.current.f, y: RIGA_FILM, w: 296, h: 166} : {x: M + (quiA || 0) - scorse.current.a, y: RIGA_APP, w: 172, h: 122};
	const k = suFilm ? 1.045 : 1.07, cw = (r.w + 24) * k, ch = (r.h + 24) * k;
	const spinta = urto.n ? ` urto-${urto.verso < 0 ? 's' : 'd'}${urto.n % 2}` : '';

	const [menuV, menuVia] = useUscita(menu, 140);
	const [aperta, apertaVia] = useUscita(parte ? voce : null, 320);

	return (
		<div class={'home' + (parte ? ' esce' : '') + (notte ? ' notte' : '') + (menu ? ' col-menu' : '')} style={{['--ink' as string]: st.ink, ['--carta' as string]: st.carta}}>
			<Manifesto v={eroe} s={st} verso={prima.current.verso} cielo={{tempo, notte}} />
			<Precipita tempo={tempo} ink={st.ink} notte={notte} />

			<div class="testa">
				<div><b>{saluto(ora)}</b><span>{giorno(ora)}{meteo && `, ${meteo.gradi}° ${testoMeteo(meteo.codice)}`}</span></div>
				{prossimo && <p class="taglia"><b>{T().arrivo}</b>{quandoArriva(prossimo)}</p>}
			</div>
			<Palette classe="orologio" testo={hhmm(ora)} fondo={st.fondo} ink={st.lettera} misura={OROLOGIO} destra />

			<div class="eroe">
				<Palette testo={eroe.titolo} fondo={st.fondo} ink={st.lettera} />
				<div class="dettagli" key={eroe.id}>
					{(eroe.minuti || nota) && <h3>{eroe.minuti ? <em>{eroe.visto ? T().mancano(eroe.minuti) : T().prossimo}</em> : null}<span class="taglia">{nota}</span></h3>}
					{(eroe.dati || f) && <h4>{[eroe.dati, f && T().finisce(f)].filter(Boolean).join(', ')}</h4>}
					{eroe.trama && <p>{eroe.trama}</p>}
					{eroe.tipo === 'app' && eroe.tasto && <p>{T().premi(eroe.tasto)}</p>}
				</div>
			</div>

			{film.length > 0 && <div class={'riga film' + (suFilm ? ' attiva' : '')}>
				<div class={'spinta' + (suFilm ? spinta : '')}><div class="nastro" style={{transform: `translateX(${-scorse.current.f}px)`}}>
					{F.etichette.map((e) => <h2 key={e.nome} style={{left: e.x}}>{e.nome}</h2>)}
					{film.map(intera).map((v, n) => {
						const c = stampa(v);
						return (
							<div key={v.id} data-id={v.id} class={'film-t' + segni(film[n])} style={{left: F.posti.get(v.id)}}>
								<div class="loc">
									{v.immagine ? <div class="img" style={{backgroundImage: `url("${v.immagine.replace('maxWidth=1600', 'maxWidth=480')}")`}} />
										: <div class="img stampata" style={{background: c.carta, color: c.ink}}><s style={{background: c.a}} /><s style={{background: c.b}} />{v.tipo === 'riprendi' ? <b>{v.titolo}</b> : <em style={{background: c.fondo, color: c.lettera}}><Icona v={v} l={76} /></em>}</div>}
									{v.visto ? <i><u style={{transform: `scaleX(${v.visto})`}} /></i> : null}
								</div>
								<b class="taglia">{v.titolo}</b><small class="taglia">{v.nota || (v.spenta ? T().nessuno : '')}</small>
							</div>
						);
					})}
				</div></div>
			</div>}
			<div class={'riga app' + (suFilm ? '' : ' attiva')}>
				<div class={'spinta' + (suFilm ? '' : spinta)}><div class="nastro" style={{transform: `translateX(${-scorse.current.a}px)`}}>
					{A.etichette.map((e) => <h2 key={e.nome} style={{left: e.x}}>{e.nome}</h2>)}
					{altre.map((v) => {
						const c = stampa(v);
						return (
							<div key={v.id} data-id={v.id} class={'app-t' + segni(v)} style={{transform: `translateX(${A.posti.get(v.id)}px)`}}>
								<div style={{background: c.carta, color: c.ink}}>
									<Icona v={v} l={58} />
									<b class="taglia">{v.titolo}</b>
									{v.accesa && <u style={{background: c.ink}} />}
								</div>
							</div>
						);
					})}
				</div></div>
			</div>

			<div class={'cornice' + (premuta ? ' premuta' : '')} style={{width: cw, height: ch, transform: `translate(${r.x + r.w / 2 - cw / 2}px,${r.y + r.h / 2 - ch / 2}px)`}}><div class={'spinta' + spinta} /></div>
			{menuV && <Menu m={menuV} r={r} via={menuVia} />}
			{aperta && <Apertura v={intera(aperta)} r={r} s={stampa(aperta)} via={apertaVia} />}
		</div>
	);
}
