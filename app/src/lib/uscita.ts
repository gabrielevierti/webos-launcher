import {useEffect, useRef, useState} from 'preact/hooks';

/** Tiene in vita per un attimo quello che sta sparendo, così può uscire con garbo. Restituisce [valore da mostrare, sta uscendo]. */
export function useUscita<V> (v: V | null, ms: number): [V | null, boolean] {
	const ultimo = useRef<V | null>(v), [, ridisegna] = useState(0);
	if (v !== null) ultimo.current = v;
	useEffect(() => {
		if (v !== null || ultimo.current === null) return;
		const t = window.setTimeout(() => { ultimo.current = null; ridisegna((n) => n + 1); }, ms);
		return () => window.clearTimeout(t);
	}, [v === null, ms]);   // eslint-disable-line react-hooks/exhaustive-deps
	return [ultimo.current, v === null && ultimo.current !== null];
}
