import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { Buffer } from 'buffer';
import process from 'process';

export default defineConfig({
  plugins: [react()],
  define: {
    global: 'window',
    'process.env': {}, // Polyfill process.env if needed
  },
  resolve: {
    alias: {
      buffer: 'buffer', // Alias Buffer package
      process: 'process/browser', // Alias process package for browser
    },
  },
});
