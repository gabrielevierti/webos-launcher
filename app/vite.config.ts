import {defineConfig, type Plugin} from 'vite';

// Uno <script type="module"> aperto da file:// può essere bloccato dalle TV meno recenti: lo rendo uno script normale.
const scriptNormale: Plugin = {
	name: 'script-normale',
	enforce: 'post',
	transformIndexHtml: (html) => html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin/g, '')
};

export default defineConfig({
	base: './',
	esbuild: {jsx: 'automatic', jsxImportSource: 'preact'},
	plugins: [scriptNormale],
	// webOS 5 monta Chromium 68: niente sintassi più recente nel pacchetto.
	build: {target: 'chrome68', cssTarget: 'chrome68', outDir: 'dist', modulePreload: false, rollupOptions: {output: {format: 'iife'}}}
});
