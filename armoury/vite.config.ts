import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built app work from any folder or sub-path.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 3001, host: '0.0.0.0' },
});
