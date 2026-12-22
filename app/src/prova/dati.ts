import type {Prova} from '../dati';
import {T, type Lingua} from '../lib/lingua';
import {seme, type Sezione, type Tipo, type Voce} from '../tipi';
import {SCENE} from './scene';

// Titoli e trame inventati, solo per l'anteprima. L'id non dipende dalla lingua: cambiandola si resta dove si era.
const v = (tipo: Tipo, id: string, titolo: string, x: Partial<Voce> = {}): Voce => ({id: tipo + id, tipo, titolo, seme: seme(id), apri: () => undefined, ...x});

export function sezioni (l: Lingua): Sezione[] {
	const d = (en: string, it: string) => (l === 'it' ? it : en), t = T();
	return [
		{tipo: 'riprendi', nome: t.continua, voci: [
			v('riprendi', 'Il faro di Levante', d('The East Light', 'Il faro di Levante'), {nota: d('S1 E4, The Lamp Goes Out', 'S1 E4, La lanterna spenta'), dati: '2025, 55 min', immagine: SCENE.faro, visto: .62, minuti: 21, trama: d('One night the lighthouse goes dark on its own. The keeper swears he never touched it, and nobody in town believes him.', 'Una notte la luce del faro si spegne da sola. Il guardiano giura di non aver toccato niente, e in paese nessuno vuole credergli.')}),
			v('riprendi', 'Ultima corsa', d('Last Tram', 'Ultima corsa'), {nota: t.film, dati: '1974, 106 min', immagine: SCENE.tram, visto: .3, minuti: 74, trama: d('Milan, the last tram of the night. Six passengers, one driver, and a suitcase that belongs to nobody.', 'Milano, l’ultimo tram della notte. Sei passeggeri, un conducente e una valigia che non è di nessuno.')}),
			v('riprendi', 'Quota tremila', d('Above the Snow', 'Quota tremila'), {nota: d('S2 E1, The Hut', 'S2 E1, Il rifugio'), dati: '2026, 48 min', immagine: SCENE.rifugio, visto: 0, minuti: 48, trama: d('A year later the team is back in the mountains. The snow arrives three days early.', 'La squadra torna in montagna dopo un anno. La neve arriva con tre giorni di anticipo.')}),
			v('riprendi', 'Abisso', d('Fathom', 'Abisso'), {nota: d('S1 E2, Seven Hundred Metres', 'S1 E2, Settecento metri'), dati: '2024, 51 min', immagine: SCENE.abisso, visto: .12, minuti: 45, trama: d('The submersible loses radio contact with the surface. Then someone answers, and it isn’t the ship.', 'Il batiscafo perde il contatto radio con la superficie. Poi qualcuno risponde, ma non è la nave.')}),
			v('riprendi', 'La cupola', d('The Dome', 'La cupola'), {nota: d('S3 E8, Signal', 'S3 E8, Segnale'), dati: '2026, 44 min', immagine: SCENE.osservatorio, visto: .8, minuti: 9, trama: d('A signal reaches the observatory, every night at exactly the same time.', 'All’osservatorio arriva un segnale che si ripete ogni notte alla stessa ora.')}),
			v('riprendi', 'Quell’estate', d('That Summer', 'Quell’estate'), {nota: t.film, dati: '2019, 98 min', immagine: SCENE.estate, visto: .45, minuti: 54, trama: d('Two brothers reopen their grandfather’s beach club, with plenty of enthusiasm and no experience at all.', 'Due fratelli riaprono lo stabilimento balneare del nonno, con molto entusiasmo e nessuna esperienza.')})
		]},
		{tipo: 'canali', nome: t.canali, voci: ([
			['1', 'Rai 1', 'The Baker’s Round', 'Il giro del fornaio', 60, 35], ['2', 'Rai 2', 'Two Left Boots', 'Due stivali sinistri', 45, 12], ['3', 'Rai 3', 'Rivers of Italy', 'Fiumi d’Italia', 90, 61],
			['4', 'Rete 4', 'The Inspector’s Cat', 'Il gatto dell’ispettore', 55, 48], ['5', 'Canale 5', 'Whose Umbrella?', 'Di chi è l’ombrello?', 40, 22], ['6', 'Italia 1', 'Pedal Heroes', 'Eroi a pedali', 25, 9],
			['7', 'La7', 'Half Past News', 'Notizie e mezza', 30, 17], ['8', 'TV8', 'Guess the Sauce', 'Indovina il sugo', 50, 41]
		] as [string, string, string, string, number, number][]).map(([n, nome, en, it, lungo, resta]) => v('canali', nome, nome, {numero: n, nota: d(en, it), minuti: resta, visto: 1 - resta / lungo}))},
		{tipo: 'app', nome: t.app, voci: [v('app', 'TV in diretta', t.diretta), ...['Netflix', 'YouTube', 'Prime Video', 'RaiPlay', 'Disney+', 'Spotify', 'Jellyfin'].map((n) => v('app', n, n)), v('app', 'Browser', 'Browser'), v('app', 'Homebrew', 'Homebrew'), v('app', 'Impostazioni', t.impostazioni)]},
		{tipo: 'ingressi', nome: t.ingressi, voci: [v('ingressi', 'Console', 'Console', {nota: 'HDMI 1', accesa: true}), v('ingressi', 'HDMI 2', 'HDMI 2', {spenta: true}), v('ingressi', 'HDMI 3', 'HDMI 3', {spenta: true})]}
	];
}
export const arrivo = (l: Lingua): Prova['prossimo'] => ({quando: new Date(Date.now() + 86_400_000).toISOString(), titolo: (l === 'it' ? 'La cupola' : 'The Dome') + ' S3 E9'});
export const ORE = [{en: 'Day', it: 'Giorno', h: 13, m: 20}, {en: 'Night', it: 'Notte', h: 22, m: 47}];
export const TEMPI = [{en: 'Clear', it: 'Sereno', codice: 0, gradi: 9}, {en: 'Clouds', it: 'Nuvole', codice: 3, gradi: 8}, {en: 'Fog', it: 'Nebbia', codice: 45, gradi: 4}, {en: 'Rain', it: 'Pioggia', codice: 63, gradi: 7}, {en: 'Storm', it: 'Temporale', codice: 95, gradi: 18}, {en: 'Snow', it: 'Neve', codice: 73, gradi: 0}];
export const meteoDi = (c: typeof TEMPI[number]): Prova['meteo'] => ({gradi: c.gradi, codice: c.codice, alba: 480, tramonto: 1002});
