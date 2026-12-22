import {useEffect, useState} from 'preact/hooks';
import {config} from '../lib/config';
import type {Meteo} from '../tipi';

export type Tempo = 'sereno' | 'poco' | 'nuvole' | 'nebbia' | 'pioviggine' | 'pioggia' | 'neve' | 'temporale';
export interface StatoCielo {tempo: Tempo; notte: boolean}

/** Dai codici WMO di Open-Meteo a quello che si disegna. */
export function cheTempo (m: Meteo | null): Tempo {
	const c = m ? m.codice : 0;
	if (c === 0) return 'sereno';
	if (c <= 2) return 'poco';
	if (c === 3) return 'nuvole';
	if (c <= 48) return 'nebbia';
	if (c <= 57) return 'pioviggine';
	if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'neve';
	if (c >= 95) return 'temporale';
	return 'pioggia';
}
const NUBE = 'M0 0a52 52 0 010-104h26a86 86 0 01162-22 62 62 0 01108 22h20a52 52 0 010 104z';

/** Il cielo, tono su tono con la carta: sta dietro alle forme e al testo senza disturbare la lettura. */
export function Cielo ({tempo, notte}: StatoCielo) {
	const aperto = tempo === 'sereno' || tempo === 'poco';
	const nubi: [number, number, number, number][] = tempo === 'sereno' || tempo === 'nebbia' ? [] : tempo === 'poco' ? [[560, 250, 1, .16]]
		: [[-60, 150, 1.25, .13], [420, 120, 1.1, .17], [640, 330, 1.35, .13], [60, 420, 1, .1], [1250, 90, 1.2, .16]];
	return (
		<svg class="cielo" viewBox="0 0 1920 556" width="1920" height="556" aria-hidden>
			{notte && aperto && Array.from({length: 54}, (_, i) => {
				const x = (i * 397 + 60) % 1900, y = (i * 173 + 30) % 540, r = i % 9 === 0 ? 11 : i % 3 ? 2.2 : 3.6;
				return r > 10 ? <path key={i} d={`M${x} ${y - r}q1.500 ${r - 1.5} ${r} ${r}q${1.5 - r} 1.500 ${-r} ${r}q-1.500 ${1.5 - r} ${-r} ${-r}q${r - 1.5}-1.500 ${r} ${-r}z`} fill="#fff" opacity=".6" /> : <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={.2 + (i % 4) * .11} />;
			})}
			{nubi.map(([x, y, k, o], i) => <g key={i} class={config.effects ? 'nube' + (i % 2 ? ' b' : '') : ''} opacity={notte ? o * .5 : o * .8}><path transform={`translate(${x} ${y}) scale(${k})`} d={NUBE} fill="#fff" /></g>)}
		</svg>
	);
}

// --- quello che cade ---
// Ogni strato è un'immagine larga quanto lo schermo, con posizioni a caso: in orizzontale non si ripete mai.
// In verticale si richiude su sé stessa ad altezze e velocità diverse per strato, così l'insieme non torna mai uguale.
const LARGO = 2160;

function dado (seme: number) {
	let s = seme;
	return () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 12), 0x297a2d39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
}
const trama = (h: number, s: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${LARGO}" height="${h}">${s}</svg>`)}")`;
const memo = new Map<string, string>();
const una = (k: string, fai: () => string) => { let v = memo.get(k); if (!v) { if (memo.size > 60) memo.clear(); v = fai(); memo.set(k, v); } return v; };

interface Strato {n: number; h: number; lungo: [number, number]; spesso: [number, number]; forza: [number, number]; s: number}

/** Gocce a coda sottile, ognuna con lunghezza, spessore e forza sue. */
const gocce = (ink: string, t: Strato) => una(ink + JSON.stringify(t), () => {
	const r = dado(t.s), tra = ([a, b]: [number, number], k: number) => a + (b - a) * k;
	let p = '';
	for (let i = 0; i < t.n; i++) {
		const x = r() * LARGO, y = r() * t.h, k = r(), l = tra(t.lungo, k * k), w = tra(t.spesso, r()) / 2, o = tra(t.forza, r());
		const goccia = (yy: number) => `<path d="M${x.toFixed(1)} ${yy.toFixed(1)}l${w} ${(l - w).toFixed(1)}a${w} ${w} 0 01${-2 * w} 0z" opacity="${o.toFixed(2)}"/>`;
		p += goccia(y);
		if (y + l > t.h) p += goccia(y - t.h);   // quella a cavallo del bordo continua dall'altra parte
	}
	return trama(t.h, `<g fill="${ink}">${p}</g>`);
});
const fiocchi = (n: number, h: number, da: number, a: number, s: number) => una(`f${n}-${h}-${s}`, () => {
	const r = dado(s);
	let p = '';
	for (let i = 0; i < n; i++) {
		const k = r(), g = da + (a - da) * k * k, x = r() * LARGO, y = g + r() * (h - 2 * g);
		p += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${g.toFixed(1)}" opacity="${(.45 + r() * .55).toFixed(2)}"/>`;
	}
	return trama(h, `<g fill="#fff">${p}</g>`);
});

/** Uno strato che scende di una sua altezza e ricomincia: un'immagine che scorre, lavora solo la GPU. */
const Cade = ({img, h, sec, da = 0, classe = ''}: {img: string; h: number; sec: number; da?: number; classe?: string}) => (
	<div class={classe}><div class="cade" style={{backgroundImage: img, height: 640 + h, top: -h - 40, ['--h' as string]: `${h}px`, animationDuration: `${sec}s`, animationDelay: `${-da}s`}} /></div>
);

const PIOGGIA: Strato[] = [
	{n: 150, h: 610, lungo: [12, 34], spesso: [1.6, 2.6], forza: [0.16, 0.42], s: 11},
	{n: 72, h: 830, lungo: [30, 78], spesso: [2.4, 3.8], forza: [0.19, 0.56], s: 29},
	{n: 20, h: 970, lungo: [80, 170], spesso: [3.4, 5.4], forza: [0.19, 0.48], s: 53}
];
const TEMPORALE: Strato[] = [
	{n: 190, h: 610, lungo: [16, 46], spesso: [1.6, 2.8], forza: [0.16, 0.42], s: 71},
	{n: 100, h: 830, lungo: [40, 110], spesso: [2.4, 4], forza: [0.19, 0.56], s: 97},
	{n: 32, h: 970, lungo: [110, 230], spesso: [3.6, 6], forza: [0.19, 0.48], s: 131}
];
const PIOVIGGINE: Strato[] = [{n: 110, h: 610, lungo: [8, 20], spesso: [1.4, 2.2], forza: [0.16, 0.42], s: 17}, {n: 34, h: 830, lungo: [16, 34], spesso: [1.8, 2.6], forza: [0.16, 0.39], s: 37}];

function Pioggia ({strati, ink, sec, forte}: {strati: Strato[]; ink: string; sec: number[]; forte?: boolean}) {
	return <div class={'obliqua' + (forte ? ' forte' : '')}>{strati.map((t, i) => <Cade key={i} img={gocce(ink, t)} h={t.h} sec={sec[i]} da={i * .37} />)}</div>;
}

/** Un lampo dietro le nuvole: niente saetta, solo la luce che ne accende i contorni. Quando capita, dove capita. */
const SBUFFI = [[50, 40, 46, .5], [30, 52, 30, .42], [70, 50, 32, .46], [43, 24, 24, .4], [61, 28, 22, .36], [16, 60, 18, .26], [85, 61, 19, .28]]
	.map(([x, y, r, o]) => `radial-gradient(ellipse ${r}% ${r}% at ${x}% ${y}%,rgba(255,255,255,${o}),rgba(255,255,255,${o * .55}) 38%,rgba(255,255,255,${o * .16}) 70%,rgba(255,255,255,0))`).join(',');
function Lampo ({notte}: {notte: boolean}) {
	const [f, setF] = useState<{n: number; x: number; y: number; k: number; gira: number; doppio: boolean} | null>(null);
	useEffect(() => {
		let t = 0, n = 0;
		const scocca = () => {
			setF({n: ++n, x: 520 + Math.random() * 760, y: -260 + Math.random() * 150, k: .8 + Math.random() * .5, gira: Math.random() < .5 ? -1 : 1, doppio: Math.random() < .6});
			t = window.setTimeout(scocca, 5000 + Math.random() * 11_000);
		};
		t = window.setTimeout(scocca, 1500);
		return () => window.clearTimeout(t);
	}, []);
	return f && <div key={f.n} class={'lampo' + (f.doppio ? ' doppio' : '')} style={{opacity: 0}}>
		<div style={{left: f.x, top: f.y, transform: `scale(${f.k * f.gira},${f.k})`, backgroundImage: SBUFFI, opacity: notte ? .62 : .9}} />
	</div>;
}

/** Davanti al manifesto e dietro al testo. */
export function Precipita ({tempo, ink, notte}: {tempo: Tempo; ink: string; notte: boolean}) {
	if (!config.effects) return null;
	const o = notte ? .45 : .6;
	switch (tempo) {
		case 'nuvole': return <div class="precipita"><div class="velo-g" style={{opacity: .4}} /></div>;
		case 'nebbia': return <div class="precipita">{[[70, .1], [170, .17], [262, .12], [352, .2], [446, .26], [512, .32]].map(([y, a], i) => <div key={i} class="banco" style={{top: y, opacity: a * o, animationDuration: `${22 + i * 5}s`, animationDirection: i % 2 ? 'alternate' : 'alternate-reverse'}} />)}</div>;
		case 'pioviggine': return <div class="precipita"><div class="velo-g" style={{opacity: .4}} /><Pioggia strati={PIOVIGGINE} ink={ink} sec={[1.25, 1.3]} /><div class="leggio" /></div>;
		case 'pioggia': return <div class="precipita"><div class="velo-g" style={{opacity: .6}} /><Pioggia strati={PIOGGIA} ink={ink} sec={[.86, .84, .71]} /><div class="leggio" /></div>;
		case 'temporale': return <div class="precipita"><div class="velo-g" /><Lampo notte={notte} /><Pioggia strati={TEMPORALE} ink={ink} sec={[.68, .66, .56]} forte /><div class="leggio" /></div>;
		case 'neve': return (
			<div class="precipita">
				<Cade classe="soffio" img={fiocchi(150, 620, 2, 4.6, 7)} h={620} sec={19} />
				<Cade classe="soffio b" img={fiocchi(80, 840, 3.4, 8.5, 23)} h={840} sec={15} da={4} />
				<Cade classe="soffio c" img={fiocchi(18, 980, 7, 13, 41)} h={980} sec={11} da={7} />
				<div class="leggio" style={{opacity: .82}} />
				{/* bassa sotto alla trama, che arriva fino a 18 px dal bordo; si alza solo a destra */}
				<svg class="coltre" viewBox="0 0 1920 80" width="1920" height="80" aria-hidden><path d="M0 80V71C160 66 320 73 480 71S800 73 930 68C1050 62 1110 40 1230 38S1410 55 1530 47S1710 18 1800 20S1890 32 1920 30V80z" fill={notte ? '#aeb9cf' : '#fffdf8'} /></svg>
			</div>
		);
		default: return null;
	}
}
