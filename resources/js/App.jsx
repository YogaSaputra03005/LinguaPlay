import React from 'react';
import { createRoot } from 'react-dom/client';
import LinguaPlayApp from './LinguaPlayApp';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
}

const container = document.getElementById('app');
if (container) {
    createRoot(container).render(
        <React.StrictMode>
            <LinguaPlayApp />
        </React.StrictMode>
    );
}
