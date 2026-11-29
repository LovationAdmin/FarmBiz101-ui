import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  server: { port: 5173 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'], globIgnores: ['**/*vietnamese*'] },
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'FarmBiz 101',
        short_name: 'FarmBiz',
        description: 'Gérez votre ferme depuis votre téléphone, même sans réseau.',
        theme_color: '#23307A',
        background_color: '#FBF7EE',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        // Android « Share » menu: a mobile money SMS shared to FarmBiz opens /sms.
        share_target: { action: '/sms', method: 'GET', params: { title: 'title', text: 'text' } },
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
