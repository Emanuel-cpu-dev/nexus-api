import {
  db,
  getUserByToken,
  getUserById,
  publicUser,
  friendIds,
  areFriends,
  dmRoom,
  saveMessage,
  messageShape,
  markMessagesDelivered,
  markMessagesRead,
  isCommunityMember,
  communityIdsFor,
  getWatchRoom,
  saveWatchRoom,
  setLocationShare,
  removeLocationShare,
  removeAllLocationShares,
  locationViewersFor,
  locationOwnersFor,
  canSeeLocation,
  saveLocation,
  latestLocationFor,
  uid,
  now
} from './db.js';
import { addSocket, removeSocket, onlineUsers, isOnline, getStatus, setStatus } from './presence.js';
import { addInvite, removeInvite } from './pending.js';
import { createBoardStore } from './redis.js';

const MAX_CALL_PARTICIPANTS = 5;
const UPDATE_REMINDER_MS = Number(process.env.UPDATE_REMINDER_MS) || 60 * 1000;
// Un aviso inicial y como máximo un recordatorio. Nunca una cadena de versiones
// ni un bucle infinito: solo existe la última publicada.
const UPDATE_MAX_REMINDERS = Number(process.env.UPDATE_MAX_REMINDERS) || 2;

export function setupSocket(io, release = {}, redis = { enabled: false }) {
  const calls = new Map();
  const boardStore = createBoardStore(redis);
  const boardSaveTimers = new Map();

  function scheduleBoardSave(callId, board) {
    if (!boardStore.enabled) return;
    clearTimeout(boardSaveTimers.get(callId));
    boardSaveTimers.set(callId, setTimeout(() => {
      boardSaveTimers.delete(callId);
      boardStore.save(callId, board).catch(() => {});
    }, 700));
  }

  function clearBoardSave(callId, remove = false) {
    clearTimeout(boardSaveTimers.get(callId));
    boardSaveTimers.delete(callId);
    if (remove) boardStore.remove(callId).catch(() => {});
  }
  // userId -> última versión que ya recibió el aviso.
  const updateNoticeSent = new Map();
  const updateState = new Map();
  const lastLocationAt = new Map();
  const targetVersion = Number(release?.versionCode) || 0;
  const forceUpdate = Boolean(release?.force && targetVersion > 0);

  function sendUpdateNotice(userId) {
    const state = updateState.get(userId);
    if (state?.version >= targetVersion) return;
    io.to(`user:${userId}`).emit('dm:message', {
      updateNotice: true,
      versionCode: targetVersion,
      versionName: String(release.versionName || ''),
      notes: String(release.notes || ''),
      message: {
        id: `update-${targetVersion}`,
        room: `update:${userId}`,
        fromId: 'nexus-update',
        author: { displayName: '⬆️ Actualización disponible' },
        text: `Abrí Heph y tocá Actualizar para instalar la versión ${release.versionName || targetVersion}.`,
        createdAt: now()
      }
    });
    updateNoticeSent.set(userId, targetVersion);
    if (state) state.count = (state.count || 0) + 1;
  }

  function stopUpdateReminders(userId) {
    const state = updateState.get(userId);
    if (state?.timer) clearInterval(state.timer);
    updateState.delete(userId);
  }

  function ensureUpdateReminders(userId) {
    if (!forceUpdate) return;
    let state = updateState.get(userId);
    if (!state) {
      state = {
        version: 0,
        timer: null,
        count: updateNoticeSent.get(userId) === targetVersion ? 1 : 0
      };
      updateState.set(userId, state);
    }
    if (state.version >= targetVersion || state.count >= UPDATE_MAX_REMINDERS) {
      stopUpdateReminders(userId);
      return;
    }
    if (state.timer) return;
    state.timer = setInterval(() => {
      const current = updateState.get(userId);
      if (!current) return stopUpdateReminders(userId);
      if (current.version >= targetVersion || current.count >= UPDATE_MAX_REMINDERS ||
          socketsOf(userId).length === 0) {
        return stopUpdateReminders(userId);
      }
      sendUpdateNotice(userId);
    }, UPDATE_REMINDER_MS);
  }

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    const user = getUserByToken(token);
    if (!user) return next(new Error('No autorizado'));
    socket.userId = user.id;
    socket.user = publicUser(user);
    return next();
  });

  function socketsOf(userId) {
    const ids = onlineUsers.get(userId) || [];
    return [...ids].map((id) => io.sockets.sockets.get(id)).filter(Boolean);
  }

  function joinCallRoom(callId, userId) {
    for (const socket of socketsOf(userId)) socket.join(`call:${callId}`);
  }

  function endCall(callId, by) {
    removeInvite(callId);
    const call = calls.get(callId);
    if (!call) return;
    // La pizarra se borra al terminar la llamada, también en Redis.
    clearBoardSave(callId, true);
    const ended = { callId, by: by || null, cancelled: true };
    io.to(`call:${callId}`).emit('call:ended', ended);
    // También avisamos sala por sala: así deja de sonar incluso en un celular
    // que tenía el aviso nativo pero no llegó a entrar a la sala de la llamada.
    for (const userId of call.peers) {
      io.to(`user:${userId}`).emit('call:ended', ended);
      for (const socket of socketsOf(userId)) socket.leave(`call:${callId}`);
    }
    calls.delete(callId);
  }

  function leaveCall(callId, userId) {
    const call = calls.get(callId);
    if (!call) return;
    const wasHost = call.hostId === userId;
    call.peers.delete(userId);
    call.accepted.delete(userId);
    if (call.sharing) delete call.sharing[userId];
    if (call.states) delete call.states[userId];

    // Si se va quien llamó, deja de sonarle a quienes todavía no aceptaron.
    // Los que ya estaban dentro pueden seguir con el nuevo anfitrión.
    if (wasHost) {
      for (const id of [...call.peers]) {
        if (call.accepted.has(id)) continue;
        removeInvite(callId, id);
        io.to(`user:${id}`).emit('call:ended', { callId, by: userId, cancelled: true });
        for (const socket of socketsOf(id)) socket.leave(`call:${callId}`);
        call.peers.delete(id);
      }
      if (call.peers.size > 0) {
        call.hostId = [...call.accepted][0] || [...call.peers][0];
      }
    }

    io.to(`call:${callId}`).emit('call:left', {
      callId,
      userId,
      hostId: call.hostId,
      user: getUserById(userId) ? publicUser(getUserById(userId)) : null
    });
    if (call.peers.size === 0) endCall(callId, userId);
  }

  io.on('connection', (socket) => {
    const myId = socket.userId;

    addSocket(myId, socket.id);
    socket.join(`user:${myId}`);

    // El primer aviso lo dispara la app al informar su versión. Así un celular
    // ya actualizado no recibe un aviso espurio al reconectarse tras un deploy.

    // La app informa su versión: si sigue vieja recibe SOLO la última publicada.
    socket.on('app:version', (payload) => {
      const version = Number(payload?.versionCode) || 0;
      socket.appVersion = version;
      socket.emit('app:version:ack', { versionCode: targetVersion, installed: version });
      if (!forceUpdate) return;
      const state = updateState.get(myId) || { version: 0, timer: null, count: 0 };
      state.version = version;
      updateState.set(myId, state);
      if (version >= targetVersion) {
        updateNoticeSent.set(myId, targetVersion);
        stopUpdateReminders(myId);
        return;
      }
      if ((updateNoticeSent.get(myId) || 0) < targetVersion) sendUpdateNotice(myId);
      ensureUpdateReminders(myId);
    });

    // La app avisa que ya mostró el cartel: cortamos los recordatorios aunque
    // sea una APK vieja que no sepa informar su versión.
    socket.on('app:update:seen', (payload) => {
      if (Number(payload?.versionCode) !== targetVersion) return;
      updateNoticeSent.set(myId, targetVersion);
      stopUpdateReminders(myId);
    });

    for (const friendId of friendIds(myId)) {
      io.to(`user:${friendId}`).emit('presence:update', {
        userId: myId,
        online: isOnline(myId),
        status: getStatus(myId)
      });
    }
    for (const communityId of communityIdsFor(myId)) {
      socket.join(`community:${communityId}`);
    }
    // Si otro amigo ya autorizó compartir, entramos a su sala de ubicación.
    for (const ownerId of locationOwnersFor(myId)) {
      socket.join(`location:${ownerId}`);
    }

    // Mensajes que esperaban entrega: ahora que el destinatario está conectado,
    // marcarlos como entregados y avisar al emisor.
    for (const friendId of friendIds(myId)) {
      for (const message of markMessagesDelivered(dmRoom(myId, friendId), friendId)) {
        io.to(`user:${message.fromId}`).emit('dm:receipt', {
          room: message.room,
          ids: [message.id],
          deliveredAt: message.deliveredAt,
          readAt: null
        });
      }
    }

    socket.on('presence:status', (payload, callback) => {
      const allowed = new Set(['active', 'idle', 'dnd', 'sleep']);
      const status = allowed.has(payload?.status) ? payload.status : 'active';
      setStatus(myId, status);
      for (const friendId of friendIds(myId)) {
        io.to(`user:${friendId}`).emit('presence:update', {
          userId: myId,
          online: isOnline(myId),
          status
        });
      }
      if (typeof callback === 'function') callback(null, { status });
    });

    socket.on('dm:send', (payload, callback) => {
      const to = payload?.to || payload?.userId;
      const text = String(payload?.text || '');
      const fileId = payload?.fileId || null;
      if (!to || !areFriends(myId, to)) {
        if (typeof callback === 'function') callback({ error: 'No puedes enviar a este usuario.' });
        return;
      }
      const deliveredAt = isOnline(to) ? now() : null;
      const viewOnce = Boolean(payload?.viewOnce) && Boolean(fileId);
      const message = saveMessage(dmRoom(myId, to), myId, text, fileId, deliveredAt, viewOnce);
      const row = db.prepare('SELECT * FROM messages WHERE id = ?').get(message.id);
      // Un solo dm:message por destinatario, como siempre. Solo cambia el shape:
      // quien recibe una foto efímera no ve su URL pública.
      io.to(`user:${myId}`).emit('dm:message', {
        room: row.room,
        message: messageShape(row, myId)
      });
      io.to(`user:${to}`).emit('dm:message', {
        room: row.room,
        message: messageShape(row, to)
      });
      if (typeof callback === 'function') callback(null, messageShape(row, myId));
    });

    socket.on('dm:read', (payload, callback) => {
      const from = payload?.to || payload?.from || payload?.userId;
      if (!from || !areFriends(myId, from)) {
        if (typeof callback === 'function') callback({ error: 'No se puede marcar como leído.' });
        return;
      }
      const rawIds = payload?.ids;
      const ids = Array.isArray(rawIds)
        ? rawIds.filter((id) => typeof id === 'string').slice(0, 150)
        : [];
      const rows = markMessagesRead(dmRoom(myId, from), from, ids);
      for (const message of rows) {
        io.to(`user:${message.fromId}`).emit('dm:receipt', {
          room: message.room,
          ids: [message.id],
          deliveredAt: message.deliveredAt,
          readAt: message.readAt
        });
      }
      if (typeof callback === 'function') callback(null, { count: rows.length });
    });

    socket.on('community:send', (payload, callback) => {
      const communityId = payload?.communityId || payload?.to;
      const text = String(payload?.text || '');
      const fileId = payload?.fileId || null;
      if (!communityId || !isCommunityMember(myId, communityId)) {
        if (typeof callback === 'function') callback({ error: 'No eres miembro de esta comunidad.' });
        return;
      }
      const message = saveMessage(`community:${communityId}`, myId, text, fileId);
      io.to(`community:${communityId}`).emit('community:message', { communityId, message });
      if (typeof callback === 'function') callback(null, message);
    });

    socket.on('typing', (payload) => {
      const to = payload?.to || payload?.userId;
      if (!to || !areFriends(myId, to)) return;
      io.to(`user:${to}`).emit('typing', { from: myId, typing: Boolean(payload.typing) });
    });

    socket.on('community:join', (payload) => {
      const communityId = payload?.communityId || payload?.id;
      if (communityId && isCommunityMember(myId, communityId)) {
        socket.join(`community:${communityId}`);
      }
    });

    socket.on('call:invite', (payload, callback) => {
      const raw = payload?.to ?? payload?.peerId ?? [];
      const ids = [...new Set((Array.isArray(raw) ? raw : [raw])
        .map((id) => (typeof id === 'object' ? id?.id : id))
        .filter((id) => id && id !== myId && getUserById(id)))];
      if (ids.length === 0) {
        if (typeof callback === 'function') callback({ error: 'Selecciona al menos un amigo.' });
        return;
      }

      const existing = calls.get(payload?.callId);
      const currentSize = existing ? existing.peers.size : 1;
      const additions = ids.filter((id) => !existing?.peers.has(id)).length;
      if (currentSize + additions > MAX_CALL_PARTICIPANTS) {
        if (typeof callback === 'function') callback({ error: 'La sala admite hasta 5 participantes.' });
        return;
      }

      let call = existing;
      let callId;
      if (call) {
        callId = call.id;
        for (const id of ids) call.peers.add(id);
      } else {
        callId = uid();
        call = {
          id: callId,
          hostId: myId,
          peers: new Set([myId, ...ids]),
          accepted: new Set([myId]),
          video: payload?.video !== false,
          chat: [],
          whiteboard: [],
          sharing: {},
          states: {},
          createdAt: now()
        };
        calls.set(callId, call);
      }

      for (const userId of call.peers) joinCallRoom(callId, userId);
      const invite = {
        callId,
        from: socket.user,
        hostId: call.hostId,
        peers: [...call.peers],
        video: call.video,
        at: now()
      }
      for (const userId of ids) {
        addInvite(userId, invite);
        io.to(`user:${userId}`).emit('call:invite', invite);
      }
      if (typeof callback === 'function') callback(null, callId);
    });

    socket.on('call:accept', (payload, callback) => {
      const callId = payload?.callId;
      const call = calls.get(callId);
      if (!call) {
        if (typeof callback === 'function') callback({ error: 'La llamada ya terminó.' });
        return;
      }
      if (!call.peers.has(myId)) {
        if (typeof callback === 'function') callback({ error: 'No fuiste invitado a esta llamada.' });
        return;
      }
      call.accepted.add(myId);
      joinCallRoom(callId, myId);
      socket.emit('call:chat:history', { callId, messages: call.chat || [] });
      io.to(`call:${callId}`).emit('call:ready', {
        callId,
        hostId: call.hostId,
        peers: [...call.accepted],
        accepted: [...call.accepted],
        sharing: call.sharing || {},
        states: call.states || {}
      });
      io.to(`user:${call.hostId}`).emit('call:accepted', {
        callId,
        userId: myId,
        user: socket.user
      });
      if (typeof callback === 'function') callback(null, { callId });
    });

    socket.on('call:reject', (payload) => {
      removeInvite(payload?.callId, myId);
      const call = calls.get(payload?.callId);
      if (!call) return;
      io.to(`user:${call.hostId}`).emit('call:rejected', {
        callId: call.id,
        userId: myId,
        user: socket.user
      });
      leaveCall(call.id, myId);
    });

    socket.on('call:signal', (payload) => {
      const callId = payload?.callId;
      const to = payload?.to;
      const call = calls.get(callId);
      // Solo quien ya aceptó puede negociar: evita offers de invitados que
      // todavía no abrieron su cámara y dejan la sala a medias.
      if (!call || !to || !call.accepted.has(myId) || !call.accepted.has(to)) return;
      io.to(`user:${to}`).emit('call:signal', {
        from: myId,
        callId,
        data: payload.data
      });
    });

    socket.on('call:chat', (payload) => {
      const callId = payload?.callId;
      const call = calls.get(callId);
      if (!call || !call.accepted.has(myId)) return;
      const text = String(payload?.text || '').trim().slice(0, 500);
      if (!text) return;
      const message = {
        id: uid(),
        callId,
        from: myId,
        user: socket.user,
        text,
        at: now()
      };
      call.chat = call.chat || [];
      call.chat.push(message);
      if (call.chat.length > 50) call.chat.shift();
      io.to(`call:${callId}`).emit('call:chat', message);
      if (typeof payload?.ack === 'function') payload.ack(null, message);
    });

    // Avisa quién está compartiendo pantalla. No es un evento de WebRTC: solo
    // sirve para que los demás agranden el tile correcto y vean la etiqueta.
    socket.on('call:share', (payload) => {
      const callId = payload?.callId;
      const call = calls.get(callId);
      if (!call || !call.accepted.has(myId)) return;
      call.sharing = call.sharing || {};
      const sharing = Boolean(payload?.sharing);
      if (sharing) call.sharing[myId] = String(payload?.label || 'Pantalla').slice(0, 60);
      else delete call.sharing[myId];
      socket.to(`call:${callId}`).emit('call:share', {
        callId,
        userId: myId,
        sharing,
        label: call.sharing[myId] || '',
        user: socket.user
      });
    });

    // Micrófono y cámara: los demás necesitan ver el estado aunque el video
    // todavía no haya llegado. Es solo un indicador visual, no toca WebRTC.
    socket.on('call:state', (payload) => {
      const callId = payload?.callId;
      const call = calls.get(callId);
      if (!call || !call.accepted.has(myId)) return;
      call.states = call.states || {};
      call.states[myId] = {
        muted: Boolean(payload?.muted),
        cameraOff: Boolean(payload?.cameraOff)
      };
      socket.to(`call:${callId}`).emit('call:state', {
        callId,
        userId: myId,
        muted: call.states[myId].muted,
        cameraOff: call.states[myId].cameraOff,
        user: socket.user
      });
    });

    // Pizarra colaborativa: trazos, notas, textos, fotos, formas y columnas de
    // retrospectiva. Todo viaja por Socket.IO para funcionar también en Android.
    const MAX_STROKES = 500;
    const MAX_POINTS = 2000;
    const MAX_ELEMENTS = 300;
    const MAX_IMAGE_CHARS = 4 * 1024 * 1024;
    const MAX_BOARD_BYTES = 12 * 1024 * 1024;
    const MAX_TEXT = 2000;
    const MAX_TITLE = 120;
    const ELEMENT_TYPES = new Set(['note', 'text', 'image', 'rect', 'circle', 'frame']);

    function clampNumber(value, min, max, fallback) {
      const number = Number(value);
      if (!Number.isFinite(number)) return fallback;
      return Math.min(max, Math.max(min, number));
    }

    function cleanColor(value, fallback) {
      return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? String(value) : fallback;
    }

    function imageChars(board) {
      return (board?.elements || []).reduce(
        (total, element) => total + (element?.type === 'image' ? String(element.src || '').length : 0),
        0
      );
    }

    function boardOf(call) {
      if (!call.board || Array.isArray(call.board)) {
        call.board = {
          strokes: Array.isArray(call.board) ? call.board : [],
          elements: []
        };
      }
      call.board.strokes = Array.isArray(call.board.strokes) ? call.board.strokes : [];
      call.board.elements = Array.isArray(call.board.elements) ? call.board.elements : [];
      return call.board;
    }

    function whiteboardCall(callId) {
      const call = calls.get(callId);
      if (!call || !call.accepted.has(myId)) return null;
      boardOf(call);
      return call;
    }

    async function ensureBoard(call) {
      const board = boardOf(call);
      if (!boardStore.enabled) return board;
      if (!call.boardLoading) {
        call.boardLoading = (async () => {
          const saved = await boardStore.load(call.id);
          if (!saved) return;
          if (Array.isArray(saved.strokes)) board.strokes = saved.strokes.slice(-MAX_STROKES);
          if (Array.isArray(saved.elements)) board.elements = saved.elements.slice(-MAX_ELEMENTS);
        })().catch(() => {});
      }
      await call.boardLoading;
      return board;
    }

    function cleanStroke(stroke) {
      const color = /^#[0-9a-fA-F]{6}$/.test(stroke?.color) ? stroke.color : '#111827';
      const width = Math.min(24, Math.max(1, Number(stroke?.width) || 4));
      const tool = stroke?.tool === 'erase' ? 'erase' : 'pen';
      return {
        id: String(stroke?.id || uid()).slice(0, 80),
        from: myId,
        color,
        width,
        tool,
        points: []
      };
    }

    function cleanPoints(points, stroke) {
      if (!Array.isArray(points) || !stroke) return [];
      const room = stroke.points.length;
      return points.slice(0, Math.max(0, MAX_POINTS - room)).map((point) => ({
        x: Number(point?.x),
        y: Number(point?.y)
      })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
        .map((point) => ({
          x: Math.min(1, Math.max(0, point.x)),
          y: Math.min(1, Math.max(0, point.y))
        }));
    }

    function cleanElement(input, board) {
      const type = ELEMENT_TYPES.has(input?.type) ? input.type : null;
      if (!type) return null;
      const w = clampNumber(input?.w, 0.04, 1, 0.16);
      const h = clampNumber(input?.h, 0.04, 1, 0.12);
      const element = {
        id: String(input?.id || uid()).slice(0, 80),
        type,
        x: clampNumber(input?.x, 0, Math.max(0, 1 - w), 0),
        y: clampNumber(input?.y, 0, Math.max(0, 1 - h), 0),
        w,
        h,
        text: String(input?.text || '').slice(0, MAX_TEXT),
        title: String(input?.title || '').slice(0, MAX_TITLE),
        color: cleanColor(
          input?.color,
          type === 'note' ? '#fef08a' : type === 'text' ? '#111827' : type === 'frame' ? '#64748b' : '#3b82f6'
        ),
        fontSize: clampNumber(input?.fontSize, 10, 80, 18),
        rotation: clampNumber(input?.rotation, -180, 180, 0),
        from: myId,
        createdAt: now()
      };
      if (type === 'image') {
        const src = String(input?.src || '');
        // Solo imágenes rasterizadas en data URL. Nada de SVG ni URLs externas.
        if (!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src)) return null;
        if (src.length > MAX_IMAGE_CHARS) return null;
        if (imageChars(board) + src.length > MAX_BOARD_BYTES) return null;
        element.src = src;
      }
      return element;
    }

    function cleanElementPatch(element, patch) {
      if (!element || !patch || typeof patch !== 'object') return null;
      const next = {};
      if (patch.x !== undefined) next.x = clampNumber(patch.x, 0, 1, element.x);
      if (patch.y !== undefined) next.y = clampNumber(patch.y, 0, 1, element.y);
      if (patch.w !== undefined) next.w = clampNumber(patch.w, 0.04, 1, element.w);
      if (patch.h !== undefined) next.h = clampNumber(patch.h, 0.04, 1, element.h);
      if (patch.text !== undefined) next.text = String(patch.text || '').slice(0, MAX_TEXT);
      if (patch.title !== undefined) next.title = String(patch.title || '').slice(0, MAX_TITLE);
      if (patch.color !== undefined) next.color = cleanColor(patch.color, element.color);
      if (patch.fontSize !== undefined) next.fontSize = clampNumber(patch.fontSize, 10, 80, element.fontSize);
      if (patch.rotation !== undefined) next.rotation = clampNumber(patch.rotation, -180, 180, element.rotation);
      if (next.x !== undefined || next.y !== undefined || next.w !== undefined || next.h !== undefined) {
        const w = next.w ?? element.w;
        const h = next.h ?? element.h;
        next.x = Math.min(next.x ?? element.x, Math.max(0, 1 - w));
        next.y = Math.min(next.y ?? element.y, Math.max(0, 1 - h));
      }
      return Object.keys(next).length ? next : null;
    }

    function boardState(call, board) {
      return { callId: call.id, strokes: board.strokes, elements: board.elements };
    }

    socket.on('whiteboard:sync', async (payload) => {
      const call = whiteboardCall(payload?.callId);
      if (!call) return;
      const board = await ensureBoard(call);
      socket.emit('whiteboard:state', boardState(call, board));
    });

    socket.on('whiteboard:stroke:start', async (payload) => {
      const call = whiteboardCall(payload?.callId);
      if (!call) return;
      const board = await ensureBoard(call);
      if (board.strokes.length >= MAX_STROKES) return;
      const stroke = cleanStroke(payload?.stroke);
      stroke.points = cleanPoints([payload?.stroke?.point], stroke);
      board.strokes.push(stroke);
      scheduleBoardSave(call.id, board);
      socket.to(`call:${call.id}`).emit('whiteboard:stroke:start', { callId: call.id, stroke });
    });

    socket.on('whiteboard:stroke:points', (payload) => {
      const call = whiteboardCall(payload?.callId);
      if (!call) return;
      const board = boardOf(call);
      const stroke = board.strokes.find((item) => item.id === payload?.id && item.from === myId);
      if (!stroke) return;
      const points = cleanPoints(payload?.points, stroke);
      if (!points.length) return;
      stroke.points.push(...points);
      scheduleBoardSave(call.id, board);
      socket.to(`call:${call.id}`).emit('whiteboard:stroke:points', {
        callId: call.id, id: stroke.id, points
      });
    });

    socket.on('whiteboard:undo', (payload) => {
      const call = whiteboardCall(payload?.callId);
      if (!call) return;
      const board = boardOf(call);
      for (let index = board.strokes.length - 1; index >= 0; index -= 1) {
        if (board.strokes[index].from === myId) {
          board.strokes.splice(index, 1);
          break;
        }
      }
      scheduleBoardSave(call.id, board);
      io.to(`call:${call.id}`).emit('whiteboard:state', boardState(call, board));
    });

    socket.on('whiteboard:clear', (payload) => {
      const call = whiteboardCall(payload?.callId);
      if (!call) return;
      const board = boardOf(call);
      board.strokes = [];
      board.elements = [];
      scheduleBoardSave(call.id, board);
      io.to(`call:${call.id}`).emit('whiteboard:state', boardState(call, board));
    });

    socket.on('whiteboard:element:add', async (payload, callback) => {
      const reply = (body) => { if (typeof callback === 'function') callback(body); };
      const call = whiteboardCall(payload?.callId);
      if (!call) return reply({ error: 'La llamada ya terminó.' });
      const board = await ensureBoard(call);
      if (board.elements.length >= MAX_ELEMENTS) {
        return reply({ error: 'La pizarra llegó al máximo de elementos.' });
      }
      const element = cleanElement(payload?.element, board);
      if (!element) {
        return reply({ error: 'El elemento no es válido o la imagen es demasiado grande.' });
      }
      board.elements.push(element);
      scheduleBoardSave(call.id, board);
      socket.to(`call:${call.id}`).emit('whiteboard:element:add', {
        callId: call.id, element
      });
      return reply({ ok: true, element });
    });

    socket.on('whiteboard:element:update', async (payload) => {
      const call = whiteboardCall(payload?.callId);
      if (!call) return;
      const board = await ensureBoard(call);
      const element = board.elements.find((item) => item.id === payload?.id);
      const patch = cleanElementPatch(element, payload?.patch);
      if (!element || !patch) return;
      Object.assign(element, patch);
      scheduleBoardSave(call.id, board);
      socket.to(`call:${call.id}`).emit('whiteboard:element:update', {
        callId: call.id, id: element.id, patch
      });
    });

    socket.on('whiteboard:element:remove', async (payload) => {
      const call = whiteboardCall(payload?.callId);
      if (!call) return;
      const board = await ensureBoard(call);
      const index = board.elements.findIndex((item) => item.id === payload?.id);
      if (index < 0) return;
      const [removed] = board.elements.splice(index, 1);
      scheduleBoardSave(call.id, board);
      socket.to(`call:${call.id}`).emit('whiteboard:element:remove', {
        callId: call.id, id: removed.id
      });
    });

    // Un participante que terminó de abrir cámara/micrófono pide renegociar:
    // así la oferta nunca se pierde si llegó antes de que su RTCPeerConnection existiera.
    socket.on('call:resync', (payload) => {
      const call = calls.get(payload?.callId);
      if (!call || !call.accepted.has(myId)) return;
      io.to(`call:${call.id}`).emit('call:ready', {
        callId: call.id,
        hostId: call.hostId,
        peers: [...call.accepted],
        accepted: [...call.accepted],
        sharing: call.sharing || {},
        states: call.states || {}
      });
    });

    socket.on('call:leave', (payload) => leaveCall(payload?.callId, myId));
    socket.on('call:left', (payload) => leaveCall(payload?.callId, myId));
    socket.on('call:ended', (payload) => endCall(payload?.callId, myId));

    socket.on('watch:join', (payload, callback) => {
      const key = String(payload?.key || 'general');
      socket.join(`watch:${key}`);
      const state = getWatchRoom(key);
      socket.emit('watch:state', state);
      if (typeof callback === 'function') callback(state);
    });

    socket.on('watch:sync', (payload, callback) => {
      const key = String(payload?.key || 'general');
      const state = saveWatchRoom({
        key,
        url: payload?.url || '',
        playing: Boolean(payload?.playing),
        position: payload?.position || 0,
        hostId: myId
      });
      socket.to(`watch:${key}`).emit('watch:state', state);
      if (typeof callback === 'function') callback(null, state);
    });

    socket.on('watch:reaction', (payload) => {
      const key = String(payload?.key || 'general');
      socket.to(`watch:${key}`).emit('watch:reaction', {
        key,
        emoji: String(payload?.emoji || '❤️').slice(0, 16),
        from: myId,
        at: now()
      });
    });

    // ---------- Ubicación compartida (siempre con permiso del dueño) ----------
    socket.on('location:request', (payload, ack) => {
      const ownerId = String(payload?.ownerId || '');
      const done = typeof ack === 'function' ? ack : () => {};
      if (!areFriends(myId, ownerId)) return done({ error: 'Solo puedes pedírselo a un amigo.' });
      io.to(`user:${ownerId}`).emit('location:request', {
        fromId: myId,
        from: publicUser(getUserById(myId)),
        at: now()
      });
      return done({ ok: true });
    });

    socket.on('location:permission', (payload, ack) => {
      const viewerId = String(payload?.viewerId || '');
      const allow = Boolean(payload?.allow);
      const done = typeof ack === 'function' ? ack : () => {};
      if (!areFriends(myId, viewerId)) return done({ error: 'Esa persona no es tu amiga.' });
      if (allow) setLocationShare(myId, viewerId);
      else removeLocationShare(myId, viewerId);

      for (const target of socketsOf(viewerId)) {
        if (allow) target.join(`location:${myId}`);
        else target.leave(`location:${myId}`);
      }
      io.to(`user:${viewerId}`).emit('location:permission', {
        ownerId: myId,
        allow,
        by: publicUser(getUserById(myId))
      });
      io.to(`user:${myId}`).emit('location:shares', {
        sharedWith: locationViewersFor(myId)
      });
      return done({ ok: true });
    });

    socket.on('location:revoke', (payload, ack) => {
      const viewerId = String(payload?.viewerId || '');
      const done = typeof ack === 'function' ? ack : () => {};
      removeLocationShare(myId, viewerId);
      for (const target of socketsOf(viewerId)) target.leave(`location:${myId}`);
      io.to(`user:${viewerId}`).emit('location:permission', {
        ownerId: myId,
        allow: false,
        by: publicUser(getUserById(myId))
      });
      io.to(`user:${myId}`).emit('location:shares', {
        sharedWith: locationViewersFor(myId)
      });
      return done({ ok: true });
    });

    socket.on('location:stopAll', (_payload, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      const viewers = locationViewersFor(myId);
      removeAllLocationShares(myId);
      for (const viewerId of viewers) {
        for (const target of socketsOf(viewerId)) target.leave(`location:${myId}`);
        io.to(`user:${viewerId}`).emit('location:permission', {
          ownerId: myId,
          allow: false,
          by: publicUser(getUserById(myId))
        });
      }
      io.to(`user:${myId}`).emit('location:shares', { sharedWith: [] });
      return done({ ok: true });
    });

    socket.on('location:update', (payload, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      const lat = Number(payload?.lat);
      const lng = Number(payload?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return done({ error: 'Coordenadas inválidas.' });
      }
      if (!locationViewersFor(myId).length) return done({ ok: true, viewers: 0 });

      const last = lastLocationAt.get(socket.id) || 0;
      if (Date.now() - last < 10 * 1000) return done({ ok: true, throttled: true });
      lastLocationAt.set(socket.id, Date.now());

      const position = {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        accuracy: Math.max(0, Math.min(10000, Number(payload?.accuracy) || 0)),
        at: now()
      };
      saveLocation(myId, position);
      io.to(`location:${myId}`).emit('location:update', { ownerId: myId, position });
      return done({ ok: true, viewers: locationViewersFor(myId).length });
    });

    socket.on('location:latest', (payload, ack) => {
      const ownerId = String(payload?.ownerId || '');
      const done = typeof ack === 'function' ? ack : () => {};
      if (!canSeeLocation(myId, ownerId)) return done({ error: 'No tenés permiso para ver esta ubicación.' });
      return done({ ok: true, position: latestLocationFor(ownerId) });
    });

    socket.on('disconnect', () => {
      const wentOffline = removeSocket(myId, socket.id);
      lastLocationAt.delete(socket.id);
      if (wentOffline) stopUpdateReminders(myId);
      if (wentOffline) {
        for (const friendId of friendIds(myId)) {
          io.to(`user:${friendId}`).emit('presence:update', {
            userId: myId,
            online: false,
            status: getStatus(myId)
          });
        }
      }
      // En Android pueden coexistir el socket del WebView y el del servicio
      // nativo. Si solo cayó uno, no cortamos el timbre de la llamada entrante.
      if (wentOffline) {
        for (const callId of [...calls.keys()]) {
          if (calls.get(callId)?.peers.has(myId)) leaveCall(callId, myId);
        }
      }
    });
  });
}
