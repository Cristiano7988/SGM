import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { initializeTheme } from './hooks/use-appearance';
import { ErrorBoundary } from './components/ErrorBoundary';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

if (import.meta.env.DEV) {
    window.addEventListener("error", (event) => {
        console.group("ERRO GLOBAL JAVASCRIPT");
        console.error("Mensagem:", event.message);
        console.error("Arquivo:", event.filename);
        console.error("Linha:", event.lineno);
        console.error("Coluna:", event.colno);
        console.error("Erro:", event.error);
        console.groupEnd();
    });

    window.addEventListener("unhandledrejection", (event) => {
        console.group("PROMISE NÃO TRATADA");
        console.error("Motivo:", event.reason);
        console.groupEnd();
    });
}

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) => resolvePageComponent(
        `./pages/${name}.tsx`,
        import.meta.glob('./pages/**/*.tsx')
    ),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(<ErrorBoundary>
            <App {...props} />
        </ErrorBoundary>);
    },
    progress: {
        color: '#4B5563',
    },
});

initializeTheme();