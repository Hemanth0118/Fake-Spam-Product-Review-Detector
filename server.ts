import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createBackendApp } from './backend/api/app';
import { APP_CONFIG } from './backend/utils/config';

async function startServer() {
  const app = createBackendApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(APP_CONFIG.port, '0.0.0.0', () => {
    console.log(`SPAM REVIEW DETECTOR listening on http://0.0.0.0:${APP_CONFIG.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SPAM REVIEW DETECTOR server:', err);
  process.exit(1);
});
