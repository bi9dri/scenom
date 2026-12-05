import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  plugins: [cloudflare(), react(), tailwindcss()],
  test: {
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
  },
});
