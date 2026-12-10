/*
 * Migaja — Desserts Factory
 * Copyright (c) 2026 Angel D. Ortiz. Todos los derechos reservados.
 */
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
