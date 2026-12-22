// Jellyfin: accesso con Quick Connect e "continua a guardare". Il token resta solo nella memoria dell'app sulla TV.
import type {Arrivo} from '../tipi';
import {config, leggi, scrivi} from './config';
import {T} from './lingua';

interface Sessione {server: string; token: string; utente: string}
export interface Titolo {id: string; titolo: string; nota: string; trama: string; dati: string; immagine: string; visto: number; minuti: number}
export class NonCollegato extends Error {}

const sessione = () => { const s = leggi<Sessione | null>('jellyfin', null); return s && s.server === config.jellyfin ? s : null; };

function dispositivo () {
	let id = leggi('dispositivo', '');
	if (!id) { id = 'webos-launcher-' + Math.random().toString(36).slice(2); scrivi('dispositivo', id); }
	return id;
}

async function api<T> (via: string, token = '', corpo?: object, metodo = corpo ? 'POST' : 'GET'): Promise<T> {
	const stop = new AbortController();
	const t = window.setTimeout(() => stop.abort(), 10_000);
	try {
		const r = await fetch(config.jellyfin + via, {
			method: metodo, signal: stop.signal, body: corpo && JSON.stringify(corpo),
			headers: {
				Authorization: `MediaBrowser Client="WebOS Launcher", Device="LG TV", DeviceId="${dispositivo()}", Version="1.0.0"` + (token && `, Token="${token}"`),
				...(corpo ? {'Content-Type': 'application/json'} : {})
			}
		});
		if (r.status === 401) throw new NonCollegato();
		if (!r.ok) throw new Error(`Jellyfin: HTTP ${r.status}`);
		const testo = await r.text();
		return (testo ? JSON.parse(testo) : {}) as T;
	} finally { window.clearTimeout(t); }
}

/** Mostra un codice da approvare in un Jellyfin dove sei già dentro. Si risolve quando lo approvi. */
export async function collega (mostra: (codice: string) => void, annullato: () => boolean): Promise<void> {
	const q = await api<{Secret: string; Code: string}>('/QuickConnect/Initiate', '', undefined, 'POST')
		.catch((e) => { throw e instanceof NonCollegato ? new Error(T().rapida) : new Error(T().muto); });
	mostra(q.Code);
	for (let i = 0; i < 100 && !annullato(); i++) {
		await new Promise((r) => window.setTimeout(r, 3000));
		const st = await api<{Authenticated?: boolean}>('/QuickConnect/Connect?secret=' + encodeURIComponent(q.Secret));
		if (!st.Authenticated) continue;
		const a = await api<{AccessToken: string; User: {Id: string}}>('/Users/AuthenticateWithQuickConnect', '', {Secret: q.Secret});
		scrivi('jellyfin', {server: config.jellyfin, token: a.AccessToken, utente: a.User.Id});
		return;
	}
	if (!annullato()) throw new Error(T().scaduto);
}

interface Voce {
	Id: string; Name: string; Type: string; SeriesName?: string; ParentIndexNumber?: number; IndexNumber?: number; ProductionYear?: number;
	RunTimeTicks?: number; ImageTags?: Record<string, string>; BackdropImageTags?: string[]; ParentBackdropItemId?: string;
	Overview?: string; PremiereDate?: string;
	UserData?: {PlayedPercentage?: number};
}

export async function continua (): Promise<Titolo[]> {
	const s = sessione();
	if (!s) throw new NonCollegato();
	const q = `userId=${s.utente}&limit=8&fields=Overview&enableImageTypes=Primary,Backdrop,Thumb&imageTypeLimit=1`;
	try {
		const [ripresi, prossimi] = await Promise.all([
			api<{Items: Voce[]}>(`/UserItems/Resume?${q}&mediaTypes=Video`, s.token)
				.catch((e) => { if (e instanceof NonCollegato) throw e; return api<{Items: Voce[]}>(`/Users/${s.utente}/Items/Resume?${q}&mediaTypes=Video`, s.token); }),
			api<{Items: Voce[]}>(`/Shows/NextUp?${q}&enableResumable=false`, s.token)
		]);
		const visti = new Set<string>();
		return [...ripresi.Items, ...prossimi.Items].filter((v) => !visti.has(v.Id) && visti.add(v.Id)).slice(0, 8).map((v) => {
			const foto = (id: string, tipo: string) => `${s.server}/Items/${id}/Images/${tipo}?maxWidth=1600&quality=75`;
			const ep = v.Type === 'Episode', visto = (v.UserData?.PlayedPercentage || 0) / 100;
			return {
				id: v.Id,
				titolo: ep ? v.SeriesName || v.Name : v.Name,
				nota: ep ? `S${v.ParentIndexNumber ?? '?'} E${v.IndexNumber ?? '?'}, ${v.Name}` : '',
				trama: (v.Overview || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
				dati: [v.ProductionYear, v.RunTimeTicks && `${Math.round(v.RunTimeTicks / 600_000_000)} min`].filter(Boolean).join(', '),
				immagine: v.BackdropImageTags?.length ? foto(v.Id, 'Backdrop') : v.ParentBackdropItemId ? foto(v.ParentBackdropItemId, 'Backdrop')
					: v.ImageTags?.Primary ? foto(v.Id, 'Primary') : '',
				visto,
				minuti: Math.round((v.RunTimeTicks || 0) / 600_000_000 * (1 - visto))
			};
		});
	} catch (e) { if (e instanceof NonCollegato) scrivi('jellyfin', null); throw e; }
}

/** La prossima puntata delle serie che hai. */
export async function prossimo (): Promise<Arrivo | null> {
	const s = sessione();
	if (!s) return null;
	const v = (await api<{Items: Voce[]}>(`/Shows/Upcoming?userId=${s.utente}&limit=1`, s.token)).Items[0];
	if (!v || !v.PremiereDate) return null;
	return {quando: v.PremiereDate, titolo: (v.SeriesName || v.Name) + (v.IndexNumber ? ` S${v.ParentIndexNumber ?? '?'} E${v.IndexNumber}` : '')};
}

export async function segnaVisto (id: string): Promise<void> {
	const s = sessione();
	if (!s) throw new NonCollegato();
	await api(`/UserPlayedItems/${id}?userId=${s.utente}`, s.token, undefined, 'POST').catch(() => api(`/Users/${s.utente}/PlayedItems/${id}`, s.token, undefined, 'POST'));
}
