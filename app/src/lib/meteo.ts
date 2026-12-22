// Meteo da Open-Meteo: gratuito, senza chiave.
import type {Meteo} from '../tipi';
import {config} from './config';

const min = (iso: string) => { const [h, m] = iso.split('T')[1].split(':').map(Number); return h * 60 + m; };

export async function leggiMeteo (): Promise<Meteo> {
	const {lat, lon} = config.place;
	const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`);
	const d = await r.json() as {current: {temperature_2m: number; weather_code: number}; daily: {sunrise: string[]; sunset: string[]}};
	return {
		gradi: Math.round(d.current.temperature_2m), codice: d.current.weather_code,
		alba: min(d.daily.sunrise[0]), tramonto: min(d.daily.sunset[0])
	};
}
