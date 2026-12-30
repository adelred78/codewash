import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.js'],
        include: ['src/**/*.test.{js,jsx}'],
        coverage: {
            provider: 'v8',
            reporter: ['text'],
            include: ['src/{components,config,services}/**/*.{js,jsx}'],
            // Sous ces seuils, la commande échoue et la CI passe au rouge.
            thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
        },
    },
});
