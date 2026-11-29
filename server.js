import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BLOCKED_FILES = new Set([
  '/server.js',
  '/server.test.js',
  '/core.test.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/vercel.json',
  '/wattpet-app.zip',
]);

export function createApp(rootDir = __dirname) {
  const app = express();

  app.disable('x-powered-by');

  app.use((req, res, next) => {
    const cleanPath = req.path.toLowerCase();
    if (
      BLOCKED_FILES.has(cleanPath) ||
      cleanPath.startsWith('/node_modules') ||
      cleanPath.startsWith('/scripts') ||
      cleanPath.startsWith('/dist') ||
      cleanPath.startsWith('/.')
    ) {
      return res.status(404).send('Not found');
    }
    next();
  });

  app.get(['/wattpet', '/wattpet.html'], (_req, res) => {
    return res.redirect(301, '/');
  });

  app.get('/sw.js', (_req, res) => {
    const primarySw = path.join(rootDir, 'sw.js');
    const fallbackSw = path.join(rootDir, 'sw (2).js');
    const swPath = fs.existsSync(primarySw) ? primarySw : fallbackSw;

    if (!fs.existsSync(swPath)) {
      return res.status(404).send('Service worker not found');
    }

    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    return res.sendFile(swPath);
  });

  app.get('/manifest.webmanifest', (_req, res) => {
    const manifestPath = path.join(rootDir, 'manifest.webmanifest');
    if (!fs.existsSync(manifestPath)) {
      return res.status(404).send('Manifest not found');
    }

    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    return res.sendFile(manifestPath);
  });

  app.use(
    express.static(rootDir, {
      extensions: ['html'],
      index: 'index.html',
      dotfiles: 'ignore',
    }),
  );

  app.get('/', (_req, res) => {
    res.sendFile(path.join(rootDir, 'index.html'));
  });

  return app;
}

const app = createApp();

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';
  app.listen(PORT, HOST, () => {
    console.log(`Eighty static server running at http://${HOST}:${PORT}`);
  });
}

export default app;
