import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {pathToFileURL} from 'url';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode, command}) => {
  // Give the local API the private keys from .env.local (never sent to the browser).
  if (command === 'serve') Object.assign(process.env, {...loadEnv(mode, process.cwd(), ''), ...process.env});
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // Runs the Vercel functions in /api during local development.
        name: 'local-api',
        configureServer(server) {
          server.middlewares.use('/api', async (req, res, next) => {
            const name = (req.url ?? '').split('?')[0].slice(1);
            if (!/^[a-z-]+$/.test(name)) return next();
            try {
              let body = '';
              for await (const chunk of req) body += chunk;
              (req as any).body = body ? JSON.parse(body) : undefined;
              const handler = await import(/* @vite-ignore */ pathToFileURL(path.resolve('api', `${name}.js`)).href);
              await handler.default(req, res);
            } catch (err) {
              console.error('API error:', err);
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'server_error' }));
            }
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
