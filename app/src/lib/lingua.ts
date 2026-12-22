import {useEffect, useState} from 'preact/hooks';
import {config, leggi, scrivi} from './config';

export type Lingua = 'en' | 'it';
type Cielo = 'sereno' | 'poco' | 'coperto' | 'nebbia' | 'pioviggine' | 'pioggia' | 'neve' | 'rovesci' | 'temporale';

const en = {
	luogo: 'en-GB',
	saluti: ['Good night', 'Good morning', 'Good afternoon', 'Good evening'],
	continua: 'Continue watching', app: 'Apps', ingressi: 'Inputs', film: 'Movie', canali: 'On TV now', recenti: 'Recently opened', canale: (n: string) => `Channel ${n}`,
	impostazioni: 'Settings', diretta: 'Live TV',
	arrivo: 'Coming up', oggi: 'Today', domani: 'Tomorrow',
	mancano: (n: number) => `${n} min left`, prossimo: 'Next episode', finisce: (h: string) => `ends at ${h}`,
	premi: (n: string) => `Press ${n} on the remote to open it.`,
	collegato: 'Connected', nessuno: 'No signal', ingresso: 'Input',
	collega: 'Connect Jellyfin', collegaNota: 'Pick up films and shows from here',
	collegaPasso: 'On your phone, open Jellyfin, tap your profile, then Quick Connect, and enter this code.',
	nonCollegato: (e: string) => `Jellyfin not connected: ${e}`, rapida: 'turn on Quick Connect on the server', muto: 'the server is not responding', scaduto: 'the code has expired',
	nonApre: (t: string) => `Couldn’t open ${t}`, jfMuto: 'Jellyfin is not responding. Try again shortly.',
	riprendi: 'Resume', visto: 'Mark as watched', fattoVisto: 'Marked as watched',
	sinistra: 'Move left', destra: 'Move right', nascondi: 'Hide', mostra: (n: number) => `Show hidden (${n})`,
	altra: 'Passa all’italiano',
	cielo: {sereno: 'clear', poco: 'partly cloudy', coperto: 'overcast', nebbia: 'fog', pioviggine: 'drizzle', pioggia: 'rain', neve: 'snow', rovesci: 'showers', temporale: 'thunderstorm'} as Record<Cielo, string>
};
const it: typeof en = {
	luogo: 'it-IT',
	saluti: ['Buonanotte', 'Buongiorno', 'Buon pomeriggio', 'Buonasera'],
	continua: 'Continua a guardare', app: 'App', ingressi: 'Ingressi', film: 'Film', canali: 'Adesso in TV', recenti: 'Aperte di recente', canale: (n) => `Canale ${n}`,
	impostazioni: 'Impostazioni', diretta: 'TV in diretta',
	arrivo: 'In arrivo', oggi: 'Oggi', domani: 'Domani',
	mancano: (n) => `Mancano ${n} min`, prossimo: 'Prossimo episodio', finisce: (h) => `finisce alle ${h}`,
	premi: (n) => `Premi ${n} sul telecomando per aprirla al volo.`,
	collegato: 'Collegato', nessuno: 'Nessun segnale', ingresso: 'Ingresso',
	collega: 'Collega Jellyfin', collegaNota: 'Per riprendere film e serie da qui',
	collegaPasso: 'Sul telefono apri Jellyfin, tocca il tuo profilo, poi Connessione rapida, e scrivi questo codice.',
	nonCollegato: (e) => `Jellyfin non collegato: ${e}`, rapida: 'sul server va attivata la connessione rapida', muto: 'il server non risponde', scaduto: 'il codice è scaduto',
	nonApre: (t) => `Non riesco ad aprire ${t}`, jfMuto: 'Jellyfin non risponde. Riprova fra poco.',
	riprendi: 'Riprendi', visto: 'Segna come visto', fattoVisto: 'Segnato come visto',
	sinistra: 'Sposta a sinistra', destra: 'Sposta a destra', nascondi: 'Nascondi', mostra: (n) => `Mostra le nascoste (${n})`,
	altra: 'Switch to English',
	cielo: {sereno: 'sereno', poco: 'poco nuvoloso', coperto: 'coperto', nebbia: 'nebbia', pioviggine: 'pioviggine', pioggia: 'pioggia', neve: 'neve', rovesci: 'rovesci', temporale: 'temporale'}
};
const TESTI = {en, it};

let corrente: Lingua = leggi<Lingua>('lingua', config.language) === 'it' ? 'it' : 'en';
document.documentElement.lang = corrente;
const ascolta = new Set<(l: Lingua) => void>();

/** I testi nella lingua di adesso. */
export const T = () => TESTI[corrente];
export const lingua = () => corrente;
export function cambiaLingua (l: Lingua = corrente === 'en' ? 'it' : 'en') {
	corrente = l; scrivi('lingua', l); document.documentElement.lang = l;
	ascolta.forEach((f) => f(l));
}
/** Ridisegna chi la usa quando la lingua cambia. */
export function useLingua (): Lingua {
	const [l, setL] = useState(corrente);
	useEffect(() => { ascolta.add(setL); return () => { ascolta.delete(setL); }; }, []);
	return l;
}
export function testoMeteo (c: number): string {
	const k: Cielo = c === 0 ? 'sereno' : c <= 2 ? 'poco' : c === 3 ? 'coperto' : c <= 48 ? 'nebbia' : c <= 57 ? 'pioviggine' : c <= 67 ? 'pioggia' : c <= 77 ? 'neve' : c <= 82 ? 'rovesci' : c <= 86 ? 'neve' : 'temporale';
	return T().cielo[k];
}
