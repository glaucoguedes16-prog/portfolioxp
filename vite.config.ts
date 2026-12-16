import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
  const explicitBase = process.env.VITE_BASE_PATH?.trim();
  const base = explicitBase || '/portfolioxp/';

  return {
    plugins: [react()],
    base,
    build: {
      target: 'es2022',
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      cssCodeSplit: false,
    },
  };
});
