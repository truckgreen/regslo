import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);
const dataDir = process.env.SHARED_DATA_DIR
  ? path.resolve(process.env.SHARED_DATA_DIR)
  : path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'wrapped.json');
const seedFile = path.join(__dirname, 'seed', 'wrapped.json');
const seedMarker = path.join(dataDir, '.wrapped-seed-v1');

fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(seedMarker) || !fs.existsSync(dataFile)) {
  fs.copyFileSync(seedFile, dataFile);
  fs.writeFileSync(seedMarker, 'Restored from seed/wrapped.json\n', 'utf8');
}
app.use(express.json({ limit: '20mb' }));

app.get('/api/wrapped', (_req, res) => {
  try {
    if (!fs.existsSync(dataFile)) {
      return res.status(404).json({ error: 'No data saved yet' });
    }
    res.setHeader('Cache-Control', 'no-store');
    res.type('application/json').send(fs.readFileSync(dataFile, 'utf8'));
  } catch {
    res.status(500).json({ error: 'Could not read shared data' });
  }
});

app.put('/api/wrapped', (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Invalid data' });
    }
    const json = JSON.stringify(req.body);
    const tempFile = `${dataFile}.${process.pid}.tmp`;
    fs.writeFileSync(tempFile, json, 'utf8');
    fs.renameSync(tempFile, dataFile);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Could not save shared data' });
  }
});

const production = process.env.NODE_ENV === 'production' || process.argv.includes('--production');

if (production) {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(port, '0.0.0.0', () => {
  console.log(`Shared Wrapped app listening on http://localhost:${port}`);
});
