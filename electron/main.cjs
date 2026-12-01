const { app, BrowserWindow, dialog, ipcMain, shell, desktopCapturer, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('path');
const zlib = require('node:zlib');

// La interfaz se sirve desde Render: así cualquier cambio llega sin reenviar el .exe.
// REBUILD-CON-URL.ps1 actualiza esta constante si la URL pública cambiara.
const REMOTE_UI_URL = 'https://nexus-api-cdxi.onrender.com/';

let mainWindow = null;
let shortcutChecked = false;

// Badge del ícono: dibujamos el número sobre un PNG en memoria para no depender
// de archivos ni de librerías extra en el paquete portable.
const BADGE_FONT = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111']
};
const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 0);
  return Buffer.concat([head, data, tail]);
}

function badgePng(count) {
  const size = 32;
  const text = String(Math.min(count, 99));
  const glyphWidth = 9;
  const gap = 2;
  const textWidth = text.length * glyphWidth + (text.length - 1) * gap;
  const startX = Math.floor((size - textWidth) / 2);
  const startY = 8;
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y += 1) {
    const row = y * (1 + size * 4);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const dx = x - 15.5;
      const dy = y - 15.5;
      const inside = dx * dx + dy * dy <= 15 * 15;
      let white = false;
      if (inside && y >= startY && y < startY + 15) {
        for (let charIndex = 0; charIndex < text.length && !white; charIndex += 1) {
          const glyph = BADGE_FONT[text[charIndex]] || [];
          const gx = x - startX - charIndex * (glyphWidth + gap);
          const gy = y - startY;
          if (gx >= 0 && gx < glyphWidth && gy >= 0 && gy < 15) {
            white = glyph[Math.floor(gy / 3)]?.[Math.floor(gx / 3)] === '1';
          }
        }
      }
      const offset = row + 1 + x * 4;
      raw[offset] = inside ? (white ? 255 : 199) : 0;
      raw[offset + 1] = inside ? (white ? 255 : 35) : 0;
      raw[offset + 2] = inside ? (white ? 255 : 48) : 0;
      raw[offset + 3] = inside ? 255 : 0;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

const badgeImages = new Map();
let badgeCount = 0;

function applyBadge(value) {
  const count = Math.max(0, Math.min(Number(value) || 0, 99));
  badgeCount = count;
  try { app.setBadgeCount(count); } catch { /* plataformas sin badge de app */ }
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try { mainWindow.setTitle(count ? `(${count}) Heph` : 'Heph'); } catch { /* sin ventana */ }
  if (!count) {
    mainWindow.setOverlayIcon(null, '');
    return;
  }
  if (!badgeImages.has(count)) badgeImages.set(count, nativeImage.createFromBuffer(badgePng(count)));
  mainWindow.setOverlayIcon(badgeImages.get(count), `${count} avisos pendientes`);
}

// En Windows la barra de tareas toma el icono de la ventana y el AppUserModelId.
// Sin esto, Windows muestra el icono genérico de Electron.
if (process.platform === 'win32') app.setAppUserModelId('com.proyecto.nexus');

function shortcutPath() {
  try {
    return path.join(app.getPath('desktop'), 'Heph.lnk');
  } catch {
    return '';
  }
}

function askedFlagPath() {
  return path.join(app.getPath('userData'), 'heph-shortcut-asked.json');
}

async function maybeAskShortcut() {
  if (shortcutChecked || process.platform !== 'win32' || !app.isPackaged) return;
  shortcutChecked = true;

  const link = shortcutPath();
  if (!link || fs.existsSync(link)) return;

  let alreadyAsked = false;
  try {
    alreadyAsked = JSON.parse(fs.readFileSync(askedFlagPath(), 'utf8'))?.asked === true;
  } catch {
    /* Primera vez o archivo viejo: se pregunta. */
  }
  if (alreadyAsked) return;
  const markAsked = () => {
    try {
      fs.mkdirSync(app.getPath('userData'), { recursive: true });
      fs.writeFileSync(askedFlagPath(), JSON.stringify({ asked: true }), 'utf8');
    } catch {
      /* Si no se puede guardar, simplemente se vuelve a preguntar. */
    }
  };

  // En el portable, process.execPath apunta al temporal extraído. Esta variable
  // la pone electron-builder y apunta al Nexus-Portable.exe que el usuario ejecutó.
  const portable = process.env.PORTABLE_EXECUTABLE_FILE;
  const target = portable && fs.existsSync(portable) ? portable : process.execPath;

  const answer = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    buttons: ['Crear acceso directo', 'Ahora no'],
    defaultId: 0,
    cancelId: 1,
    title: 'Heph',
    message: '¿Querés crear un acceso directo de Heph en el escritorio?',
    detail: 'Así abrís Heph sin buscar el ejecutable. Podés borrarlo cuando quieras.'
  });
  if (answer.response !== 0) {
    markAsked();
    return;
  }

  try {
    const created = shell.writeShortcutLink(link, 'create', {
      target,
      cwd: path.dirname(target),
      args: '',
      description: 'Heph · conectados',
      icon: target,
      iconIndex: 0,
      appUserModelId: 'com.proyecto.nexus'
    });
    if (!created) throw new Error('Windows no pudo crear el acceso directo.');
    markAsked();
  } catch (error) {
    dialog.showMessageBox(mainWindow, {
      type: 'error',
      title: 'Heph',
      message: 'No se pudo crear el acceso directo.',
      detail: error.message
    });
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1000,
    minHeight: 640,
    backgroundColor: '#0d0e14',
    title: 'Heph',
    icon: path.join(__dirname, '..', 'heph.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (badgeCount) applyBadge(badgeCount);

  const askShortcut = () => {
    if (mainWindow && !mainWindow.isDestroyed()) maybeAskShortcut().catch(() => {});
  };
  // ready-to-show no siempre llega cuando la ventana ya se muestra: usamos
  // did-finish-load y un respaldo por tiempo para que el cartel aparezca igual.
  mainWindow.webContents.once('did-finish-load', askShortcut);
  // La página puede cambiar el título al cargar: reponemos el contador después.
  mainWindow.webContents.on('did-finish-load', () => applyBadge(badgeCount));
  setTimeout(askShortcut, 2500);

  if (app.isPackaged) {
    const localIndex = path.join(__dirname, '..', 'app', 'dist', 'index.html');
    mainWindow
      .loadURL(process.env.NEXUS_UI_URL || REMOTE_UI_URL)
      .catch(() => mainWindow.loadFile(localIndex));
  } else {
    mainWindow.loadURL(process.env.NEXUS_DEV_URL || 'http://localhost:5173');
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('set-badge', async (event, count) => {
  applyBadge(count);
  return true;
});

ipcMain.handle('get-sources', async () => {
  const sources = await desktopCapturer.getSources({
    types: ['screen', 'window'],
    thumbnailSize: { width: 320, height: 180 },
    fetchWindowIcons: true
  });
  return sources.map((source) => ({
    id: source.id,
    name: source.name,
    kind: String(source.id).startsWith('window:') ? 'window' : 'screen',
    displayId: source.display_id || '',
    thumbnail: source.thumbnail && !source.thumbnail.isEmpty() ? source.thumbnail.toDataURL() : '',
    appIcon: source.appIcon ? source.appIcon.toDataURL() : ''
  }));
});

ipcMain.handle('open-external', async (event, url) => {
  if (!/^https?:\/\//i.test(String(url || ''))) return false;
  await shell.openExternal(url);
  return true;
});
