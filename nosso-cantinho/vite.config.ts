/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Em desenvolvimento, as chamadas /api vão para o servidor local da Cloudflare (npm run dev:api).
  server: { proxy: { '/api': 'http://127.0.0.1:8789' } },
  test: { include: ['src/**/*.test.ts', 'server/**/*.test.ts'] },
});
