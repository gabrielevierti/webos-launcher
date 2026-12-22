import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

// L'anteprima da provare nel browser, in un solo file HTML.
export default defineConfig({
	publicDir: false,
	esbuild: {jsx: 'automatic', jsxImportSource: 'preact'},
	plugins: [viteSingleFile()],
	build: {target: 'es2020', outDir: 'dist-prova', assetsInlineLimit: 1e8, rollupOptions: {input: 'prova.html'}}
});
