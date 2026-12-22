import {render} from 'preact';
import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {App} from '../App';
import '../base.css';
import type {Prova} from '../dati';
import {cambiaLingua, useLingua} from '../lib/lingua';
import {ORE, TEMPI, arrivo, meteoDi, sezioni} from './dati';
import './prova.css';

const premi = (keyCode: number, tipo: string) => {
	const e = new KeyboardEvent(tipo, {bubbles: true, cancelable: true});
	Object.defineProperty(e, 'keyCode', {value: keyCode});
	window.dispatchEvent(e);
};
const TASTI = [{k: 38, n: ['Up', 'Su'], c: 'su'}, {k: 37, n: ['Left', 'Sinistra'], c: 'sx'}, {k: 13, n: ['OK', 'OK'], c: 'ok'}, {k: 39, n: ['Right', 'Destra'], c: 'dx'}, {k: 40, n: ['Down', 'Giù'], c: 'giu'}, {k: 461, n: ['Back', 'Indietro'], c: 'ind'}];

function Pagina () {
	const l = useLingua(), d = (en: string, it: string) => (l === 'it' ? it : en);
	const [o, setO] = useState(0), [w, setW] = useState(0), [film, setFilm] = useState(true), [scala, setScala] = useState(.2);
	const tv = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const misura = () => setScala(tv.current!.clientWidth / 1920), ro = new ResizeObserver(misura);
		ro.observe(tv.current!); misura();
		return () => ro.disconnect();
	}, []);
	const prova = useMemo((): Prova => ({meteo: meteoDi(TEMPI[w]), prossimo: film ? arrivo(l) : null, sezioni: sezioni(l).filter((s) => film || s.tipo !== 'riprendi')}), [w, film, l]);
	const parti = useRef(Date.now());
	const [, batti] = useState(0);
	useEffect(() => { const t = window.setInterval(() => batti((n) => n + 1), 10_000); return () => window.clearInterval(t); }, []);
	const minuti = Math.floor((Date.now() - parti.current) / 60_000);   // l'orologio della prova cammina davvero
	const adesso = useMemo(() => { const d = new Date(); d.setHours(ORE[o].h, ORE[o].m + minuti, 0, 0); return d; }, [o, minuti]);
	return (
		<main>
			<div class="tv"><div ref={tv} class="schermo"><div style={{transform: `scale(${scala})`, transformOrigin: '0 0', width: 1920, height: 1080}}>
				<App prova={prova} adesso={adesso} />
			</div></div></div>
			<div class="sotto">
				<section>
					<h1>WebOS Launcher</h1>
					<p>{d('A better minimal launcher for LG rooted TVs.', 'Un launcher minimale, fatto meglio, per TV LG con root.')}</p>
					<div class="scelte">{ORE.map((x, i) => <button key={x.en} aria-pressed={i === o} onClick={() => setO(i)}>{x[l]}</button>)}</div>
					<div class="scelte">{TEMPI.map((x, i) => <button key={x.en} aria-pressed={i === w} onClick={() => setW(i)}>{x[l]}</button>)}</div>
					<div class="scelte"><button aria-pressed={film} onClick={() => setFilm(true)}>{d('With Jellyfin', 'Con Jellyfin')}</button><button aria-pressed={!film} onClick={() => setFilm(false)}>{d('Without Jellyfin', 'Senza Jellyfin')}</button></div>
					<div class="scelte"><button aria-pressed={l === 'en'} onClick={() => cambiaLingua('en')}>English</button><button aria-pressed={l === 'it'} onClick={() => cambiaLingua('it')}>Italiano</button></div>
				</section>
				<div class="telecomando">{TASTI.map((t) => (
					<button key={t.k} class={t.c} aria-label={d(t.n[0], t.n[1])} onPointerDown={() => premi(t.k, 'keydown')} onPointerUp={() => premi(t.k, 'keyup')} onPointerLeave={() => premi(t.k, 'keyup')} onContextMenu={(e) => e.preventDefault()}>
						{t.k === 13 ? 'OK' : <svg viewBox="0 0 24 24" width="26" height="26"><path d={t.k === 461 ? 'M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-3' : 'M5 16l7-8 7 8'} fill="none" stroke="currentColor" stroke-width="2.600" /></svg>}
					</button>))}
				</div>
				<small>{d('Films and data are made up; on the TV, apps show their real icon. Hold OK for the menu. On a computer: arrows, Enter, Esc.', 'Film e dati sono inventati; sulla TV le app mostrano la loro icona vera. Tieni premuto OK per il menu. Da computer: frecce, Invio, Esc.')}</small>
			</div>
		</main>
	);
}
render(<Pagina />, document.getElementById('app')!);
