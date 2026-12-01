import { memo, useEffect, useRef, useState } from 'react';
import {
  AppWindow,
  ChevronUp,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  Pencil,
  Phone,
  PhoneOff,
  ScreenShare,
  ScreenShareOff,
  Send,
  Users,
  Video,
  VideoOff,
  Volume2,
  X
} from 'lucide-react';
import { getSocket } from '../socket.js';
import { RtcManager } from '../rtc.js';
import { cx } from '../utils.js';
import Avatar from './Avatar.jsx';
import Whiteboard from './Whiteboard.jsx';

const MAX_CALL_PARTICIPANTS = 5;
const FILTERS = [
  { id: 'natural', label: 'Natural', css: 'none' },
  { id: 'bn', label: 'B/N', css: 'grayscale(1)' },
  { id: 'sepia', label: 'Sepia', css: 'sepia(.75) saturate(1.2)' },
  { id: 'frio', label: 'Frío', css: 'hue-rotate(175deg) saturate(1.15)' },
  { id: 'calido', label: 'Cálido', css: 'sepia(.25) hue-rotate(330deg)' }
];

function filterCss(id, blur) {
  const base = FILTERS.find((item) => item.id === id)?.css || 'none';
  const parts = [];
  if (base && base !== 'none') parts.push(base);
  if (blur > 0) parts.push(`blur(${blur}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

function formatDuration(totalSeconds) {
  const total = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function sourceKind(source) {
  if (source?.kind === 'screen' || source?.kind === 'window') return source.kind;
  return String(source?.id || '').startsWith('window:') ? 'window' : 'screen';
}

// El audio va en su propio elemento: si el video se pierde o se reemplaza al
// compartir pantalla, la voz del otro sigue sonando igual.
const RemoteAudio = memo(function RemoteAudio({ stream }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    if (element.srcObject !== (stream || null)) element.srcObject = stream || null;
    element.muted = false;
    const play = () => { element.play().catch(() => {}); };
    play();
    const retry = () => play();
    element.addEventListener('loadeddata', retry);
    element.addEventListener('canplay', retry);
    const tracks = stream?.getAudioTracks?.() || [];
    // addEventListener para no pisar el onunmute que usa RtcManager.
    tracks.forEach((track) => track.addEventListener?.('unmute', retry));
    return () => {
      element.removeEventListener('loadeddata', retry);
      element.removeEventListener('canplay', retry);
      tracks.forEach((track) => track.removeEventListener?.('unmute', retry));
    };
  }, [stream]);
  return <audio ref={ref} autoPlay playsInline data-remote="1" />;
});

const VideoTile = memo(function VideoTile({
  stream,
  name,
  user,
  muted = false,
  remote = false,
  mirror = false,
  sharing = false,
  micMuted = false,
  cameraOff = false,
  you = false,
  contain = false
}) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    if (element.srcObject !== (stream || null)) element.srcObject = stream || null;
    const retry = () => { if (stream && element.paused) element.play().catch(() => {}); };
    // El autoplay con audio puede estar bloqueado hasta que el usuario interactúa.
    retry();
    element.addEventListener('loadeddata', retry);
    element.addEventListener('canplay', retry);
    return () => {
      element.removeEventListener('loadeddata', retry);
      element.removeEventListener('canplay', retry);
    };
  }, [stream]);

  const hasVideo = Boolean(stream?.getVideoTracks?.().length) && !cameraOff;
  return (
    <div className={cx('call-tile', contain && 'is-stage', !hasVideo && 'is-blank')}>
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={muted}
        data-remote={remote ? '1' : undefined}
        className={cx('call-tile-video', !hasVideo && 'is-hidden', mirror && 'mirror', contain && 'contain')}
      />
      {!hasVideo && (
        <span className="call-tile-avatar"><Avatar user={user} size="xl" /></span>
      )}
      {you && <span className="call-chip call-chip-you">Vos</span>}
      {sharing && (
        <span className="call-chip call-chip-share">
          <ScreenShare size={12} /> {contain ? 'Presentando' : 'Presenta'}
        </span>
      )}
      <div className="call-tile-bar">
        {micMuted && <span className="call-mic-off" title="Micrófono silenciado"><MicOff size={13} /></span>}
        <span className="call-tile-name">{name || 'Participante'}</span>
      </div>
    </div>
  );
});

const DockButton = memo(function DockButton({
  icon: Icon,
  label,
  active = false,
  danger = false,
  badge = 0,
  disabled = false,
  onClick,
  title
}) {
  const text = title || label;
  return (
    <button
      type="button"
      className={cx('call-dock-btn', active && 'active', danger && 'danger')}
      onClick={onClick}
      disabled={disabled}
      title={text}
      aria-label={text}
      aria-pressed={active ? 'true' : undefined}
    >
      <span className="call-dock-icon">
        <Icon size={20} strokeWidth={2} />
        {badge > 0 && <span className="call-dock-badge">{badge > 99 ? '99+' : badge}</span>}
      </span>
      <span className="call-dock-label">{label}</span>
    </button>
  );
});

export default function CallOverlay({ call, me, friends, onClose }) {
  const [active, setActive] = useState(call?.status !== 'incoming');
  const [peerIds, setPeerIds] = useState(call?.peers || []);
  const [localStream, setLocalStream] = useState(null);
  const [cameraPreview, setCameraPreview] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [sharingUsers, setSharingUsers] = useState({});
  const [peerStates, setPeerStates] = useState({});
  const [minimized, setMinimized] = useState(false);
  const [filter, setFilter] = useState('natural');
  const [blur, setBlur] = useState(0);
  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState('');
  const [unread, setUnread] = useState(0);
  const [panel, setPanel] = useState(null);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sources, setSources] = useState([]);
  const [sourceTab, setSourceTab] = useState('screen');
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [pickerError, setPickerError] = useState('');
  const [shareLabel, setShareLabel] = useState('');
  const [hostId, setHostId] = useState(call?.hostId || call?.from?.id || null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  const rtcRef = useRef(null);
  const screenRef = useRef(null);
  const cameraRef = useRef(null);
  const micRef = useRef(null);
  const localStreamRef = useRef(null);
  const pipelineRef = useRef(null);
  const mixRef = useRef(null);
  const sharingRef = useRef(false);
  const cameraOffRef = useRef(false);
  const appliedFilterKey = useRef('');
  const startedAtRef = useRef(Date.now());
  const panelRef = useRef(panel);
  const chatListRef = useRef(null);

  const callId = call?.callId;

  useEffect(() => {
    panelRef.current = panel;
    if (panel === 'chat') setUnread(0);
  }, [panel]);

  useEffect(() => {
    setWhiteboardOpen(false);
    setPanel(null);
    setMinimized(false);
    setFilter('natural');
    setBlur(0);
    setSharingUsers({});
    setPeerStates({});
  }, [callId]);

  useEffect(() => {
    if (!active) return undefined;
    startedAtRef.current = Date.now();
    setElapsed(0);
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [active, callId]);

  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(''), 9000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!chat.length || panel !== 'chat') return;
    const list = chatListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat.length, panel]);

  const userOf = (id) => (id === me?.id ? me : (friends || []).find((friend) => friend.id === id));
  const nameOf = (id) => {
    if (id === me?.id) return me?.displayName || 'Vos';
    return userOf(id)?.displayName || 'Participante';
  };

  function stopFilterPipeline() {
    const pipeline = pipelineRef.current;
    if (!pipeline) return;
    cancelAnimationFrame(pipeline.raf);
    if (pipeline.hidden) {
      pipeline.hidden.srcObject = null;
      pipeline.hidden.pause?.();
    }
    pipeline.track?.stop();
    if (pipeline.canvas) {
      pipeline.canvas.width = 0;
      pipeline.canvas.height = 0;
    }
    pipelineRef.current = null;
  }

  function stopMix() {
    const mix = mixRef.current;
    mixRef.current = null;
    if (!mix) return;
    try { mix.track?.stop?.(); } catch { /* ya detenido */ }
    try { mix.ctx?.close?.(); } catch { /* ya cerrado */ }
  }

  function outboundAudioTracks() {
    const mixed = mixRef.current?.track;
    if (mixed) return [mixed];
    return micRef.current ? [micRef.current] : [];
  }

  async function sendVideoTrack(track) {
    if (!track) return;
    const next = new MediaStream([...outboundAudioTracks(), track]);
    await rtcRef.current?.replaceVideoTrack(track, next);
    localStreamRef.current = next;
    setLocalStream(next);
  }

  async function restoreOriginalTrack() {
    const camera = cameraRef.current?.readyState === 'live' ? cameraRef.current : null;
    if (!camera) return;
    if (localStreamRef.current?.getVideoTracks()[0] === camera) return;
    stopFilterPipeline();
    await sendVideoTrack(camera);
  }

  async function applyFilterPipeline() {
    const css = filterCss(filter, blur);
    if (css === 'none') {
      // Volver a Natural debe devolver la cámara real al stream enviado.
      if (!sharingRef.current && !cameraOffRef.current) await restoreOriginalTrack();
      stopFilterPipeline();
      return;
    }
    if (sharingRef.current || cameraOffRef.current) {
      stopFilterPipeline();
      return;
    }
    const camera = cameraRef.current;
    if (!camera || camera.readyState !== 'live') return;
    if (typeof document === 'undefined' || !document.createElement('canvas').captureStream) {
      setError('Este dispositivo no puede aplicar filtros al video que envías.');
      return;
    }

    stopFilterPipeline();
    const canvas = document.createElement('canvas');
    const hidden = document.createElement('video');
    hidden.muted = true;
    hidden.playsInline = true;
    hidden.autoplay = true;
    hidden.srcObject = new MediaStream([camera]);
    await hidden.play();
    const settings = camera.getSettings?.() || {};
    canvas.width = Math.max(2, Number(settings.width) || 640);
    canvas.height = Math.max(2, Number(settings.height) || 480);
    const context = canvas.getContext('2d');
    context.filter = css;
    let raf = 0;
    const draw = () => {
      if (hidden.readyState >= 2) {
        context.drawImage(hidden, 0, 0, canvas.width, canvas.height);
      }
      raf = requestAnimationFrame(draw);
    };
    draw();

    const track = canvas.captureStream(24).getVideoTracks()[0];
    if (!track) {
      cancelAnimationFrame(raf);
      return;
    }
    pipelineRef.current = { canvas, hidden, raf, track };
    await sendVideoTrack(track);
  }

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    sharingRef.current = sharing;
  }, [sharing]);

  useEffect(() => {
    cameraOffRef.current = cameraOff;
  }, [cameraOff]);

  useEffect(() => {
    if (!callId || !active) return undefined;
    let disposed = false;
    let stream = null;

    async function start() {
      const wantsVideo = call?.video !== false;
      // Resolución y cuadros moderados: la voz va primero y la batería dura más.
      // Prioridad: voz en vivo con el menor retardo posible. La supresión de ruido
      // y la ganancia automática agregan buffers en Chrome/Android; las desactivamos
      // y pedimos el buffer de captura mínimo que soporte el dispositivo.
      const audio = {
        echoCancellation: true,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: { ideal: 1 },
        sampleRate: { ideal: 48000 },
        latency: { ideal: 0 }
      };
      const video = wantsVideo
        ? { width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30, max: 30 } }
        : false;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio, video });
      } catch (err) {
        setError(`No se pudo abrir cámara/micrófono: ${err.message}. Se usará solo audio.`);
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio, video: false });
        } catch (err2) {
          setError(`No se pudo abrir el micrófono: ${err2.message}`);
          return;
        }
      }
      if (disposed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      micRef.current = stream.getAudioTracks()[0] || null;
      cameraRef.current = stream.getVideoTracks()[0] || null;
      setCameraPreview(cameraRef.current ? new MediaStream([cameraRef.current]) : null);
      setLocalStream(stream);
      const rtc = new RtcManager({
        socket: getSocket(),
        callId,
        myId: me.id,
        localStream: null,
        onTrack: (id, remote) => setRemoteStreams((current) => ({ ...current, [id]: remote })),
        onError: (err) => setError(err.message)
      });
      rtcRef.current = rtc;
      // No conectamos con `peerIds` acá: ese listado incluye a los invitados que todavía
      // no aceptaron. Las conexiones se crean con `call:ready`, que trae solo aceptados.
      rtc.setLocalStream(stream);
      getSocket()?.emit('call:resync', { callId });
    }

    start();
    return () => {
      disposed = true;
      stopFilterPipeline();
      stopMix();
      rtcRef.current?.destroy();
      rtcRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());
      screenRef.current?.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      screenRef.current = null;
      localStreamRef.current = null;
      cameraRef.current = null;
      micRef.current = null;
      appliedFilterKey.current = '';
      setLocalStream(null);
      setCameraPreview(null);
      setRemoteStreams({});
    };
    // peerIds se sincroniza con call:ready, no debe reiniciar el media.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callId, active]);

  useEffect(() => {
    if (!callId || !active) return;
    const cameraKey = cameraRef.current?.id || 'none';
    const key = `${callId}:${cameraKey}:${filter}:${blur}:${sharing}:${cameraOff}`;
    if (appliedFilterKey.current === key) return;
    appliedFilterKey.current = key;
    applyFilterPipeline().catch((err) => setError(`No se pudo aplicar el filtro: ${err.message}`));
  }, [callId, active, filter, blur, sharing, cameraOff, localStream]);

  useEffect(() => {
    if (!callId || !active) return;
    getSocket()?.emit('call:state', { callId, muted, cameraOff });
  }, [callId, active, muted, cameraOff]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !callId) return undefined;

    function onReady(payload) {
      if (payload?.callId !== callId) return;
      const ids = payload.peers || [];
      if (payload.hostId) setHostId(payload.hostId);
      setPeerIds(ids);
      if (payload.sharing) setSharingUsers(payload.sharing);
      if (payload.states) setPeerStates(payload.states);
      // syncPeers ya crea las conexiones nuevas y dispara onnegotiationneeded
      // cuando hay pistas pendientes. Llamar a renegotiate acá generaba offers
      // duplicados y dejaba a dos participantes sin audio/video.
      rtcRef.current?.syncPeers(ids);
    }
    function onLeft(payload) {
      if (payload?.callId !== callId || !payload.userId) return;
      if (payload.hostId) setHostId(payload.hostId);
      setPeerIds((current) => {
        const next = current.filter((id) => id !== payload.userId);
        rtcRef.current?.syncPeers(next);
        return next;
      });
      setRemoteStreams((current) => {
        const next = { ...current };
        delete next[payload.userId];
        return next;
      });
      setSharingUsers((current) => {
        if (!(payload.userId in current)) return current;
        const next = { ...current };
        delete next[payload.userId];
        return next;
      });
      setPeerStates((current) => {
        if (!(payload.userId in current)) return current;
        const next = { ...current };
        delete next[payload.userId];
        return next;
      });
    }
    function onInvite(payload) {
      if (payload?.callId !== callId) return;
      // Solo actualizamos la lista visible. WebRTC espera al `call:ready` de la
      // aceptación para no enviar ofertas a alguien que aún no está en la sala.
      setPeerIds((current) => [...new Set([...current, ...(payload.peers || [])])]);
    }
    function onEnded(payload) {
      if (!payload || payload.callId === callId) onClose();
    }
    function onChat(message) {
      if (message?.callId !== callId) return;
      setChat((current) => [...current.filter((item) => item.id !== message.id), message].slice(-50));
      if (message.from !== me?.id && panelRef.current !== 'chat') {
        setUnread((current) => Math.min(99, current + 1));
      }
    }
    function onChatHistory(payload) {
      if (payload?.callId !== callId) return;
      setChat(payload.messages || []);
    }
    function onShare(payload) {
      if (payload?.callId !== callId || !payload.userId) return;
      setSharingUsers((current) => {
        const next = { ...current };
        if (payload.sharing) next[payload.userId] = payload.label || 'Pantalla';
        else delete next[payload.userId];
        return next;
      });
    }
    function onPeerState(payload) {
      if (payload?.callId !== callId || !payload.userId) return;
      setPeerStates((current) => ({
        ...current,
        [payload.userId]: {
          muted: Boolean(payload.muted),
          cameraOff: Boolean(payload.cameraOff)
        }
      }));
    }

    socket.on('call:invite', onInvite);
    socket.on('call:ready', onReady);
    socket.on('call:left', onLeft);
    socket.on('call:ended', onEnded);
    socket.on('call:chat', onChat);
    socket.on('call:chat:history', onChatHistory);
    socket.on('call:share', onShare);
    socket.on('call:state', onPeerState);
    return () => {
      socket.off('call:invite', onInvite);
      socket.off('call:ready', onReady);
      socket.off('call:left', onLeft);
      socket.off('call:ended', onEnded);
      socket.off('call:chat', onChat);
      socket.off('call:chat:history', onChatHistory);
      socket.off('call:share', onShare);
      socket.off('call:state', onPeerState);
    };
  }, [callId, onClose]);

  function accept() {
    getSocket()?.emit('call:accept', { callId });
    setActive(true);
    setError('');
    // Aprovechamos el toque de "Aceptar" para desbloquear el autoplay de audio.
    setTimeout(() => enableRemoteAudio(), 300);
  }

  function reject() {
    getSocket()?.emit('call:reject', { callId });
    onClose();
  }

  function hangup() {
    // Salir no corta la sala: los demás siguen hablando.
    getSocket()?.emit('call:share', { callId, sharing: false });
    getSocket()?.emit('call:leave', { callId });
    onClose();
  }

  function endRoom() {
    getSocket()?.emit('call:ended', { callId });
    onClose();
  }

  function toggleMute() {
    const next = !muted;
    if (micRef.current) micRef.current.enabled = !next;
    if (mixRef.current?.track) mixRef.current.track.enabled = !next;
    localStreamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  }

  async function enableCamera() {
    screenRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    screenRef.current = null;
    let camera = cameraRef.current?.readyState === 'live' ? cameraRef.current : null;
    if (!camera) {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30, max: 30 } }
      });
      camera = stream.getVideoTracks()[0];
      cameraRef.current = camera;
    }
    camera.enabled = true;
    cameraOffRef.current = false;
    setCameraPreview(new MediaStream([camera]));
    const next = new MediaStream([...outboundAudioTracks(), camera]);
    await rtcRef.current?.replaceVideoTrack(camera, next);
    localStreamRef.current = next;
    setLocalStream(next);
    setCameraOff(false);
    setError('');
  }

  async function toggleCamera() {
    if (sharing) {
      setError('Detené la presentación para volver a usar la cámara.');
      return;
    }
    if (!cameraOff) {
      localStreamRef.current?.getVideoTracks().forEach((track) => { track.enabled = false; });
      setCameraOff(true);
      return;
    }
    try {
      await enableCamera();
    } catch (err) {
      setError(`No se pudo volver a abrir la cámara: ${err.message}`);
    }
  }

  async function applyScreenAudio(screenStream) {
    const screenAudio = screenStream.getAudioTracks()[0] || null;
    if (!screenAudio) {
      // La fuente nueva no trae sonido (por ejemplo una ventana): volvemos al
      // micrófono para no dejar sonando el audio de la fuente anterior.
      if (mixRef.current) await restoreMicrophone();
      return;
    }
    const mic = micRef.current;
    if (!mic) {
      await rtcRef.current?.replaceAudioTrack(screenAudio);
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      await rtcRef.current?.replaceAudioTrack(screenAudio);
      return;
    }
    try {
      stopMix();
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
      const destination = ctx.createMediaStreamDestination();
      ctx.createMediaStreamSource(new MediaStream([mic])).connect(destination);
      ctx.createMediaStreamSource(new MediaStream([screenAudio])).connect(destination);
      const track = destination.stream.getAudioTracks()[0];
      mixRef.current = { ctx, destination, track };
      await rtcRef.current?.replaceAudioTrack(track);
    } catch {
      stopMix();
      await rtcRef.current?.replaceAudioTrack(screenAudio);
    }
  }

  async function restoreMicrophone() {
    const mix = mixRef.current;
    mixRef.current = null;
    const mic = micRef.current || null;
    await rtcRef.current?.replaceAudioTrack(mic);
    if (mic) {
      // El stream local también vuelve al micrófono: si entra alguien nuevo
      // mientras compartimos, recibe la voz y no una mezcla ya detenida.
      const video = localStreamRef.current?.getVideoTracks()[0] || null;
      const next = new MediaStream(video ? [mic, video] : [mic]);
      localStreamRef.current = next;
      setLocalStream(next);
    }
    if (!mix) return;
    try { mix.track?.stop?.(); } catch { /* ya detenido */ }
    try { mix.ctx?.close?.(); } catch { /* ya cerrado */ }
  }

  async function commitScreenStream(stream, label) {
    const track = stream.getVideoTracks()[0];
    if (!track) throw new Error('La fuente elegida no tiene imagen.');
    const previous = screenRef.current;
    if (previous) {
      previous.getTracks().forEach((item) => {
        item.onended = null;
        item.stop();
      });
    }
    screenRef.current = stream;
    sharingRef.current = true;
    const next = new MediaStream([...outboundAudioTracks(), track]);
    await rtcRef.current?.replaceVideoTrack(track, next);
    localStreamRef.current = next;
    setLocalStream(next);
    await applyScreenAudio(stream);
    setSharing(true);
    setShareLabel(label);
    setSharingUsers((current) => ({ ...current, [me.id]: label }));
    setPanel(null);
    setMinimized(false);
    setPickerOpen(false);
    setPickerError('');
    getSocket()?.emit('call:share', { callId, sharing: true, label });
    if (!stream.getAudioTracks().length) {
      setError('Se comparte la imagen. Tu micrófono sigue activo para que te escuchen.');
    } else {
      setError('');
    }
    track.onended = () => {
      screenRef.current = null;
      stopScreenShare();
    };
  }

  async function stopScreenShare() {
    const screen = screenRef.current;
    screenRef.current = null;
    if (screen) {
      screen.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
    }
    sharingRef.current = false;
    setSharing(false);
    setShareLabel('');
    setSharingUsers((current) => {
      if (!(me?.id in current)) return current;
      const next = { ...current };
      delete next[me.id];
      return next;
    });
    getSocket()?.emit('call:share', { callId, sharing: false });
    try {
      await enableCamera();
    } catch (err) {
      setError(`No se pudo restaurar la cámara: ${err.message}`);
    }
    await restoreMicrophone();
    setError('');
  }

  async function loadSources() {
    if (!window.electronAPI?.getSources) return;
    setSourcesLoading(true);
    setPickerError('');
    try {
      const list = await window.electronAPI.getSources();
      const clean = (Array.isArray(list) ? list : [])
        .map((source) => ({ ...source, kind: sourceKind(source) }))
        .filter((source) => source.id);
      setSources(clean);
      const hasScreens = clean.some((source) => source.kind === 'screen');
      const hasWindows = clean.some((source) => source.kind === 'window');
      if (!hasScreens && hasWindows) setSourceTab('window');
    } catch (err) {
      setPickerError(`No se pudieron listar las pantallas: ${err.message}`);
    } finally {
      setSourcesLoading(false);
    }
  }

  function openSharePicker() {
    if (sharing) {
      // Con una presentación activa, el mismo botón permite cambiar de fuente.
      setMinimized(false);
      setPickerOpen(true);
      loadSources();
      return;
    }
    if (window.electronAPI?.getSources) {
      setMinimized(false);
      setPickerOpen(true);
      loadSources();
      return;
    }
    if (navigator.mediaDevices?.getDisplayMedia) {
      startBrowserShare();
      return;
    }
    setError('En este dispositivo no se puede compartir pantalla. Usá Heph para PC.');
  }

  async function startBrowserShare() {
    setError('');
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            displaySurface: 'monitor',
            frameRate: { ideal: 30, max: 30 }
          },
          audio: {
            systemAudio: 'include',
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          },
          preferCurrentTab: false,
          selfBrowserSurface: 'exclude',
          surfaceSwitching: 'include',
          systemAudio: 'include'
        });
      } catch {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      }
      await commitScreenStream(stream, 'Pantalla');
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'AbortError') return;
      setError(`No se pudo compartir la pantalla: ${err.message}`);
    }
  }

  async function startElectronShare(source) {
    setPickerError('');
    setError('');
    try {
      const kind = sourceKind(source);
      const video = {
        mandatory: {
          chromeMediaSource: 'desktop',
          chromeMediaSourceId: source.id,
          maxWidth: 1920,
          maxHeight: 1080,
          maxFrameRate: 30
        }
      };
      let stream;
      if (kind === 'screen') {
        try {
          // En Windows/Mac el audio del sistema viaja con la pantalla completa.
          stream = await navigator.mediaDevices.getUserMedia({
            video,
            audio: {
              mandatory: {
                chromeMediaSource: 'desktop',
                chromeMediaSourceId: source.id
              }
            }
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
        }
      } else {
        // Una ventana o aplicación se comparte sin audio para no mezclar el sonido
        // de otras ventanas; el micrófono sigue activo.
        stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
      }
      const label = source.name || (kind === 'screen' ? 'Pantalla completa' : 'Aplicación');
      await commitScreenStream(stream, label);
    } catch (err) {
      setPickerError(`No se pudo compartir: ${err.message}`);
    }
  }

  function enableRemoteAudio() {
    document.querySelectorAll('audio[data-remote="1"]').forEach((element) => {
      element.muted = false;
      element.play().catch(() => {});
    });
    // Los videos quedan silenciados a propósito: el audio va por <audio>.
    document.querySelectorAll('video[data-remote="1"]').forEach((element) => {
      element.play().catch(() => {});
    });
  }

  useEffect(() => {
    if (!active) return undefined;
    // El autoplay con sonido necesita un gesto previo (aceptar/invitar).
    // Reintentamos al entrar y cada vez que se suma otra persona.
    const timer = setTimeout(() => enableRemoteAudio(), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, peerIds.length, remoteStreams]);

  function sendChat() {
    const text = chatText.trim();
    if (!text || !callId) return;
    const socket = getSocket();
    if (!socket?.connected) {
      setError('Chat no disponible: sin conexión con el servidor.');
      return;
    }
    socket.emit('call:chat', { callId, text }, (error, message) => {
      if (error) {
        setError(error.message || 'No se pudo enviar el mensaje.');
        return;
      }
      if (message?.callId === callId) {
        setChat((current) => [...current.filter((item) => item.id !== message.id), message].slice(-50));
      }
    });
    setChatText('');
    setError('');
  }

  function inviteFriend(friendId) {
    if (!friendId || roomFull) return;
    getSocket()?.emit('call:invite', { callId, to: [friendId], video: call?.video !== false }, (response) => {
      if (response?.error) setError(response.error);
    });
  }

  function togglePanel(name) {
    setPanel((current) => (current === name ? null : name));
    if (name === 'chat') setUnread(0);
  }

  function toggleWhiteboard() {
    setWhiteboardOpen((current) => !current);
    setPanel(null);
  }

  if (!call) return null;

  if (!active) {
    return (
      <div className="overlay call-incoming-overlay">
        <div className="call-incoming">
          <div className="call-incoming-avatar">
            <span className="call-incoming-ring" />
            <Avatar user={call.from} size="xl" />
          </div>
          <span className="call-incoming-kicker">Llamada entrante de Heph</span>
          <h2>{call.from?.displayName || 'Un amigo'}</h2>
          <p className="tiny muted">{call?.video === false ? 'Llamada de voz' : 'Videollamada'}</p>
          {error && <div className="error-box">{error}</div>}
          <div className="call-incoming-actions">
            <button type="button" className="call-round danger" onClick={reject} title="Rechazar">
              <PhoneOff size={22} />
              <span>Rechazar</span>
            </button>
            <button type="button" className="call-round accept" onClick={accept} title="Aceptar">
              <Phone size={22} />
              <span>Aceptar</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const peopleIds = [...new Set([...(me?.id ? [me.id] : []), ...peerIds])];
  const others = peopleIds.filter((id) => id !== me?.id);
  const peopleInRoom = Math.max(1, peerIds.length || 0);
  const isHost = hostId === me?.id || (!hostId && call?.from?.id === me?.id);
  const roomFull = peopleInRoom >= MAX_CALL_PARTICIPANTS;
  const inviteable = (friends || []).filter((friend) => !peopleIds.includes(friend.id));

  const sharingIds = Object.keys(sharingUsers);
  const stageSharerId = sharing
    ? me?.id
    : sharingIds.find((id) => id !== me?.id && (peopleIds.includes(id) || remoteStreams[id])) || null;
  const stageStream = stageSharerId === me?.id ? localStream : remoteStreams[stageSharerId];
  const stageName = stageSharerId === me?.id ? 'Tu pantalla' : `${nameOf(stageSharerId)}`;
  const stageLabel = sharingUsers[stageSharerId] || '';

  const localTileStream = sharing ? cameraPreview : localStream;
  const tiles = [
    <VideoTile
      key="me"
      stream={localTileStream}
      name={me?.displayName || 'Vos'}
      user={me}
      muted
      mirror={!sharing}
      sharing={sharing}
      micMuted={muted}
      cameraOff={cameraOff}
      you
    />,
    ...others.map((id) => (
      <VideoTile
        key={id}
        stream={remoteStreams[id]}
        name={nameOf(id)}
        user={userOf(id)}
        remote
        muted
        sharing={Boolean(sharingUsers[id])}
        micMuted={Boolean(peerStates[id]?.muted)}
        cameraOff={Boolean(peerStates[id]?.cameraOff)}
      />
    ))
  ];

  const filmstrip = [
    <VideoTile
      key="me"
      stream={sharing ? cameraPreview : localStream}
      name={me?.displayName || 'Vos'}
      user={me}
      muted
      mirror={!sharing}
      micMuted={muted}
      cameraOff={cameraOff}
      you
    />,
    ...others
      .filter((id) => id !== stageSharerId)
      .map((id) => (
        <VideoTile
          key={id}
          stream={remoteStreams[id]}
          name={nameOf(id)}
          user={userOf(id)}
          remote
          muted
          sharing={Boolean(sharingUsers[id])}
          micMuted={Boolean(peerStates[id]?.muted)}
          cameraOff={Boolean(peerStates[id]?.cameraOff)}
        />
      ))
  ];

  const remoteAudios = others.map((id) => (
    <RemoteAudio key={`audio-${id}`} stream={remoteStreams[id]} />
  ));

  const tileCount = 1 + others.length;
  const gridClass = tileCount <= 1 ? 'solo' : tileCount === 2 ? 'duo' : tileCount <= 4 ? 'quad' : 'many';
  const showStage = Boolean(stageSharerId) || whiteboardOpen;
  const filteredSources = sources.filter((source) => sourceKind(source) === sourceTab);

  if (minimized) {
    // Los videos siguen montados (fuera de pantalla) para que el audio no se corte.
    return (
      <>
        <div className="call-media-hidden" aria-hidden="true">{tiles}</div>
        {remoteAudios}
        <div className="call-mini">
          <button type="button" className="call-mini-main" onClick={() => setMinimized(false)} title="Volver a la llamada">
            <span className="call-live-dot" />
            <span className="call-mini-time">{formatDuration(elapsed)}</span>
            <span className="call-mini-people">{peopleInRoom} en llamada</span>
          </button>
          <button type="button" className={cx('call-mini-btn', muted && 'danger')} title={muted ? 'Activar micrófono' : 'Silenciar'} onClick={toggleMute}>
            {muted ? <MicOff size={17} /> : <Mic size={17} />}
          </button>
          <button type="button" className={cx('call-mini-btn', cameraOff && 'danger')} title={cameraOff ? 'Activar cámara' : 'Apagar cámara'} onClick={toggleCamera}>
            {cameraOff ? <VideoOff size={17} /> : <Video size={17} />}
          </button>
          <button type="button" className={cx('call-mini-btn', sharing && 'active')} title="Compartir pantalla" onClick={openSharePicker}>
            <ScreenShare size={17} />
          </button>
          <button type="button" className="call-mini-btn call-mini-leave" title="Salir de la llamada" onClick={hangup}>
            <PhoneOff size={17} />
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="overlay call-overlay">
      {remoteAudios}
      <div className="call-shell">
        <header className="call-topbar">
          <div className="call-topbar-left">
            <span className="call-live-dot" />
            <strong>Llamada de Heph</strong>
            <span className="call-timer">{formatDuration(elapsed)}</span>
            <span className="call-top-sep" />
            <span className="call-top-people"><Users size={14} /> {peopleInRoom}</span>
            {sharing && <span className="call-top-sharing"><ScreenShare size={13} /> Presentando</span>}
          </div>
          <div className="call-topbar-right">
            <button
              type="button"
              className="call-top-btn"
              title="Minimizar y seguir usando Heph"
              onClick={() => setMinimized(true)}
            >
              <Minimize2 size={18} />
            </button>
          </div>
        </header>

        <div className="call-body">
          <main className={cx('call-stage', showStage && 'has-stage')}>
            {whiteboardOpen ? (
              <Whiteboard
                callId={callId}
                myId={me?.id}
                onClose={() => setWhiteboardOpen(false)}
              />
            ) : stageSharerId ? (
              <div className="call-share-stage">
                <VideoTile
                  stream={stageStream}
                  name={stageName}
                  user={userOf(stageSharerId)}
                  muted
                  remote={stageSharerId !== me?.id}
                  sharing
                  contain
                />
                <div className="call-share-banner">
                  <span className="call-share-banner-icon"><ScreenShare size={16} /></span>
                  <span className="call-share-banner-text">
                    <strong>{stageSharerId === me?.id ? 'Estás presentando' : `${nameOf(stageSharerId)} está presentando`}</strong>
                    {stageLabel && <span className="tiny muted">{stageLabel}</span>}
                  </span>
                  {stageSharerId === me?.id && (
                    <span className="call-share-banner-actions">
                      <button type="button" onClick={openSharePicker}>Cambiar</button>
                      <button type="button" className="danger" onClick={stopScreenShare}>Detener</button>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className={cx('call-grid', gridClass)}>{tiles}</div>
            )}

            {showStage && !whiteboardOpen && <div className="call-filmstrip">{filmstrip}</div>}
            {showStage && whiteboardOpen && <div className="call-filmstrip call-filmstrip-board">{filmstrip}</div>}

            {error && (
              <div className="call-error" role="status">
                <span>{error}</span>
                <button type="button" onClick={() => setError('')} title="Cerrar aviso"><X size={14} /></button>
              </div>
            )}
          </main>

          {panel && (
            <aside className={cx('call-panel', `call-panel-${panel}`)}>
              <header className="call-panel-head">
                <div className="call-panel-tabs">
                  <button
                    type="button"
                    className={cx(panel === 'people' && 'active')}
                    onClick={() => setPanel('people')}
                  >
                    <Users size={16} /> Personas <span>{peopleInRoom}</span>
                  </button>
                  <button
                    type="button"
                    className={cx(panel === 'chat' && 'active')}
                    onClick={() => { setPanel('chat'); setUnread(0); }}
                  >
                    <MessageSquare size={16} /> Chat
                    {unread > 0 && <b className="call-panel-badge">{unread}</b>}
                  </button>
                </div>
                <button type="button" className="call-panel-close" onClick={() => setPanel(null)} title="Cerrar panel">
                  <X size={18} />
                </button>
              </header>

              {panel === 'people' ? (
                <div className="call-people">
                  <div className="call-person">
                    <Avatar user={me} size="sm" />
                    <span className="call-person-info">
                      <strong>{me?.displayName || 'Vos'}</strong>
                      <span className="tiny muted">Vos{isHost ? ' · Anfitrión' : ''}</span>
                    </span>
                    <span className={cx('call-person-state', muted && 'off')}>
                      {muted ? <MicOff size={15} /> : <Mic size={15} />}
                    </span>
                  </div>
                  {others.map((id) => {
                    const state = peerStates[id] || {};
                    return (
                      <div className="call-person" key={id}>
                        <Avatar user={userOf(id)} size="sm" />
                        <span className="call-person-info">
                          <strong>{nameOf(id)}</strong>
                          <span className="tiny muted">
                            {id === hostId ? 'Anfitrión' : 'En la llamada'}
                            {sharingUsers[id] ? ' · Presentando' : ''}
                          </span>
                        </span>
                        <span className={cx('call-person-state', state.muted && 'off')}>
                          {sharingUsers[id] ? <ScreenShare size={15} /> : state.muted ? <MicOff size={15} /> : <Mic size={15} />}
                        </span>
                      </div>
                    );
                  })}

                  <div className="call-invite-block">
                    <h4>Invitar a la llamada</h4>
                    {roomFull ? (
                      <p className="tiny muted">La sala está llena: hasta {MAX_CALL_PARTICIPANTS} participantes.</p>
                    ) : inviteable.length === 0 ? (
                      <p className="tiny muted">Todos tus amigos ya están acá.</p>
                    ) : (
                      <div className="call-invite-list">
                        {inviteable.map((friend) => (
                          <button
                            key={friend.id}
                            type="button"
                            className="call-invite-item"
                            onClick={() => inviteFriend(friend.id)}
                            disabled={roomFull}
                          >
                            <Avatar user={friend} size="sm" />
                            <span>{friend.displayName}</span>
                            <span className="call-invite-plus">+</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {isHost && (
                    <button type="button" className="call-end-room" onClick={endRoom}>
                      <PhoneOff size={16} /> Finalizar para todos
                    </button>
                  )}
                </div>
              ) : (
                <div className="call-chat-panel">
                  <div className="call-chat-list" ref={chatListRef}>
                    {chat.length === 0 && (
                      <div className="call-chat-empty">
                        <MessageSquare size={26} />
                        <span>Escribí a todos los que están en la llamada.</span>
                      </div>
                    )}
                    {chat.map((message, index) => (
                      <div
                        key={`${message.at || ''}-${index}`}
                        className={cx('call-chat-msg', message.from === me?.id && 'mine')}
                      >
                        <strong>{message.user?.displayName || nameOf(message.from) || 'Participante'}</strong>
                        <span>{message.text}</span>
                      </div>
                    ))}
                  </div>
                  <form
                    className="call-chat-compose"
                    onSubmit={(event) => { event.preventDefault(); sendChat(); }}
                  >
                    <input
                      type="text"
                      value={chatText}
                      placeholder="Mensaje a la sala…"
                      maxLength={500}
                      onChange={(event) => setChatText(event.target.value)}
                    />
                    <button type="submit" className="call-send" disabled={!chatText.trim()} title="Enviar">
                      <Send size={17} />
                    </button>
                  </form>
                </div>
              )}
            </aside>
          )}
        </div>

        <footer className="call-dock">
          <div className="call-dock-group">
            <DockButton
              icon={muted ? MicOff : Mic}
              label="Micrófono"
              danger={muted}
              active={!muted}
              onClick={toggleMute}
              title={muted ? 'Activar micrófono' : 'Silenciar micrófono'}
            />
            <DockButton
              icon={cameraOff ? VideoOff : Video}
              label="Cámara"
              danger={cameraOff}
              active={!cameraOff && !sharing}
              disabled={sharing}
              onClick={toggleCamera}
              title={sharing ? 'Detené la presentación para usar la cámara' : (cameraOff ? 'Activar cámara' : 'Apagar cámara')}
            />
            <span className="call-dock-share">
              <DockButton
                icon={sharing ? ScreenShareOff : ScreenShare}
                label={sharing ? 'Detener' : 'Compartir'}
                active={sharing}
                onClick={sharing ? stopScreenShare : openSharePicker}
                title={sharing ? 'Dejar de compartir pantalla' : 'Compartir una pantalla o aplicación'}
              />
              <button
                type="button"
                className="call-dock-caret"
                title={sharing ? 'Cambiar la fuente que compartís' : 'Elegir pantalla o aplicación'}
                onClick={openSharePicker}
              >
                <ChevronUp size={12} />
              </button>
            </span>
            <DockButton
              icon={Pencil}
              label="Pizarra"
              active={whiteboardOpen}
              onClick={toggleWhiteboard}
              title="Abrir la pizarra compartida"
            />
            <DockButton
              icon={MessageSquare}
              label="Chat"
              active={panel === 'chat'}
              badge={unread}
              onClick={() => togglePanel('chat')}
              title="Abrir el chat de la llamada"
            />
            <DockButton
              icon={Users}
              label="Personas"
              active={panel === 'people'}
              onClick={() => togglePanel('people')}
              title="Ver participantes e invitar amigos"
            />
            <DockButton
              icon={Volume2}
              label="Sonido"
              onClick={enableRemoteAudio}
              title="Activar el sonido de la llamada"
            />
          </div>
          <div className="call-dock-group">
            <button type="button" className="call-leave" onClick={hangup} title="Salir de la llamada">
              <PhoneOff size={20} />
              <span>Salir</span>
            </button>
          </div>
        </footer>

        {pickerOpen && (
          <div
            className="call-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="call-share-title"
            onClick={(event) => { if (event.target === event.currentTarget) setPickerOpen(false); }}
          >
            <div className="call-modal-card">
              <header className="call-modal-head">
                <div>
                  <h3 id="call-share-title">Compartir pantalla</h3>
                  <p className="tiny muted">Elegí una pantalla completa o una aplicación abierta.</p>
                </div>
                <button type="button" className="call-modal-close" onClick={() => setPickerOpen(false)} title="Cerrar">
                  <X size={20} />
                </button>
              </header>

              <div className="call-source-tabs">
                <button
                  type="button"
                  className={cx(sourceTab === 'screen' && 'active')}
                  onClick={() => setSourceTab('screen')}
                >
                  <MonitorUp size={16} /> Pantallas
                </button>
                <button
                  type="button"
                  className={cx(sourceTab === 'window' && 'active')}
                  onClick={() => setSourceTab('window')}
                >
                  <AppWindow size={16} /> Aplicaciones
                </button>
                <button
                  type="button"
                  className="call-source-refresh"
                  onClick={loadSources}
                  disabled={sourcesLoading}
                  title="Actualizar la lista"
                >
                  Actualizar
                </button>
              </div>

              {pickerError && <div className="error-box">{pickerError}</div>}
              {sourcesLoading && <div className="call-source-empty">Buscando ventanas abiertas…</div>}
              {!sourcesLoading && filteredSources.length === 0 && !pickerError && (
                <div className="call-source-empty">
                  {sourceTab === 'screen' ? 'No hay pantallas disponibles.' : 'No hay aplicaciones abiertas para compartir.'}
                </div>
              )}

              <div className="call-source-grid">
                {filteredSources.map((source) => {
                  const kind = sourceKind(source);
                  return (
                    <button
                      key={source.id}
                      type="button"
                      className="call-source-item"
                      onClick={() => startElectronShare(source)}
                      title={`Compartir ${source.name || kind}`}
                    >
                      <span className="call-source-thumb">
                        {source.thumbnail
                          ? <img src={source.thumbnail} alt="" />
                          : kind === 'screen' ? <MonitorUp size={28} /> : <AppWindow size={28} />}
                      </span>
                      <span className="call-source-name">{source.name || (kind === 'screen' ? 'Pantalla' : 'Aplicación')}</span>
                    </button>
                  );
                })}
              </div>

              <footer className="call-modal-foot">
                <span className="tiny muted">Solo se comparte la fuente que elijas. Podés cambiarla o detenerla cuando quieras.</span>
                <button type="button" className="call-modal-cancel" onClick={() => setPickerOpen(false)}>Cancelar</button>
              </footer>
            </div>
          </div>
        )}

        <div className="call-filter-bar">
          <span className="tiny muted">Filtro de cámara</span>
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cx('call-filter-chip', filter === item.id && 'active')}
              onClick={() => setFilter(item.id)}
              disabled={sharing || cameraOff}
            >
              {item.label}
            </button>
          ))}
          <label className=" tiny muted call-filter-blur">
            Desenfoque
            <input
              type="range"
              min="0"
              max="8"
              value={blur}
              disabled={sharing || cameraOff}
              onChange={(event) => setBlur(Number(event.target.value))}
            />
            {blur > 0 ? `${blur}px` : ''}
          </label>
        </div>
      </div>
    </div>
  );
}
