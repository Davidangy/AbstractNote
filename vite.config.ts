import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { vaultPlugin } from './vite-plugin-vault.ts';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/AbstractNote/' : '/',
  plugins: [react(), tailwindcss(), vaultPlugin()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
