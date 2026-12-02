import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Respaldo automático de Heph.
//
// La base sin fotos/videos pesa ~150 KB. Este script:
//   1. pregunta una huella barata y no descarga nada si no cambió;
//   2. sube cada foto/video una sola vez a la rama "data";
//   3. guarda la base liviana en la rama "data".
//
// Así Render no manda 40 MB cada dos minutos y la app sigue restaurando todo.

const ROOT = process.env.HEPH_ROOT || 'C:\\Nexus';
const BASE = (process.env.HEPH_BASE || 'https://nexus-api-cdxi.onrender.com').replace(/\/+$/, '');
const BRANCH_DIR = process.env.HEPH_DATA_BRANCH || join(ROOT, '.data-branch');
const DATA_DIR = join(BRANCH_DIR, 'data');
const MEDIA_DIR = join(DATA_DIR, 'media');
const DB_FILE = join(DATA_DIR, 'nexus.db');
const TMP_DB = join(process.env.TEMP || ROOT, 'heph-auto-backup.db');
const HASH_FILE = join(ROOT, '.backup-hash');
const DRY_RUN = process.env.HEPH_DRY_RUN === '1';
const KEY_FILE = join(ROOT, '.backup-key');

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

function readKey() {
  if (!existsSync(KEY_FILE)) return '';
  return readFileSync(KEY_FILE, 'utf8').trim();
}

function isSqlite(path) {
  try {
    const bytes = readFileSync(path);
    return bytes.length > 10000 && bytes.subarray(0, 16).toString('latin1') === 'SQLite format 3\0';
  } catch {
    return false;
  }
}

function urlFor(pathname, key, extra = {}) {
  const url = new URL(pathname, BASE);
  url.searchParams.set('key', key);
  for (const [name, value] of Object.entries(extra)) url.searchParams.set(name, value);
  return url;
}

async function getJson(pathname, key) {
  const response = await fetch(urlFor(pathname, key), { cache: 'no-store' });
  if (!response.ok) throw new Error(`${pathname}: HTTP ${response.status}`);
  return response.json();
}

function exportExistingMedia() {
  if (!existsSync(DB_FILE)) return 0;
  let local = null;
  try {
    local = new DatabaseSync(DB_FILE, { readOnly: true });
    const columns = local.prepare('PRAGMA table_info(files)').all();
    if (!columns.some((column) => column.name === 'data')) return 0;
    const rows = local.prepare('SELECT id, data FROM files WHERE data IS NOT NULL').all();
    let exported = 0;
    for (const row of rows) {
      const target = join(MEDIA_DIR, row.id);
      if (!existsSync(target)) {
        writeFileSync(target, Buffer.from(row.data));
        exported += 1;
      }
    }
    if (exported) log(`Fotos/videos exportados desde la copia vieja: ${exported}.`);
    return exported;
  } catch (error) {
    log('No se pudo exportar la copia vieja:', error.message);
    return 0;
  } finally {
    try { local?.close(); } catch { /* ya cerrado */ }
  }
}

async function downloadMissingMedia(files, key) {
  const missing = files.filter((file) => !existsSync(join(MEDIA_DIR, file.id)));
  if (!missing.length) return 0;
  log(`Fotos/videos nuevos por subir: ${missing.length}.`);
  const queue = missing.slice();
  let saved = 0;
  let failed = 0;
  let empty = 0;
  const workers = Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const file = queue.shift();
      try {
        const response = await fetch(urlFor(`/api/backup/media/${encodeURIComponent(file.id)}`, key), {
          cache: 'no-store'
        });
        // 404 = el archivo no tiene contenido en el servidor; no bloquea el respaldo.
        if (response.status === 404) {
          empty += 1;
          continue;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length) throw new Error('archivo vacío');
        const target = join(MEDIA_DIR, file.id);
        writeFileSync(`${target}.tmp`, bytes);
        renameSync(`${target}.tmp`, target);
        saved += 1;
      } catch (error) {
        failed += 1;
        log(`No se pudo bajar ${file.id}:`, error.message);
      }
    }
  });
  await Promise.all(workers);
  if (empty) log(`Archivos sin contenido en el servidor: ${empty}.`);
  if (failed) throw new Error(`quedaron ${failed} archivos sin bajar`);
  return saved;
}

async function downloadDatabase(hash, key) {
  const response = await fetch(urlFor('/api/backup', key, hash ? { ifChanged: hash } : {}), {
    cache: 'no-store'
  });
  if (response.status === 304) return { changed: false, bytes: 0 };
  if (!response.ok) throw new Error(`/api/backup: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 10000 || bytes.subarray(0, 16).toString('latin1') !== 'SQLite format 3\0') {
    throw new Error('la copia recibida no es SQLite');
  }
  writeFileSync(TMP_DB, bytes);
  return { changed: true, bytes: bytes.length };
}

function git(args) {
  return execFileSync('git', ['-C', BRANCH_DIR, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function commitAndPush(savedMedia) {
  if (DRY_RUN) {
    log('Dry run: no se commitea ni se pushea.');
    return;
  }
  git(['add', 'data/nexus.db', 'data/media']);
  try {
    git(['diff', '--cached', '--quiet']);
    log('Sin cambios para commitear.');
    return;
  } catch {
    // Hay cambios staged: seguimos.
  }
  const message = savedMedia ? 'Respaldo automatico con fotos nuevas' : 'Respaldo automatico';
  git(['-c', 'user.name=Nexus', '-c', 'user.email=nexus@local', 'commit', '-m', message]);
  git(['push', 'origin', 'data']);
  log(`Rama data actualizada (${savedMedia} fotos/videos nuevos).`);
}

async function main() {
  const key = readKey();
  if (!key) {
    log('Falta .backup-key; no se respalda.');
    return;
  }
  if (!existsSync(BRANCH_DIR)) {
    log(`No existe ${BRANCH_DIR}; no se respalda.`);
    return;
  }
  mkdirSync(MEDIA_DIR, { recursive: true });

  // Aprovecha la copia completa anterior para no volver a bajar las fotos.
  exportExistingMedia();

  const meta = await getJson('/api/backup/meta', key);
  const previous = existsSync(HASH_FILE) ? readFileSync(HASH_FILE, 'utf8').trim() : '';
  const listing = await getJson('/api/backup/media', key);
  if (!Array.isArray(listing.files)) throw new Error('lista de archivos inválida');

  const savedMedia = await downloadMissingMedia(listing.files, key);
  const dbChanged = meta.hash !== previous;
  let savedDb = 0;
  if (dbChanged) {
    const result = await downloadDatabase(previous, key);
    if (result.changed) {
      renameSync(TMP_DB, DB_FILE);
      savedDb = result.bytes;
      log(`Base liviana descargada: ${Math.round(savedDb / 1024)} KB.`);
    }
  }

  if (!savedMedia && !savedDb) {
    log('Sin cambios: no se descarga ni se commitea nada.');
    return;
  }

  commitAndPush(savedMedia);
  writeFileSync(HASH_FILE, meta.hash);
}

try {
  await main();
} catch (error) {
  // No rompe la automatización: el próximo intento vuelve a probar.
  log('Respaldo omitido:', error.message);
}
