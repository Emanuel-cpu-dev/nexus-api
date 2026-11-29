import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { existsSync, mkdirSync, readFileSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { Server } from 'socket.io';
import { createRoutes } from './routes.js';
import { setupSocket } from './socket.js';
import { db, now, blobBuffer, fileDataByFilename, migrateUploadsFromDisk } from './db.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const publicUrl = process.env.PUBLIC_URL || `http://localhost:${port}`;
const uploadDir = resolve(process.env.UPLOAD_DIR || './uploads');
const uiDir = resolve(process.env.UI_DIR || './app/dist');
const dataDir = resolve(process.env.DATA_DIR || './data');
const releaseFile = resolve(process.env.RELEASE_FILE || './mobile-release.json');
const uiReleaseFile = resolve(process.env.UI_RELEASE_FILE || './ui-release.json');
mkdirSync(uploadDir, { recursive: true });
migrateUploadsFromDisk(uploadDir);

// Métricas livianas: solo eventos agregados, sin contenido de mensajes ni datos personales.
db.exec(`
  CREATE TABLE IF NOT EXISTS metrics_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    detail TEXT DEFAULT '',
    country TEXT DEFAULT '',
    lang TEXT DEFAULT '',
    ip_hash TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_metrics_created ON metrics_events(created_at);
`);

function logEvent(kind, req, detail = '') {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '')
    .split(',')[0].trim();
  const salt = process.env.METRICS_SALT || 'heph-metrics';
  const ipHash = ip ? createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 16) : '';
  const country = String(req.headers['cf-ipcountry'] || req.headers['x-country-code'] || '').slice(0, 8);
  const lang = String(req.headers['accept-language'] || '').split(',')[0].slice(0, 20);
  try {
    db.prepare(`
      INSERT INTO metrics_events (kind, detail, country, lang, ip_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(String(kind).slice(0, 60), String(detail).slice(0, 120), country, lang, ipHash, now());
  } catch { /* la métrica nunca debe romper la app */ }
}

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '2mb' }));

// Cada visita a una página comercial se cuenta antes de servir el archivo estático.
const landingPages = new Set(['/descargar', '/empresas', '/escuelas', '/enterprise', '/analytics.html']);
app.use((req, _res, next) => {
  if (landingPages.has(req.path)) logEvent(`page:${req.path}`, req);
  next();
});

// Botones de interés: rpc = "quiero ser Fundador por USD 5", etc.
const trackedClicks = new Set(['pro_click', 'play_click', 'apk_click', 'empresa_click', 'escuela_click', 'enterprise_click', 'contacto_click']);
app.post('/api/track', (req, res) => {
  const event = String(req.body?.event || '');
  if (trackedClicks.has(event)) logEvent(event, req, String(req.body?.page || '').slice(0, 80));
  res.status(204).end();
});

// Las imágenes y archivos se sirven desde SQLite, que sobrevive a los deploys de Render.
app.get('/uploads/:filename', (req, res) => {
  const row = fileDataByFilename(req.params.filename);
  const data = blobBuffer(row?.data);
  if (data?.length) {
    res.setHeader('Content-Type', row.mime || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(data);
  }
  return res.sendFile(join(uploadDir, req.params.filename), (error) => {
    if (error && !res.headersSent) res.status(404).end();
  });
});
// El index cambia en cada versión de la interfaz: nunca debe quedar en caché,
// sobre todo en el WebView de Android. Los assets llevan hash en el nombre y
// sí pueden cachearse sin problema.
function sendIndex(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
  return res.sendFile(join(uiDir, 'index.html'));
}
app.use(express.static(uiDir, {
  index: false,
  maxAge: '1y',
  immutable: true,
  setHeaders(res, filePath) {
    // Las vistas de ejemplo se reemplazan en cada rediseño: no deben quedar un año en caché.
    if (filePath.startsWith(join(uiDir, 'screens'))) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
    }
  }
}));
app.get('/', (req, res) => sendIndex(res));

// Páginas comerciales: URLs limpias sin extensión. Se sirven antes del catch-all.
const landingFiles = {
  '/descargar': 'descargar.html',
  '/empresas': 'empresas.html',
  '/escuelas': 'escuelas.html',
  '/enterprise': 'enterprise.html'
};
for (const [path, file] of Object.entries(landingFiles)) {
  app.get(path, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
    return res.sendFile(join(uiDir, file));
  });
}

// APK de Android: se sirve con el MIME correcto para que el celular la descargue
// como aplicación y no como un archivo sin tipo desde WhatsApp.
app.get(['/Nexus.apk', '/apk'], (req, res) => {
  const file = resolve(process.env.APK_PATH || './Nexus.apk');
  if (!existsSync(file)) return res.status(404).send('APK no disponible.');
  logEvent('apk_download', req);
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="Nexus.apk"');
  return res.sendFile(file);
});

app.get('/api/health', (req, res) => res.json({ ok: true, time: now() }));

// Versión de la APK publicada. La app Android la consulta para avisar
// cuando hay una actualización nueva, sin tener que pasar links manualmente.
function readRelease() {
  const fallback = {
    versionCode: 0,
    versionName: '',
    notes: '',
    force: false,
    apkUrl: '/Nexus.apk'
  };
  if (!existsSync(releaseFile)) return fallback;
  try {
    const release = JSON.parse(readFileSync(releaseFile, 'utf8'));
    return {
      ...fallback,
      versionCode: Number(release.versionCode) || 0,
      versionName: String(release.versionName || ''),
      notes: String(release.notes || ''),
      force: Boolean(release.force),
      apkUrl: String(release.apkUrl || '/Nexus.apk')
    };
  } catch (error) {
    return { ...fallback, error: error.message };
  }
}

app.get('/api/app-version', (req, res) => res.json(readRelease()));

// Versión de la interfaz web. Electron abre esta misma UI desde Render, así que
// las mejoras llegan a la PC sin reenviar el .exe; la app avisa y recarga.
function readUiRelease() {
  const fallback = { uiCode: 0, uiVersion: '', notes: '' };
  if (!existsSync(uiReleaseFile)) return fallback;
  try {
    const release = JSON.parse(readFileSync(uiReleaseFile, 'utf8'));
    return {
      ...fallback,
      uiCode: Number(release.uiCode) || 0,
      uiVersion: String(release.uiVersion || ''),
      notes: String(release.notes || '')
    };
  } catch (error) {
    return { ...fallback, error: error.message };
  }
}

app.get('/api/ui-version', (req, res) => res.json(readUiRelease()));

// Panel privado del titular: métricas agregadas para decidir cuándo publicar en Play.
app.get('/api/analytics', (req, res) => {
  const key = process.env.ANALYTICS_KEY;
  if (!key || req.query.key !== key) return res.status(401).json({ error: 'No autorizado.' });
  const days = Math.max(1, Math.min(365, Number(req.query.days) || 30));
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const day = new Date(Date.now() - 86400000).toISOString();
  const week = new Date(Date.now() - 7 * 86400000).toISOString();
  const month = new Date(Date.now() - 30 * 86400000).toISOString();
  const one = (sql, ...args) => db.prepare(sql).get(...args)?.n || 0;
  res.json({
    ok: true,
    periodDays: days,
    generatedAt: now(),
    downloads: {
      total: one("SELECT COUNT(*) n FROM metrics_events WHERE kind='apk_download'"),
      uniqueDevices: one("SELECT COUNT(DISTINCT ip_hash) n FROM metrics_events WHERE kind='apk_download' AND ip_hash<>''"),
      inPeriod: one("SELECT COUNT(*) n FROM metrics_events WHERE kind='apk_download' AND created_at>=?", since),
      byDay: db.prepare("SELECT substr(created_at,1,10) day, COUNT(*) n FROM metrics_events WHERE kind='apk_download' AND created_at>=? GROUP BY day ORDER BY day").all(since),
      byCountry: db.prepare("SELECT country, lang, COUNT(*) n FROM metrics_events WHERE kind='apk_download' AND (country<>'' OR lang<>'') GROUP BY country, lang ORDER BY n DESC LIMIT 12").all()
    },
    interest: {
      proClicks: one("SELECT COUNT(*) n FROM metrics_events WHERE kind='pro_click'"),
      playClicks: one("SELECT COUNT(*) n FROM metrics_events WHERE kind='play_click'"),
      pages: db.prepare("SELECT kind, COUNT(*) n FROM metrics_events WHERE kind LIKE 'page:%' GROUP BY kind ORDER BY n DESC").all()
    },
    users: {
      total: one('SELECT COUNT(*) n FROM users'),
      newInPeriod: one('SELECT COUNT(*) n FROM users WHERE created_at>=?', since),
      dau: one('SELECT COUNT(DISTINCT user_id) n FROM tokens WHERE created_at>=?', day),
      wau: one('SELECT COUNT(DISTINCT user_id) n FROM tokens WHERE created_at>=?', week),
      mau: one('SELECT COUNT(DISTINCT user_id) n FROM tokens WHERE created_at>=?', month)
    },
    activity: {
      messagesTotal: one('SELECT COUNT(*) n FROM messages'),
      messagesInPeriod: one('SELECT COUNT(*) n FROM messages WHERE created_at>=?', since),
      loginsInPeriod: one('SELECT COUNT(*) n FROM tokens WHERE created_at>=?', since)
    },
    recent: db.prepare("SELECT kind, detail, country, lang, ip_hash, created_at FROM metrics_events ORDER BY id DESC LIMIT 25").all()
  });
});

// Copia consistente de SQLite para guardarla fuera de Render (rama "data").
app.get('/api/backup', (req, res) => {
  const key = process.env.BACKUP_KEY;
  if (key && req.query.key !== key) {
    return res.status(401).json({ error: 'No autorizado.' });
  }
  const file = join(dataDir, 'nexus-backup.db');
  try {
    if (existsSync(file)) unlinkSync(file);
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    return res.sendFile(resolve(file), (error) => {
      if (error && !res.headersSent) res.status(500).json({ error: error.message });
      try { if (existsSync(file)) unlinkSync(file); } catch { /* ignorar */ }
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use('/api', createRoutes(io));
setupSocket(io, readRelease());

app.get('*', (req, res) => sendIndex(res));

httpServer.listen(port, '0.0.0.0', () => {
  console.log(`Nexus API lista en http://0.0.0.0:${port} (PUBLIC_URL=${publicUrl})`);
});
