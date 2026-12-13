import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const SRC = path.resolve(import.meta.dirname, 'src');

// The code imports from src without "./" (import { cn } from 'utils'), as
// Create React App allowed. Only files in src are resolved this way, so a
// package with the same name as a folder here still resolves for packages.
function srcImports(): Plugin {
	const names = new Set(fs.readdirSync(SRC).map((name) => name.replace(/\.(tsx?|jsx?)$/, '')));
	return {
		name: 'src-imports',
		enforce: 'pre',
		async resolveId(source, importer, options) {
			if (!importer || !path.resolve(importer).startsWith(SRC)) return null;
			if (!names.has(source.split('/')[0])) return null;
			return this.resolve(path.join(SRC, source), importer, { ...options, skipSelf: true });
		},
	};
}

export default defineConfig(({ mode }) => {
	// REACT_APP_ variables, read as process.env.REACT_APP_... here and in
	// ejjy-global, as with Create React App
	const env = loadEnv(mode, import.meta.dirname, 'REACT_APP_');
	const define = Object.fromEntries(
		Object.entries(env).map(([key, value]) => [`process.env.${key}`, JSON.stringify(value)]),
	);

	return {
		base: './',
		plugins: [srcImports(), react()],
		define: { ...define, 'process.env.PUBLIC_URL': JSON.stringify('.') },
		resolve: { alias: [{ find: /^~(?=[^/])/, replacement: '' }] }, // Sass imports like '~antd/...'
		server: { port: 3004, strictPort: true },
		build: { outDir: 'build', sourcemap: false, chunkSizeWarningLimit: 6000 },
	};
});
