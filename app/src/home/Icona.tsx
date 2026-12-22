import type {Voce} from '../tipi';

// Simboli pieni, disegnati per i manifesti. Con il root al loro posto c'è l'icona vera dell'app.
const S: Record<string, string> = {
	film: 'M6 9h36v30H6zM11 13v5h5v-5zM11 21.500v5h5v-5zM11 30v5h5v-5zM32 13v5h5v-5zM32 21.500v5h5v-5zM32 30v5h5v-5zM20 13v22h8V13z',
	schermo: 'M5 9h38v25H5zM15 37h18v4H15zM20 15v13l11-6.500z',
	biglietto: 'M5 14h38v7a3.500 3.500 0 000 7v7H5v-7a3.500 3.500 0 000-7zM29 17v4h3v-4zM29 23v4h3v-4zM29 29v4h3v-4z',
	stella: 'M24 4l6 13.200 14.400 1.500-10.800 9.600 3.100 14.200L24 35.200l-12.700 7.300 3.100-14.200L3.600 18.700 18 17.200z',
	nota: 'M17 9l24-5v28a6.500 6.500 0 11-5-6.300V15l-14 3v19a6.500 6.500 0 11-5-6.300z',
	libreria: 'M6 7h9v34H6zM17 14h8v27h-8zM26.500 14.500l7.500-2.300 8.500 26.500-7.500 2.300z',
	antenna: 'M14 3l10 10L34 3l3 3-8 8h14v28H5V14h14l-8-8zM10 19v18h22V19zM35 20v4h4v-4zM35 27v4h4v-4z',
	mondo: 'M22 4.200v17.800H4.200A20 20 0 0122 4.200zM26 4.200A20 20 0 0143.800 22H26zM4.200 26H22v17.800A20 20 0 014.200 26zM26 26h17.800A20 20 0 0126 43.800z',
	chiave: 'M31 4a13 13 0 00-12.300 17.200L4.500 35.400l8 8 14.300-14.200A13 13 0 0043 14l-7.500 7.500-7-2-2-7L34 4.400A13 13 0 0031 4z',
	cursori: 'M5 11h19V6h8v5h11v5H32v5h-8v-5H5zM5 31h7v-5h8v5h23v5H20v5h-8v-5H5z',
	presa: 'M4 13h40v14l-7 8H11l-7-8zM13 19v6h4v-6zM22 19v6h4v-6zM31 19v6h4v-6z',
	riquadri: 'M6 6h16v16H6zM26 6h16v16H26zM6 26h16v16H6zM34 26a8 8 0 100 16 8 8 0 000-16z'
};
const QUALE: [RegExp, string][] = [
	[/netflix|film|movie|plex/i, 'film'], [/youtube|twitch|tube/i, 'schermo'], [/prime|amazon|now|mubi/i, 'biglietto'], [/disney|apple/i, 'stella'],
	[/spotify|music|radio/i, 'nota'], [/jellyfin|kodi|emby|media/i, 'libreria'], [/diretta|live ?tv|rai|mediaset/i, 'antenna'], [/browser|web/i, 'mondo'],
	[/homebrew|hbchannel/i, 'chiave'], [/impostazioni|settings/i, 'cursori']
];
/** Il simbolo di una voce: numero del canale, icona vera dell'app, o disegno. */
export const Icona = ({v, l}: {v: Voce; l: number}) => v.numero
	? <span class="numero" style={{height: l, lineHeight: l + 'px', fontSize: l * (v.numero.length > 2 ? .56 : .84)}}>{v.numero}</span>
	: v.icona
	? <img class="icona vera" src={v.icona} width={l} height={l} alt="" />
	: <svg class="icona" viewBox="0 0 48 48" width={l} height={l} fill="currentColor" fill-rule="evenodd"><path d={S[v.tipo === 'ingressi' || /^ultima:com\.webos\.app\.hdmi/.test(v.id) ? 'presa' : (QUALE.find(([r]) => r.test(v.titolo)) || [0, 'riquadri'])[1]]} /></svg>;
