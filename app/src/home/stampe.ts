import {useEffect, useState} from 'preact/hooks';
import {leggi, scrivi} from '../lib/config';
import type {Voce} from '../tipi';

/** Un manifesto: carta, inchiostro, due colori di stampa, e le palette (fondo e lettera). */
export interface Stampa {carta: string; ink: string; a: string; b: string; fondo: string; lettera: string}
const s = (carta: string, ink: string, a: string, b: string): Stampa => ({carta, ink, a, b, fondo: ink, lettera: carta});
// Di notte si rovescia tutto: carta profonda, palette nere e lettere accese.
const n = (carta: string, ink: string, a: string, b: string, lettera: string): Stampa => ({carta, ink, a, b, fondo: '#0b0a10', lettera});
export const STAMPE: Stampa[] = [
	s('#dd3b20', '#fff1da', '#1b1a1d', '#f5b51c'),   // rosso
	s('#f3b01a', '#1b1a1d', '#dd3b20', '#fff1da'),   // ocra
	s('#16479a', '#fff1da', '#f5b51c', '#ff7a90'),   // blu
	s('#f58fa4', '#2a1117', '#16479a', '#fff1da'),   // rosa
	s('#0e6e50', '#fff1da', '#f58fa4', '#f5b51c'),   // verde
	s('#efe2c8', '#1b1a1d', '#dd3b20', '#16479a'),   // carta
	s('#7cc0e0', '#14204c', '#dd3b20', '#fff1da'),   // cielo
	s('#5b2a5e', '#ffe9d6', '#f2703f', '#f58fa4')    // prugna
];

export const NOTTURNE: Stampa[] = [
	n('#471018', '#ffd9cc', '#b53222', '#d98e1f', '#ff6a4d'),
	n('#3f2a08', '#ffe6b0', '#b56a14', '#8c2f1d', '#ffc13d'),
	n('#0b1d4d', '#d3e0ff', '#2f5fc4', '#c9921f', '#7ea8ff'),
	n('#4a1733', '#ffd6e2', '#b8496f', '#2f4a9c', '#ff8fb0'),
	n('#06332a', '#c9f5e0', '#13795a', '#c98a1f', '#4fd6a0'),
	n('#26232b', '#f1e6d2', '#a83a26', '#34549c', '#ffe3b0'),
	n('#0a2f42', '#cdeefa', '#1f7f9e', '#b8452c', '#6fd3f2'),
	n('#2b1238', '#f3dcff', '#7f3f96', '#c25a34', '#d294ff')
];

function tinta (c: string): [number, number] {   // tonalità 0..360, saturazione 0..1
	const n = parseInt(c.slice(1), 16);
	return hs(n >> 16, n >> 8 & 255, n & 255);
}
function hs (r: number, g: number, b: number): [number, number] {
	const M = Math.max(r, g, b), d = M - Math.min(r, g, b);
	if (!d) return [0, 0];
	const h = M === r ? (g - b) / d % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
	return [(h * 60 + 360) % 360, d / M];
}

/** Quanto ogni stampa somiglia ai colori dell'immagine: più alto, meglio sta accanto. */
function voti (url: string): Promise<number[]> {
	return new Promise((si, no) => {
		const i = new Image();
		i.crossOrigin = 'anonymous';
		i.onerror = () => no(new Error('immagine'));
		i.onload = () => {
			const c = document.createElement('canvas');
			c.width = 32; c.height = 18;
			const x = c.getContext('2d')!;
			x.drawImage(i, 0, 0, 32, 18);
			const d = x.getImageData(0, 0, 32, 18).data, v = STAMPE.map(() => 0);
			let grigi = 0;
			for (let k = 0; k < d.length; k += 4) {
				const [h, sat] = hs(d[k], d[k + 1], d[k + 2]), forza = sat * Math.max(d[k], d[k + 1], d[k + 2]) / 255;
				if (forza < .12) { grigi++; continue; }
				STAMPE.forEach((t, j) => {
					const [th, ts] = tinta(t.carta), dist = Math.abs((h - th + 540) % 360 - 180);
					if (ts > .3 && dist < 40) v[j] += forza * (1 - dist / 40);
				});
			}
			v[5] = grigi * .12;   // foto quasi in bianco e nero: carta chiara
			si(v);
		};
		i.src = url.replace(/maxWidth=\d+/, 'maxWidth=64');
	});
}

/** Prova a caricare un'immagine, anche per averla pronta quando servirà. */
const carica = (url: string) => new Promise<boolean>((si) => { const i = new Image(); i.onload = () => si(true); i.onerror = () => si(false); i.src = url; });

/** La stampa di ogni voce. Ogni app ha la sua, ovunque la sposti; i film prendono quella più vicina alla loro immagine. */
export function useStampe (film: Voce[], tinte: Map<string, number>, notte: boolean): {stampa: (v: Voce) => Stampa; rotte: Set<string>} {
	const [colori, setColori] = useState<Record<string, number>>(() => leggi('colori', {}));
	const [rotte, setRotte] = useState<Set<string>>(() => new Set());
	const chiave = film.map((v) => v.id + v.immagine).join();
	useEffect(() => {
		let via = false;
		(async () => {
			const n: Record<string, number> = {}, male = new Set<string>();
			let prima = -1;
			for (const v of film) {
				const p = v.immagine ? await voti(v.immagine).catch(() => null) : null;
				let m = p ? p.reduce((a, x, i) => (i !== prima && x > (a < 0 ? 0 : p[a]) ? i : a), -1) : -1;
				if (m < 0) { m = v.id in colori ? colori[v.id] : v.seme % STAMPE.length; if (m === prima) m = (m + 1) % STAMPE.length; }
				n[v.id] = prima = m;
			}
			if (via) return;
			setColori(n); scrivi('colori', n);
			for (const v of film) if (v.immagine && !(await carica(v.immagine))) male.add(v.id);
			if (!via) setRotte(male);
		})();
		return () => { via = true; };
	}, [chiave]);   // eslint-disable-line react-hooks/exhaustive-deps
	const serie = notte ? NOTTURNE : STAMPE;
	return {rotte, stampa: (v) => serie[(v.tipo === 'riprendi' ? (v.id in colori ? colori[v.id] : v.seme) : v.tipo === 'canali' ? parseInt(v.numero || '', 10) || v.seme : tinte.get(v.di || v.id) || 0) % serie.length]};
}
