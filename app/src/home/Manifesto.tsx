import {useRef} from 'preact/hooks';
import type {Voce} from '../tipi';
import {Icona} from './Icona';
import {Cielo, type StatoCielo} from './Cielo';
import type {Stampa} from './stampe';

/** Le composizioni astratte per app e ingressi. Il centro del disegno è sempre (1470, 290): lì sta il simbolo. */
function Forme ({n, s}: {n: number; s: Stampa}) {
	const {a, b, fondo: ink} = s;
	switch (n % 6) {
		case 0: return <g transform="translate(1470 290)"><clipPath id="raggi"><circle r="540" /></clipPath><g clip-path="url(#raggi)">{Array.from({length: 18}, (_, i) => <path key={i} d="M0 0L-66-760H66z" fill={a} transform={`rotate(${i * 20})`} />)}</g><circle r="196" fill={b} /></g>;
		case 1: return <><path d="M1010 556a460 460 0 01920 0z" fill={a} /><path d="M1140 556a330 330 0 01660 0z" fill={b} /><path d="M1010 0a460 460 0 00920 0z" fill={b} opacity=".001" /><circle cx="1470" cy="290" r="176" fill={ink} /></>;
		case 2: return <>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${980 + i * 170} 556V${470 - i * 86}h170v600z`} fill={i % 2 ? b : a} />)}<circle cx="1470" cy="290" r="178" fill={ink} /></>;
		case 3: return <><circle cx="1470" cy="290" r="430" fill={a} /><circle cx="1470" cy="290" r="342" fill={s.carta} /><circle cx="1470" cy="290" r="256" fill={b} /></>;
		case 4: return <><path d="M960 556L1470-260l510 816z" fill={a} /><path d="M1470-260l510 816h-510z" fill={b} /><circle cx="1470" cy="290" r="170" fill={ink} /></>;
		default: return <>{[0, 1, 2, 3].map((y) => [0, 1, 2, 3, 4].map((x) => {
			const r = (n >> (x + y * 2)) & 3;
			return <path key={x + '-' + y} d="M0 0a190 190 0 01190 190H0z" fill={(x + y) % 2 ? a : b} transform={`translate(${995 + x * 190} ${5 + y * 190 - 95}) rotate(${r * 90} 95 95)`} />;
		}))}<circle cx="1470" cy="290" r="170" fill={ink} /></>;
	}
}
const suInk = (n: number) => [1, 2, 4, 5].includes(n % 6);

const chiaro = (c: string) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 125; };

function Foglio ({v, s, cielo}: {v: Voce; s: Stampa; cielo: StatoCielo}) {
	return (
		<div class="foglio" style={{background: s.carta}}>
			<Cielo {...cielo} />
			{v.immagine ? <>
				<div class="anello uno" style={{background: s.a}} />
				<div class="anello due" style={{background: s.b}} />
				<div class="foto"><div style={{backgroundImage: `url("${v.immagine}")`}} /></div>
			</> : <>
				<svg class="forme" viewBox="0 0 1920 556" width="1920" height="556"><Forme n={v.seme} s={s} /></svg>
				<div class="simbolo" style={{color: suInk(v.seme) ? s.lettera : chiaro(s.b) ? '#1b1a1d' : '#fff1da'}}><Icona v={v} l={190} /></div>
			</>}
		</div>
	);
}

/** Il manifesto nuovo si srotola sopra al vecchio, dalla parte verso cui ti muovi. Solo trasformazioni: lo fa la GPU. */
export function Manifesto ({v, s, verso, cielo}: {v: Voce; s: Stampa; verso: number; cielo: StatoCielo}) {
	const strati = useRef<{sotto: [Voce, Stampa] | null; sopra: [Voce, Stampa]; n: number}>({sotto: null, sopra: [v, s], n: 0});
	const t = strati.current;
	if (t.sopra[0].id !== v.id) { t.sotto = t.sopra; t.n++; }
	t.sopra = [v, s];
	return (
		<div class="manifesto" aria-hidden>
			{t.sotto && <div class="telo" key={t.n - 1}><Foglio v={t.sotto[0]} s={t.sotto[1]} cielo={cielo} /></div>}
			<div class={'telo' + (t.n ? (verso < 0 ? ' sx' : ' dx') : '')} key={t.n}><Foglio v={v} s={s} cielo={cielo} /></div>
		</div>
	);
}
