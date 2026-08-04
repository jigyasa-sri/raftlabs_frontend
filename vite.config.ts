import { fileURLToPath } from 'node:url';
// vitest/config re-exports Vite's defineConfig with the `test` key typed, so one
// config file covers dev, build and tests.
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    port: 5173,
    strictPort: true,
    /**
     * Dev proxy: the browser talks to /api on its own origin, so there is no
     * CORS preflight in development and VITE_API_URL can stay unset locally.
     * In production the app calls the API's real origin directly (see
     * src/lib/apiClient.ts), which is what the CORS allow-list on the server is
     * for.
     */
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      // Socket.IO needs the upgrade passed through.
      '/socket.io': {
        target: 'http://localhost:4000',
        ws: true,
        changeOrigin: true,
      },
    },
  },

  build: {
    outDir: 'dist',
    sourcemap: true,
    // Split the heavy, rarely-changing libraries out of the app chunk so a code
    // change does not invalidate the whole bundle in a user's cache.
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          data: ['@tanstack/react-query', 'axios', 'socket.io-client'],
        },
      },
    },
  },

  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/main.tsx',
        'src/types/**',
        'src/components/ui/**',
      ],
    },
  },
});
