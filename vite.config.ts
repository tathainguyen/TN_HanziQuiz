import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const isNativeBuild = process.env.BUILD_TARGET === 'native';

export default defineConfig({
  base: isNativeBuild ? './' : '/',
  plugins: [
    react(),
    tailwindcss(),
    ...(!isNativeBuild
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg'],
            manifest: {
              name: 'TN HanziQuiz - Học Tiếng Trung & Luyện Viết Chữ Hán',
              short_name: 'HanziQuiz',
              description:
                'Ứng dụng học từ vựng tiếng Trung trắc nghiệm đa chiều, đảo câu thông minh và xem cách viết chữ Hán từng nét.',
              theme_color: '#0284c7',
              background_color: '#f3f7fb',
              display: 'standalone',
              orientation: 'portrait-primary',
              start_url: '/',
              icons: [
                {
                  src: '/icon.svg',
                  sizes: 'any',
                  type: 'image/svg+xml',
                  purpose: 'any maskable',
                },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
              runtimeCaching: [
                {
                  urlPattern: /\/data\/strokes\/.*\.json\.gz$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'hanzi-stroke-buckets-v1',
                    expiration: {
                      maxEntries: 64,
                      maxAgeSeconds: 60 * 60 * 24 * 365,
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
                {
                  urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/hanzi-writer-data.*/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'hanzi-stroke-data',
                    expiration: {
                      maxEntries: 1500,
                      maxAgeSeconds: 60 * 60 * 24 * 365,
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
              ],
            },
          }),
        ]
      : []),
  ],
  server: {
    port: 5173,
    host: true,
  },
});
