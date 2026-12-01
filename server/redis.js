import { createClient } from 'redis';

// Redis es opcional. Si no hay REDIS_URL (o el servidor no responde), Heph
// sigue funcionando con el estado en memoria como hasta ahora.
const BOARD_TTL_SECONDS = 60 * 60 * 24;
const MAX_BOARD_BYTES = 12 * 1024 * 1024;
const CONNECT_TIMEOUT_MS = 5000;

let cached = null;
let enabled = false;

function log(...args) {
  console.log('[redis]', ...args);
}

export async function connectRedis() {
  if (cached && enabled) return cached;
  const url = process.env.REDIS_URL;
  if (!url) return { enabled: false };

  let pubClient = null;
  let subClient = null;
  let dataClient = null;
  try {
    pubClient = createClient({
      url,
      socket: {
        connectTimeout: 4000,
        // Reintentos espaciados mientras el proceso vive. Al arrancar hay un
        // límite total de 5 s: si Redis no está listo, seguimos en memoria.
        reconnectStrategy: (retries) => Math.min(200 * 2 ** retries, 2000)
      }
    });
    subClient = pubClient.duplicate();
    dataClient = pubClient.duplicate();
    // Un solo aviso: los reintentos de arranque no deben llenar el log.
    let errorLogged = false;
    const onError = (error) => {
      if (errorLogged) return;
      errorLogged = true;
      log('error:', error?.message || error);
    };
    for (const client of [pubClient, subClient, dataClient]) client.on('error', onError);

    let timeout = null;
    try {
      await Promise.race([
        Promise.all([pubClient.connect(), subClient.connect(), dataClient.connect()]),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('tiempo de conexión agotado')), CONNECT_TIMEOUT_MS);
        })
      ]);
    } finally {
      if (timeout) clearTimeout(timeout);
    }

    cached = { enabled: true, pubClient, subClient, dataClient };
    enabled = true;
    log('conectado: la pizarra se guarda y sobrevive reinicios');
    return cached;
  } catch (error) {
    enabled = false;
    cached = null;
    for (const client of [pubClient, subClient, dataClient]) {
      try { client?.destroy?.(); } catch { /* ya cerrado */ }
    }
    log('no disponible, se usa memoria:', error?.message || error);
    return { enabled: false, error: error?.message || String(error) };
  }
}

export function createBoardStore(redis) {
  const dataClient = redis?.dataClient;
  if (!redis?.enabled || !dataClient) {
    return {
      enabled: false,
      async load() { return null; },
      async save() {},
      async remove() {}
    };
  }

  const keyFor = (callId) => `heph:board:${callId}`;

  return {
    enabled: true,
    async load(callId) {
      try {
        const raw = await dataClient.get(keyFor(callId));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
      } catch (error) {
        log('no se pudo leer la pizarra:', error?.message || error);
        return null;
      }
    },
    async save(callId, board) {
      try {
        const json = JSON.stringify(board);
        if (Buffer.byteLength(json) > MAX_BOARD_BYTES) {
          log('pizarra demasiado grande, no se guarda');
          return;
        }
        await dataClient.set(keyFor(callId), json, { EX: BOARD_TTL_SECONDS });
      } catch (error) {
        log('no se pudo guardar la pizarra:', error?.message || error);
      }
    },
    async remove(callId) {
      try {
        await dataClient.del(keyFor(callId));
      } catch (error) {
        log('no se pudo borrar la pizarra:', error?.message || error);
      }
    }
  };
}
