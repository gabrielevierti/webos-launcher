export interface Config {
	place: {lat: number; lon: number};
	language: 'en' | 'it';
	jellyfin: string;
	hdmi: Record<string, string>;
	apps: Record<string, string>;
	channels: number[];
	idleMinutes: number;
	offMinutes: number;
	effects: boolean;
}
declare global {interface Window {LAUNCHER?: Partial<Config>}}

const c = window.LAUNCHER || {};
export const config: Config = {
	place: c.place || {lat: 45.464, lon: 9.19},
	language: c.language === 'it' ? 'it' : 'en',
	jellyfin: (c.jellyfin || '').replace(/\/+$/, ''),
	hdmi: c.hdmi || {},
	apps: c.apps || {},
	channels: c.channels || [],
	idleMinutes: c.idleMinutes || 1,
	offMinutes: c.offMinutes || 30,
	effects: c.effects !== false
};

export function leggi<T> (k: string, def: T): T {
	try { const v = localStorage.getItem('webos-launcher-' + k); return v === null ? def : JSON.parse(v) as T; } catch { return def; }
}
export function scrivi (k: string, v: unknown) {
	try { localStorage.setItem('webos-launcher-' + k, JSON.stringify(v)); } catch { /* memoria non disponibile */ }
}
