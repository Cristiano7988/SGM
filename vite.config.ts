import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    server: {
        host: '0.0.0.0',
        port: 5173,
        origin: 'http://localhost:5173',

        watch: {
            usePolling: true,
            interval: 1000,
        },

        cors: {
            origin: 'http://localhost:8000',
        },
    },
    esbuild: {
        jsx: 'automatic',
    },
    plugins: [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/js/app.tsx',
            ],
            ssr: 'resources/js/ssr.tsx',
            refresh: true,
        }),
        react({
            fastRefresh: false,
            babel: {
                plugins: [],
                parserOpts: {
                    plugins: ['typescript', 'jsx'],
                },
            },
        }),
        tailwindcss(),



    ],
});