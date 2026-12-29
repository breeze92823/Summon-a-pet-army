import { defineConfig } from 'vite'

// What Bloxity's local platform would tell the page. Injected by the dev server only, so a built
// game never carries an environment: the platform tells it, and production is the fallback.
const LOCAL_ENV = { env: 'local', apiUrl: 'http://localhost:4000', playUrl: process.env.GAME_SERVER || 'http://localhost:2567', portalUrl: 'http://localhost:3000', staticUrl: 'https://static.bloxity.io' }

// Relative asset paths so the zipped dist/ runs from any Bloxity host path.
// es2022 for top-level await in main.js.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2600, // rapier3d-compat inlines its wasm
    rollupOptions: { output: { manualChunks: { rapier: ['@dimforge/rapier3d-compat'], three: ['three'] } } },
  },
  optimizeDeps: { esbuildOptions: { target: 'es2022' }, include: ['@colyseus/sdk'] },
  plugins: [
    {
      name: 'bloxity-local-env',
      apply: 'serve',
      transformIndexHtml: () => [{ tag: 'script', children: `window.BLOXITY_ENV = ${JSON.stringify(LOCAL_ENV)}`, injectTo: 'head-prepend' }],
    },
  ],
})
