import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages sert le site sous /<nom-du-dépôt>/ : on le calcule, rien en dur.
const depot = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = process.env.BASE_PATH ?? (depot ? `/${depot}/` : '/');

export default defineConfig({
  base,
  build: { chunkSizeWarningLimit: 800 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Ta liste PS5',
        short_name: 'Liste PS5',
        description: 'Trie tes jeux PS5, garde ton panier et ton budget sous la main.',
        lang: 'fr',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#07060d',
        theme_color: '#07060d',
        start_url: '.',
        scope: '.',
        // Appui long sur l'icône (Android, PC) ; l'iPhone ne les propose pas
        shortcuts: [
          { name: 'Swipe', url: './#swipe', icons: [{ src: 'icone-192.png', sizes: '192x192' }] },
          { name: 'Panier', url: './#panier', icons: [{ src: 'icone-192.png', sizes: '192x192' }] },
          { name: 'Ma liste', url: './#liste', icons: [{ src: 'icone-192.png', sizes: '192x192' }] },
          { name: 'Actus', url: './#actus', icons: [{ src: 'icone-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        // L'index de recherche (tous les jeux PS4/PS5) est lourd : chargé seulement quand on cherche
        globIgnores: ['**/index-jeux.json'],
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/index-jeux.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'index-jeux', expiration: { maxEntries: 2 } },
          },
          {
            urlPattern: ({ url }) => url.hostname === 'media.rawg.io',
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-rawg',
              expiration: { maxEntries: 1500 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
