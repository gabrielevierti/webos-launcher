import {T} from './lib/lingua';

export type Tipo = 'riprendi' | 'canali' | 'recenti' | 'app' | 'ingressi';

/** La prossima puntata in arrivo. */
export interface Arrivo {quando: string; titolo: string}
/** Una voce della Home, qualunque cosa sia. */
export interface Voce {
	id: string;
	tipo: Tipo;
	titolo: string;
	nota?: string;       // "S2 E4, La piena", "HDMI 1"
	immagine?: string;   // solo per film e serie
	trama?: string;
	dati?: string;       // "2026, 112 min"
	icona?: string;      // l'icona vera, presa dalla TV
	visto?: number;      // 0..1
	minuti?: number;     // quanti ne mancano
	spenta?: boolean;    // ingresso senza segnale
	accesa?: boolean;    // ingresso con segnale
	tasto?: string;      // cifra del telecomando che la apre
	seme: number;        // numero stabile ricavato dall'id: forme del manifesto
	apri: () => unknown;
	resta?: boolean;     // non lascia la Home
	numero?: string;     // canale TV
	di?: string;         // per le recenti: l'id dell'app vera
}
export interface Sezione {tipo: Tipo; nome: string; voci: Voce[]}
export interface Meteo {gradi: number; codice: number; alba: number; tramonto: number}   // alba/tramonto: minuti da mezzanotte

export function seme (s: string): number {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
	return h >>> 0;
}

/** Le due righe della Home, sempre le stesse: sopra quello che c'è da guardare, sotto le app e gli ingressi. */
export const daGuardare = (t: Tipo) => t !== 'app' && t !== 'ingressi';
export function componiRighe (s: Sezione[]): Voce[][] {
	const prendi = (sopra: boolean) => s.filter((x) => daGuardare(x.tipo) === sopra).reduce<Voce[]>((a, x) => a.concat(x.voci), []);
	return [prendi(true), prendi(false)].filter((r) => r.length);
}
export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const giorno = (d: Date) => d.toLocaleDateString(T().luogo, {weekday: 'long', day: 'numeric', month: 'long'});
/** A che ora finisce se lo fai partire adesso. */
export const fine = (v: Voce, ora: Date) => (v.minuti ? hhmm(new Date(ora.getTime() + v.minuti * 60_000)) : '');
export const saluto = (d: Date) => { const h = d.getHours(); return T().saluti[h < 5 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3]; };
export function eNotte (ora: Date, m: Meteo | null) {
	const t = ora.getHours() * 60 + ora.getMinutes();
	return t < (m ? m.alba : 420) || t > (m ? m.tramonto + 15 : 1200);
}
export function quandoArriva (a: Arrivo): string {
	const d = new Date(a.quando), g = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
	return `${g === 0 ? T().oggi : g === 1 ? T().domani : d.toLocaleDateString(T().luogo, {weekday: 'long', day: 'numeric'})}, ${a.titolo}`;
}
