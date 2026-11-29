import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

// SINGLE=1 npm run build  → tek dosyalık HTML (önizleme/paylaşım için)
// npm run build            → normal çok dosyalı build (Vercel vb. için)
const single = process.env.SINGLE === '1';
const shim = (f) => fileURLToPath(new URL('./src/shims/' + f, import.meta.url));

export default defineConfig({
  base: '/', // derslab.tech kök dizinde yayınlanıyor; /ders/os/2 gibi derin adresler için mutlak yollar
  plugins: [react(), ...(single ? [viteSingleFile()] : [])],
  resolve: {
    alias: { stream: shim('stream.js'), util: shim('util.js') },
  },
  build: { chunkSizeWarningLimit: 4000 },
});
