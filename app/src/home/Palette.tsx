import {useEffect, useRef} from 'preact/hooks';

// Le palette dei tabelloni, disegnate su un canvas: una sola immagine da comporre anche con venti lettere che girano.
interface Faccia {c: string; fondo: string; ink: string}
interface Cella {x: number; y: number; w: number; h: number; giri: (Faccia | null)[]; via: number}
interface Misura {w: number; h: number; col: number; righe: number}

const SPAZIO = 4, GIRO = 74, ULTIMO = 190;
const RULLO = 'ABCDEFGHIKLMNOPRSTUVZ';
const TITOLO: Misura[] = [{w: 104, h: 148, col: 8, righe: 1}, {w: 74, h: 104, col: 11, righe: 2}, {w: 54, h: 68, col: 15, righe: 3}];

/** Va a capo fra le parole; null se con questa misura non ci sta. */
function aCapo (t: string, m: Misura, forza: boolean): string[] | null {
	const r: string[] = [];
	for (let p of t.split(/\s+/).filter(Boolean)) {
		if (p.length > m.col) { if (!forza) return null; p = p.slice(0, m.col - 1) + '.'; }
		const u = r[r.length - 1];
		if (u !== undefined && (u + ' ' + p).length <= m.col) r[r.length - 1] = u + ' ' + p; else r.push(p);
	}
	if (r.length <= m.righe) return r;
	if (!forza) return null;
	const corte = r.slice(0, m.righe), u = corte.length - 1;   // troppo lungo: puntini in fondo
	while (corte[u].length >= m.col && corte[u].includes(' ')) corte[u] = corte[u].slice(0, corte[u].lastIndexOf(' '));
	corte[u] = corte[u].slice(0, m.col - 1) + '…';
	return corte;
}

const facce = new Map<string, HTMLCanvasElement>();
function disegna (f: Faccia, w: number, h: number): HTMLCanvasElement {
	const k = f.c + f.fondo + f.ink + w + 'x' + h;
	let c = facce.get(k);
	if (c) return c;
	if (facce.size > 500) facce.clear();
	c = document.createElement('canvas');
	c.width = w; c.height = h;
	const x = c.getContext('2d')!, r = Math.max(3, Math.round(w * .07)), m = h / 2;
	x.fillStyle = f.fondo;
	x.beginPath(); x.moveTo(r, 0); x.arcTo(w, 0, w, h, r); x.arcTo(w, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, w, 0, r); x.fill();
	x.save(); x.clip();
	const l = x.createLinearGradient(0, m, 0, h);
	l.addColorStop(0, 'rgba(0,0,0,.13)'); l.addColorStop(.35, 'rgba(0,0,0,.03)'); l.addColorStop(1, 'rgba(0,0,0,0)');
	x.fillStyle = l; x.fillRect(0, m, w, m);
	const corpo = Math.round(h * .74);
	x.font = `${corpo}px Dela, sans-serif`; x.textAlign = 'center'; x.fillStyle = f.ink;
	const largo = x.measureText(f.c).width, stringi = Math.min(1, (w - 8) / (largo || 1));
	x.translate(w / 2, m + corpo * .365); x.scale(stringi, 1); x.fillText(f.c, 0, 0);
	x.restore();
	x.fillStyle = 'rgba(0,0,0,.42)'; x.fillRect(0, m - 1, w, 2);
	facce.set(k, c);
	return c;
}

function dipingi (x: CanvasRenderingContext2D, c: Cella, t: number): boolean {
	x.clearRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2);
	const n = c.giri.length - 1, m = c.h / 2;
	let q = t - c.via, i = 0;
	while (i < n && q >= (i === n - 1 ? ULTIMO : GIRO)) { q -= i === n - 1 ? ULTIMO : GIRO; i++; }
	const ora = c.giri[i], poi = i < n ? c.giri[i + 1] : null;
	const sopra = (f: Faccia | null, k = 1) => { if (f) x.drawImage(disegna(f, c.w, c.h), 0, 0, c.w, m, c.x, c.y + m * (1 - k), c.w, m * k); };
	const sotto = (f: Faccia | null, k = 1) => { if (f) x.drawImage(disegna(f, c.w, c.h), 0, m, c.w, m, c.x, c.y + m, c.w, m * k); };
	if (i >= n) { sopra(ora); sotto(ora); return false; }
	let p = Math.max(0, q) / (i === n - 1 ? ULTIMO : GIRO);
	if (i === n - 1) p = p < .62 ? p / .62 * (p / .62) : 1 - Math.sin((p - .62) / .38 * Math.PI) * .09;   // cade e rimbalza appena
	sopra(poi); sotto(ora);
	const ombra = (y: number, h: number, a: number) => { x.fillStyle = `rgba(0,0,0,${a})`; x.fillRect(c.x, y, c.w, h); };
	if (p < .5) { const k = Math.cos(p * Math.PI); sopra(ora, k); if (ora) ombra(c.y + m * (1 - k), m * k, p * .5); }
	else { const k = -Math.cos(p * Math.PI); sotto(poi, k); if (poi) ombra(c.y + m, m * k, (1 - p) * .5); }
	return true;
}
/** La faccia che si vede adesso: da lì riparte chi viene interrotto a metà. */
function visibile (c: Cella, t: number): Faccia | null {
	const n = c.giri.length - 1;
	let q = t - c.via, i = 0;
	while (i < n && q >= GIRO) { q -= GIRO; i++; }
	return c.giri[Math.min(n, i)];
}

interface Props {testo: string; fondo: string; ink: string; misura?: Misura; destra?: boolean; classe?: string}

/** Un testo che gira sulle palette ogni volta che cambia. Senza misura sceglie la più grande che ci sta. */
export function Palette ({testo, fondo, ink, misura, destra, classe}: Props) {
	const el = useRef<HTMLCanvasElement>(null);
	const stato = useRef({celle: new Map<string, Cella>(), raf: 0});
	const T = testo.toUpperCase();
	const prove = misura ? [misura] : TITOLO;
	let m = prove[prove.length - 1], righe: string[] | null = null;
	for (const p of prove) { righe = aCapo(T, p, false); if (righe) { m = p; break; } }
	if (!righe) righe = aCapo(T, m, true) || [];
	const W = misura ? misura.col * (misura.w + SPAZIO) : 15 * (54 + SPAZIO), H = misura ? misura.h : 3 * (68 + SPAZIO);
	const alto = righe.length * (m.h + SPAZIO) - SPAZIO;

	useEffect(() => {
		const s = stato.current, x = el.current!.getContext('2d')!;
		const calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
		const avvia = (salta: boolean) => {
			const t = performance.now(), nuove = new Set<string>();
			righe!.forEach((r, i) => Array.from(r).forEach((c, k) => {
				const id = `${m.w}:${righe!.length - i}:${k}`;
				nuove.add(id);
				const prima = s.celle.get(id), meta: Faccia = {c, fondo, ink}, da = prima ? visibile(prima, t) : null;
				if (!salta && da && da.c === c && da.fondo === fondo && da.ink === ink) { prima!.giri = [meta]; prima!.via = t; return; }
				const giri: (Faccia | null)[] = [da];
				if (salta || calmo) giri.length = 0;
				else for (let g = misura ? 0 : 1 + (k * 7 + i * 3) % 3; g > 0; g--) giri.push({c: RULLO[(k * 5 + g * 7 + c.charCodeAt(0)) % RULLO.length], fondo, ink});
				giri.push(meta);
				s.celle.set(id, {
					x: (destra ? W - r.length * (m.w + SPAZIO) + SPAZIO : 0) + k * (m.w + SPAZIO), y: H - (righe!.length - i) * (m.h + SPAZIO) + SPAZIO,
					w: m.w, h: m.h, giri, via: t + (misura ? k * 40 : k * 20 + i * 50)
				});
			}));
			// le palette che non servono più si chiudono su sé stesse
			s.celle.forEach((c, id) => { if (!nuove.has(id) && c.giri[c.giri.length - 1]) { c.giri = [visibile(c, t), null]; c.via = t - 60; } });
			cancelAnimationFrame(s.raf);
			const passo = () => {
				const ora = performance.now();
				let vive = false;
				// prima quelle che spariscono, poi quelle che restano: le misure diverse si sovrappongono
				s.celle.forEach((c, id) => { if (!c.giri[c.giri.length - 1] && !dipingi(x, c, ora)) { s.celle.delete(id); vive = true; } else if (!c.giri[c.giri.length - 1]) vive = true; });
				s.celle.forEach((c) => { if (c.giri[c.giri.length - 1] && dipingi(x, c, ora)) vive = true; });
				if (vive) s.raf = requestAnimationFrame(passo);
			};
			passo();
		};
		avvia(false);
		let via = false;
		if (document.fonts && !document.fonts.check('40px Dela')) document.fonts.load('40px Dela').then(() => { if (!via) { facce.clear(); avvia(true); } }, () => undefined);
		return () => { via = true; };
	}, [T, fondo, ink]);   // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => () => cancelAnimationFrame(stato.current.raf), []);

	return <div class={'palette ' + (classe || '')} role="img" aria-label={testo} style={{width: W, height: misura ? H : alto}}><canvas ref={el} width={W} height={H} /></div>;
}
