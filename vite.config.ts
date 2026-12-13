import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pageMotion } from './scripts/page-motion.mjs';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react(), pageMotion()],
});
