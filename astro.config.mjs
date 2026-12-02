// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  adapter: vercel(),
  vite: {
    plugins: [tailwindcss()],
    // React 19's client entry is CommonJS; list it so dev pre-bundles it with named exports.
    optimizeDeps: { include: ['react', 'react-dom', 'react-dom/client'] },
  },
});
