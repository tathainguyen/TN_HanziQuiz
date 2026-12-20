import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const isNativeBuild = process.env.BUILD_TARGET === 'native';

export default defineConfig({
  base: isNativeBuild ? './' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
  },
});
