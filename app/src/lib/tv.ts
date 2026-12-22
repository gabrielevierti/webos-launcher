// Il ponte verso webOS (luna). Ogni chiamata usa un ponte nuovo; la risposta arriva su onservicecallback.
interface Ponte {onservicecallback: ((m: string) => void) | null; call (uri: string, p: string): void; cancel? (): void}
declare global {interface Window {PalmServiceBridge?: {new (): Ponte}}}

const AIUTO = 'app.weboslauncher.home.service';
export const JF_NATIVE = 'tld.my.jfnative';
export const JF_LG = 'org.jellyfin.webos';
export const suTV = () => typeof window.PalmServiceBridge === 'function';

export function luna<T> (metodo: string, params: object = {}, attesa = 5000): Promise<T> {
	return new Promise((si, no) => {
		if (!window.PalmServiceBridge) { no(new Error('non sono su una TV')); return; }
		const p = new window.PalmServiceBridge();
		const t = window.setTimeout(() => no(new Error(metodo + ': nessuna risposta')), attesa);
		p.onservicecallback = (m) => {
			window.clearTimeout(t);
			try {
				const d = JSON.parse(m) as {returnValue?: boolean; errorText?: string};
				if (d.returnValue === false) no(new Error(d.errorText || metodo)); else si(d as unknown as T);
			} catch (e) { no(e as Error); }
		};
		p.call('luna://' + metodo, JSON.stringify(params));
	});
}

export const lancia = (id: string, params: object = {}) => luna('com.webos.applicationManager/launch', {id, params});
export const spegniPannello = () => luna(AIUTO + '/screenOff');

export interface AppTV {id: string; title: string; system: boolean; visible: boolean}
/** Le app installate. Le conosce solo il servizio con i permessi di root: senza, si rifiuta la promessa. */
export const appInstallate = () => luna<{apps: AppTV[]}>(AIUTO + '/installedApps', {}, 8000).then((r) => r.apps);

/** Jellyfin Native riparte dal punto giusto; l'app ufficiale si apre soltanto. */
export const apriJellyfin = (itemId: string) => luna(AIUTO + '/openItem', {itemId, play: true}, 8000).catch(() => lancia(JF_LG));

export interface Porta {id: string; appId: string; label: string; rinominata: boolean; collegata: boolean}
export function porte (): Promise<Porta[]> {
	return luna<{devices?: {id?: string; appId?: string; label?: string; modified?: boolean; hdmiPlugIn?: boolean}[]}>('com.webos.service.eim/getAllInputStatus')
		.then((r) => (r.devices || []).filter((d) => d.id && d.appId && /^HDMI/.test(d.id)).map((d) => ({
			id: d.id!, appId: d.appId!, label: d.label || d.id!, rinominata: d.modified === true, collegata: d.hdmiPlugIn === true
		})));
}

/** L'icona che l'app ha già sulla TV, come data URI. La legge il servizio: da qui quei file non si vedono. */
export const iconaApp = (id: string) => luna<{icona: string}>(AIUTO + '/icona', {id}, 8000).then((r) => r.icona);

export interface Canale {id: string; n: string; name: string; now: {title: string; text: string; from: number; to: number} | null}
/** I canali della TV con quello che danno adesso. La prima volta l'elenco può metterci parecchi secondi. */
export const canali = (numbers: number[]) => luna<{channels: Canale[]}>(AIUTO + '/canali', {numbers}, 75_000).then((r) => r.channels);
/** Il servizio può essere appena ripartito e non conoscere ancora i canali: in quel caso li legge e riprova. */
export const apriCanale = (id: string) => luna(AIUTO + '/apriCanale', {id}, 8000).catch(() => canali([]).then(() => luna(AIUTO + '/apriCanale', {id}, 8000)));
