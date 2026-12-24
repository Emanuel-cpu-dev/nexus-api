import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import compression from 'compression';
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createRoutes } from './routes.js';
import { setupSocket } from './socket.js';
import { connectRedis } from './redis.js';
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

// ── Ancho de banda ──────────────────────────────────────────────────────────
// Cuántos bytes salen realmente por respuesta, agregado por día, por tipo y por
// ruta. No guarda IP, usuario ni contenido: solo día, ruta, bytes y cantidad.
// Sirve para saber QUÉ consume los GB que factura el hosting.
db.exec(`
  CREATE TABLE IF NOT EXISTS bandwidth_daily (
    day TEXT NOT NULL,
    bucket TEXT NOT NULL,
    bytes INTEGER NOT NULL DEFAULT 0,
    requests INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, bucket)
  );
  CREATE TABLE IF NOT EXISTS bandwidth_paths (
    day TEXT NOT NULL,
    path TEXT NOT NULL,
    bytes INTEGER NOT NULL DEFAULT 0,
    requests INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, path)
  );
  CREATE INDEX IF NOT EXISTS idx_bw_daily_day ON bandwidth_daily(day);
`);

function bandwidthBucket(pathname) {
  const p = String(pathname || '/').toLowerCase();
  if (p === '/nexus.apk' || p === '/apk') return 'apk';
  if (p.startsWith('/uploads/')) return 'archivos';
  if (p.startsWith('/api/analytics')) return 'panel';
  if (p.startsWith('/api/')) return 'api';
  if (p.startsWith('/assets/') || p.startsWith('/screens/')) return 'interfaz';
  if (/\.(?:js|mjs|css|map|woff2?|ttf|otf|png|jpe?g|webp|avif|gif|svg|ico)$/.test(p)) return 'interfaz';
  if (/\.(?:mp3|mp4|webm|m4a|wav|ogg|mov)$/.test(p)) return 'multimedia';
  if (p === '/' || p.endsWith('.html')) return 'paginas';
  if (['/descargar', '/empresas', '/escuelas', '/enterprise'].includes(p)) return 'paginas';
  return 'otros';
}

const bwDays = new Map();
const bwPaths = new Map();
let bwLastPrune = 0;

function bwRecord(pathname, bytes) {
  if (!(bytes > 0)) return;
  const day = new Date().toISOString().slice(0, 10);
  const bucket = bandwidthBucket(pathname);
  const dk = `${day}\u0000${bucket}`;
  const dv = bwDays.get(dk) || { bytes: 0, requests: 0 };
  dv.bytes += bytes;
  dv.requests += 1;
  bwDays.set(dk, dv);

  const cleanPath = String(pathname || '/').slice(0, 120);
  if (cleanPath !== '/api/analytics') {
    const pk = `${day}\u0000${cleanPath}`;
    const pv = bwPaths.get(pk) || { bytes: 0, requests: 0 };
    pv.bytes += bytes;
    pv.requests += 1;
    bwPaths.set(pk, pv);
  }
}

const bwUpsertDaily = db.prepare(`
  INSERT INTO bandwidth_daily (day, bucket, bytes, requests) VALUES (?, ?, ?, ?)
  ON CONFLICT(day, bucket) DO UPDATE SET bytes = bytes + excluded.bytes, requests = requests + excluded.requests
`);
const bwUpsertPath = db.prepare(`
  INSERT INTO bandwidth_paths (day, path, bytes, requests) VALUES (?, ?, ?, ?)
  ON CONFLICT(day, path) DO UPDATE SET bytes = bytes + excluded.bytes, requests = requests + excluded.requests
`);

// Se acumula en memoria y se vuelca cada 20 s para no escribir en disco por request.
function flushBandwidth() {
  if (!bwDays.size && !bwPaths.size) return;
  try {
    db.exec('BEGIN');
    for (const [k, v] of bwDays) {
      const [day, bucket] = k.split('\u0000');
      bwUpsertDaily.run(day, bucket, v.bytes, v.requests);
    }
    for (const [k, v] of bwPaths) {
      const [day, path] = k.split('\u0000');
      bwUpsertPath.run(day, path, v.bytes, v.requests);
    }
    db.exec('COMMIT');
    bwDays.clear();
    bwPaths.clear();
  } catch {
    try { db.exec('ROLLBACK'); bwDays.clear(); bwPaths.clear(); } catch { /* nada */ }
  }
  if (Date.now() - bwLastPrune > 3600000) {
    bwLastPrune = Date.now();
    const cutoff = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
    try {
      db.prepare('DELETE FROM bandwidth_daily WHERE day < ?').run(cutoff);
      db.prepare('DELETE FROM bandwidth_paths WHERE day < ?').run(cutoff);
    } catch { /* nada */ }
  }
}
setInterval(flushBandwidth, 20000).unref();
process.on('exit', flushBandwidth);

function bwChunkSize(chunk) {
  if (!chunk) return 0;
  if (typeof chunk === 'string') return Buffer.byteLength(chunk);
  if (Buffer.isBuffer(chunk)) return chunk.length;
  if (chunk instanceof Uint8Array) return chunk.byteLength;
  return 0;
}

app.use((req, res, next) => {
  const pathname = String(req.path || '/');
  let bytes = 0;
  let done = false;
  const write = res.write.bind(res);
  const end = res.end.bind(res);
  res.write = function (chunk, ...rest) {
    bytes += bwChunkSize(chunk);
    return write(chunk, ...rest);
  };
  res.end = function (chunk, ...rest) {
    if (typeof chunk !== 'function') bytes += bwChunkSize(chunk);
    return end(chunk, ...rest);
  };
  const finish = () => {
    if (done) return;
    done = true;
    bwRecord(pathname, bytes);
  };
  res.once('finish', finish);
  res.once('close', finish);
  next();
});

// Va después del medidor: así el panel mide lo que realmente sale hacia Render
// (comprimido) y no el tamaño sin comprimir. Ahorra GB en HTML, JS, CSS y JSON.
app.use(compression());

// Cada visita a una página comercial se cuenta antes de servir el archivo estático.
const landingPages = new Set(['/descargar', '/empresas', '/escuelas', '/enterprise', '/analytics.html']);
app.use((req, _res, next) => {
  if (landingPages.has(req.path)) logEvent(`page:${req.path}`, req);
  next();
});

// Botones de interés: apoyo, descarga, contacto, etc.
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
  const indexPath = join(uiDir, 'index.html');
  try {
    let html = readFileSync(indexPath, 'utf8');
    if (!html.includes('black-river-d13b.ema-maggio-mdm.workers.dev/api/track')) {
      const beacon = '<script>(function(){try{var PROJECT=\'heph\';var p=new URLSearchParams(location.search),s=p.get(\'sid\'),ep=\'https://black-river-d13b.ema-maggio-mdm.workers.dev/api/track\';var cached=\'\',lastExit=0;function resolveUser(){try{return localStorage.getItem(\'nexus_user\')||\'\';}catch(e){return \'\';}}function hit(ev,extra,user){var q=new URLSearchParams({project:PROJECT,event:ev,path:location.pathname,extra:extra||(\'from=\'+(p.get(\'from\')||\'directo\'))});if(s)q.set(\'sid\',s);var u=user||cached||\'\';if(u)q.set(\'user\',String(u).slice(0,120));new Image().src=ep+\'?\'+q.toString();}function exitOnce(){var now=Date.now();if(now-lastExit<2000)return;lastExit=now;cached=resolveUser()||cached;hit(\'exit\');}function start(u){cached=u||\'\';hit(\'pageview\');document.addEventListener(\'click\',function(e){var a=e.target&&e.target.closest?e.target.closest(\'[data-track-click]\'):null;if(a)hit(\'click\',a.getAttribute(\'data-track-click\'));},true);window.addEventListener(\'pagehide\',function(){if(resolveUser())exitOnce();});}window.__smditTrack=function(ev,extra){if(ev===\'exit\'){exitOnce();return;}cached=resolveUser()||cached;hit(ev,extra);};var rm=localStorage.removeItem.bind(localStorage);localStorage.removeItem=function(k){if(k===\'nexus_token\')exitOnce();return rm(k);};var t=\'\';try{t=localStorage.getItem(\'nexus_token\')||\'\';}catch(e){}if(!t){start(resolveUser());}else{fetch(\'/api/bootstrap\',{headers:{Authorization:\'Bearer \'+t}}).then(function(r){return r.json();}).then(function(d){start((d&&d.user&&(d.user.displayName||d.user.username))||resolveUser());}).catch(function(){start(resolveUser());});}}catch(e){}})();</script>
';
      if (html.includes('</body>')) html = html.replace('</body>', beacon + '</body>');
      else html += beacon;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (error) {
    return res.sendFile(indexPath);
  }
}

app.use(express.static(uiDir, {
  index: false,
  maxAge: '1y',
  immutable: true,
  setHeaders(res, filePath) {
    // El HTML (panel, landings) cambia seguido: nunca debe quedar cacheado un año.
    if (/\.html?$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
    } else if (filePath.startsWith(join(uiDir, 'screens'))) {
      // Las vistas de ejemplo se reemplazan en cada rediseño: no deben quedar un año en caché.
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
// Sirve el APK desde Render solo cuando se pide ?local=1 (útil para pruebas internas).
// Por defecto redirige a una URL externa (GitHub Release/R2) para no consumir GB de Render.
app.get(['/Nexus.apk', '/apk'], (req, res) => {
  const local = req.query.local === '1' || req.query.local === 'true';
  const file = resolve(process.env.APK_PATH || './Nexus.apk');
  if (local && existsSync(file)) {
    logEvent('apk_download_local', req);
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="Nexus.apk"');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(file);
  }
  logEvent('apk_redirect', req);
  return res.redirect(302, APK_EXTERNAL_URL);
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

app.get('/api/app-version', (req, res) => {
  const release = readRelease();
  return res.json({ ...release, apkUrl: releaseDownloadUrl(release) });
});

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

// Serie de ancho de banda: hoy, 7 días, 30 días, total, por semana y por mes.
function bwSnapshot(days) {
  flushBandwidth();
  const rows = db.prepare('SELECT day, SUM(bytes) bytes, SUM(requests) requests FROM bandwidth_daily GROUP BY day ORDER BY day').all();
  const byDayMap = new Map(rows.map((r) => [r.day, { bytes: Number(r.bytes) || 0, requests: Number(r.requests) || 0 }]));
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const dayMs = 86400000;

  const series = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = iso(new Date(today.getTime() - i * dayMs));
    const row = byDayMap.get(day) || { bytes: 0, requests: 0 };
    series.push({ day, bytes: row.bytes, requests: row.requests });
  }

  const sum = (list) => list.reduce((acc, x) => ({ bytes: acc.bytes + x.bytes, requests: acc.requests + x.requests }), { bytes: 0, requests: 0 });
  const last = (n) => [...byDayMap.entries()].slice(-n).map(([day, v]) => ({ day, ...v }));
  const empty = { bytes: 0, requests: 0 };

  const weekKey = (day) => {
    const d = new Date(`${day}T00:00:00Z`);
    const dow = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - dow);
    return iso(d);
  };
  const bucketBy = (keyFn) => {
    const map = new Map();
    for (const [day, v] of byDayMap) {
      const k = keyFn(day);
      const cur = map.get(k) || { key: k, bytes: 0, requests: 0 };
      cur.bytes += v.bytes;
      cur.requests += v.requests;
      map.set(k, cur);
    }
    return [...map.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
  };

  const sinceDay = iso(new Date(today.getTime() - days * dayMs));
  const byBucket = db.prepare(`
    SELECT bucket, SUM(bytes) bytes, SUM(requests) requests
    FROM bandwidth_daily WHERE day >= ? GROUP BY bucket ORDER BY bytes DESC
  `).all(sinceDay).map((r) => ({ bucket: r.bucket, bytes: Number(r.bytes) || 0, requests: Number(r.requests) || 0 }));
  const byPath = db.prepare(`
    SELECT path, SUM(bytes) bytes, SUM(requests) requests
    FROM bandwidth_paths WHERE day >= ? GROUP BY path ORDER BY bytes DESC LIMIT 15
  `).all(sinceDay).map((r) => ({ path: r.path, bytes: Number(r.bytes) || 0, requests: Number(r.requests) || 0 }));

  const apkFile = resolve(process.env.APK_PATH || './Nexus.apk');
  let apkBytes = 0;
  try { apkBytes = existsSync(apkFile) ? statSync(apkFile).size : 0; } catch { apkBytes = 0; }

  return {
    measuredSince: rows.length ? rows[0].day : '',
    apkBytes,
    daily: series,
    totals: {
      today: byDayMap.get(iso(today)) || empty,
      last7: sum(last(7)),
      last30: sum(last(30)),
      all: sum(rows.map((r) => ({ bytes: Number(r.bytes) || 0, requests: Number(r.requests) || 0 })))
    },
    byWeek: bucketBy(weekKey).slice(-12),
    byMonth: bucketBy((day) => day.slice(0, 7)).slice(-12),
    byBucket,
    byPath
  };
}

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
    bandwidth: bwSnapshot(days),
    recent: db.prepare("SELECT kind, detail, country, lang, ip_hash, created_at FROM metrics_events ORDER BY id DESC LIMIT 25").all()
  });
});

// Descarga externa pesada (GitHub, bots, etc.) para no gastar ancho de banda de Render.
const APK_EXTERNAL_URL = process.env.APK_EXTERNAL_URL || 'https://github.com/Emanuel-cpu-dev/nexus-api/releases/latest/download/Nexus.apk';

function releaseDownloadUrl(release) {
  const current = String(release?.apkUrl || '/Nexus.apk');
  if (/^https?:\/\//i.test(current)) return current;
  return APK_EXTERNAL_URL;
}

// Tablas que cambian en cada visita: no sirven para decidir si hay datos nuevos
// ni necesitan respaldarse (el panel se puede reconstruir).
const BACKUP_IGNORED_TABLES = new Set([
  'bandwidth_daily', 'bandwidth_paths', 'metrics_events', 'sqlite_sequence'
]);

// Huella barata de los datos que importan. La base sin blobs pesa ~150 KB, así
// que se puede recorrer completa sin gastar ancho de banda ni disco.
function backupSignature() {
  const hash = createHash('sha256');
  const tables = db.prepare(`
    SELECT name FROM sqlite_master
    WHERE type='table' AND name NOT LIKE 'sqlite_%'
    ORDER BY name
  `).all();
  for (const { name } of tables) {
    if (BACKUP_IGNORED_TABLES.has(name)) continue;
    hash.update(name).update('\0');
    if (name === 'files') {
      // El contenido de fotos y videos no entra en la huella: cambia poco y
      // pesa casi toda la base. Se respalda aparte, una sola vez por archivo.
      hash.update(JSON.stringify(db.prepare(`
        SELECT id, name, filename, mime, size, uploaded_by, created_at
        FROM files ORDER BY id
      `).all()));
    } else {
      const quoted = `"${String(name).replace(/"/g, '""')}"`;
      hash.update(JSON.stringify(db.prepare(`SELECT * FROM ${quoted} ORDER BY rowid`).all()));
    }
    hash.update('\n');
  }
  return hash.digest('hex').slice(0, 16);
}

function backupAuthorized(req) {
  const key = process.env.BACKUP_KEY;
  return !key || req.query.key === key;
}

// Copia consistente y liviana: sin fotos/videos y sin métricas de tráfico.
// El contenido de files.data se baja una sola vez por /api/backup/media/:id.
function writeStrippedBackup(file) {
  if (existsSync(file)) unlinkSync(file);
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  const copy = new DatabaseSync(file);
  try {
    const columns = copy.prepare('PRAGMA table_info(files)').all();
    if (columns.some((column) => column.name === 'data')) {
      copy.exec('UPDATE files SET data = NULL');
    }
    copy.exec('DELETE FROM bandwidth_daily; DELETE FROM bandwidth_paths; DELETE FROM metrics_events;');
    copy.exec('VACUUM');
  } finally {
    copy.close();
  }
}

// Metadata liviana para que el respaldo automático no descargue 40 MB cada 2 minutos.
app.get('/api/backup/meta', (req, res) => {
  if (!backupAuthorized(req)) return res.status(401).json({ error: 'No autorizado.' });
  return res.json({ ok: true, time: now(), hash: backupSignature() });
});

// Lista de fotos/videos para que el respaldo suba solo los archivos nuevos.
app.get('/api/backup/media', (req, res) => {
  if (!backupAuthorized(req)) return res.status(401).json({ error: 'No autorizado.' });
  // Solo los archivos que realmente tienen contenido: los que quedaron vacíos
  // (por ejemplo, fotos de "una sola vez" ya consumidas) no se pueden respaldar.
  const files = db.prepare(`
    SELECT id, mime, size, created_at FROM files
    WHERE data IS NOT NULL ORDER BY created_at
  `).all();
  return res.json({ files });
});

app.get('/api/backup/media/:id', (req, res) => {
  if (!backupAuthorized(req)) return res.status(401).json({ error: 'No autorizado.' });
  const row = db.prepare('SELECT id, data FROM files WHERE id = ?').get(req.params.id);
  if (!row || !row.data) return res.status(404).json({ error: 'Archivo no disponible.' });
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  return res.end(blobBuffer(row.data));
});

// Copia consistente de SQLite para guardarla fuera de Render (rama "data").
app.get('/api/backup', (req, res) => {
  if (!backupAuthorized(req)) return res.status(401).json({ error: 'No autorizado.' });
  const file = join(dataDir, 'nexus-backup.db');
  try {
    const signature = backupSignature();
    if (req.query.ifChanged && req.query.ifChanged === signature) {
      return res.status(304).end();
    }
    writeStrippedBackup(file);
    res.setHeader('X-Backup-Hash', signature);
    res.setHeader('Cache-Control', 'no-store');
    return res.sendFile(resolve(file), (error) => {
      if (error && !res.headersSent) res.status(500).json({ error: error.message });
      try { if (existsSync(file)) unlinkSync(file); } catch { /* ignorar */ }
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

const httpServer = createServer(app);
// Redis es opcional: sin REDIS_URL no se conecta nada y todo sigue en memoria.
const redis = await connectRedis();
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  // Las fotos de la pizarra viajan como data URL comprimida desde el cliente.
  maxHttpBufferSize: 12 * 1024 * 1024
});
if (redis.enabled) io.adapter(createAdapter(redis.pubClient, redis.subClient));

app.use('/api', createRoutes(io));
setupSocket(io, readRelease(), redis);

app.get('*', (req, res) => sendIndex(res));

httpServer.listen(port, '0.0.0.0', () => {
  console.log(`Nexus API lista en http://0.0.0.0:${port} (PUBLIC_URL=${publicUrl})`);
});
