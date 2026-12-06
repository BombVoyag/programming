import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Прокси сохраняет один адрес для интерфейса и API. На сервер запрос уходит без префикса /api.
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), 'API_');

    return {
        plugins: [react()],
        server: {
            port: 3001,
            strictPort: true,
            proxy: {
                '^/api/': {
                    target: env.API_PROXY_TARGET || 'http://127.0.0.1:3000',
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/api/, ''),
                },
            },
        },
        preview: { port: 3001, strictPort: true },
    };
});
