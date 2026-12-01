import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Circle,
  Download,
  Eraser,
  ImagePlus,
  LayoutTemplate,
  MousePointer2,
  Pencil,
  Square,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  X
} from 'lucide-react';
import { getSocket } from '../socket.js';
import { cx } from '../utils.js';

const COLORS = ['#fef08a', '#fbcfe8', '#bbf7d0', '#bfdbfe', '#e9d5ff', '#fecaca', '#111827', '#ef4444', '#3b82f6'];
const WIDTHS = [2, 4, 8, 14];
const BOARD_RATIO = 16 / 10;
const EXPORT_WIDTH = 1600;
const EXPORT_HEIGHT = 1000;
const MAX_IMAGE_CHARS = 3.5 * 1024 * 1024;
const DEFAULT_SIZES = {
  note: { w: 0.17, h: 0.15 },
  text: { w: 0.22, h: 0.08 },
  rect: { w: 0.2, h: 0.14 },
  circle: { w: 0.16, h: 0.16 }
};
const FONTS = '"Segoe UI", system-ui, -apple-system, sans-serif';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function clamp01(value) {
  return Math.min(1, Math.max(0, Number(value) || 0));
}

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function textColorFor(background) {
  const hex = String(background || '').replace('#', '');
  if (hex.length !== 6) return '#111827';
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#111827' : '#ffffff';
}

function loadImage(src, revoke = false) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      if (revoke) URL.revokeObjectURL(src);
      resolve(image);
    };
    image.onerror = () => {
      if (revoke) URL.revokeObjectURL(src);
      reject(new Error('imagen inválida'));
    };
    image.src = src;
  });
}

async function compressImage(file) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
    throw new Error('usá PNG, JPG, WEBP o GIF');
  }
  const url = URL.createObjectURL(file);
  const image = await loadImage(url, true);
  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  let src = canvas.toDataURL('image/jpeg', 0.82);
  if (src.length > MAX_IMAGE_CHARS) src = canvas.toDataURL('image/jpeg', 0.62);
  if (src.length > MAX_IMAGE_CHARS) throw new Error('la imagen es demasiado grande');
  return { src, width: image.width, height: image.height };
}

function roundRect(ctx, x, y, w, h, radius) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  for (const paragraph of String(text || '').split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (!line || ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function drawStroke(ctx, stroke, width, height, scale = 1) {
  const points = Array.isArray(stroke?.points) ? stroke.points : [];
  if (!points.length) return;
  const erasing = stroke.tool === 'erase';
  ctx.save();
  ctx.strokeStyle = erasing ? '#ffffff' : (stroke.color || '#111827');
  ctx.lineWidth = (erasing ? Math.max(16, (Number(stroke.width) || 4) * 3) : (Number(stroke.width) || 4)) * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach((point, index) => {
    const x = clamp01(point.x) * width;
    const y = clamp01(point.y) * height;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  if (points.length === 1) {
    ctx.lineTo(clamp01(points[0].x) * width + 0.01, clamp01(points[0].y) * height + 0.01);
  }
  ctx.stroke();
  ctx.restore();
}

async function drawElement(ctx, element, width, height, scale) {
  const x = clamp01(element.x) * width;
  const y = clamp01(element.y) * height;
  const w = clamp(element.w, 0.04, 1) * width;
  const h = clamp(element.h, 0.04, 1) * height;
  const color = element.color || '#3b82f6';
  const fontSize = Math.max(11, (Number(element.fontSize) || 18) * scale);

  if (element.type === 'image') {
    try {
      const image = await loadImage(element.src);
      const ratio = Math.min(w / image.width, h / image.height);
      const drawWidth = image.width * ratio;
      const drawHeight = image.height * ratio;
      ctx.drawImage(image, x + (w - drawWidth) / 2, y + (h - drawHeight) / 2, drawWidth, drawHeight);
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, .16)';
      ctx.lineWidth = 1 * scale;
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    } catch {
      /* Una imagen dañada no debe romper la descarga del resto. */
    }
    return;
  }

  if (element.type === 'frame') {
    ctx.save();
    ctx.setLineDash([10 * scale, 7 * scale]);
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = color;
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.font = `700 ${Math.max(13, 18 * scale)}px ${FONTS}`;
    ctx.fillText(element.title || 'Columna', x + 12 * scale, y + 26 * scale);
    ctx.restore();
    return;
  }

  if (element.type === 'note') {
    ctx.save();
    const radius = Math.min(w, h) * 0.07;
    roundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, .12)';
    ctx.lineWidth = 1 * scale;
    ctx.stroke();
    ctx.fillStyle = textColorFor(color);
    ctx.font = `600 ${fontSize}px ${FONTS}`;
    const padding = 14 * scale;
    const lineHeight = fontSize * 1.28;
    wrapLines(ctx, element.text || '', w - padding * 2)
      .slice(0, Math.max(1, Math.floor((h - padding * 2) / lineHeight)))
      .forEach((line, index) => {
        ctx.fillText(line, x + padding, y + padding + fontSize + index * lineHeight);
      });
    ctx.restore();
    return;
  }

  if (element.type === 'text') {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `600 ${fontSize}px ${FONTS}`;
    const lineHeight = fontSize * 1.28;
    wrapLines(ctx, element.text || '', w)
      .slice(0, Math.max(1, Math.floor(h / lineHeight)))
      .forEach((line, index) => {
        ctx.fillText(line, x, y + fontSize + index * lineHeight);
      });
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (element.type === 'circle') {
    ctx.ellipse(x + w / 2, y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3 * scale;
  ctx.stroke();
  ctx.restore();
}

export default function Whiteboard({ callId, myId, onClose }) {
  const [elements, setElements] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [tool, setTool] = useState('select');
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(4);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [boardBox, setBoardBox] = useState({ width: 1, height: 1 });

  const wrapRef = useRef(null);
  const boardRef = useRef(null);
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const strokesRef = useRef([]);
  const drawingRef = useRef(null);
  const pendingRef = useRef([]);
  const lastEmitRef = useRef(0);
  const elementsRef = useRef([]);
  const selectedRef = useRef(null);
  const editingRef = useRef(null);
  const boardBoxRef = useRef({ width: 1, height: 1 });
  const patchTimers = useRef(new Map());
  const dragEmitRef = useRef(0);

  const drawingTool = tool === 'pen' || tool === 'erase';
  const placingTool = ['note', 'text', 'rect', 'circle'].includes(tool);

  useEffect(() => { elementsRef.current = elements; }, [elements]);
  useEffect(() => { selectedRef.current = selectedId; }, [selectedId]);
  useEffect(() => { editingRef.current = editingId; }, [editingId]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { width: boardWidth, height: boardHeight } = boardBoxRef.current;
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pixelWidth = Math.max(1, Math.floor(boardWidth * dpr));
    const pixelHeight = Math.max(1, Math.floor(boardHeight * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, boardWidth, boardHeight);
    for (const stroke of strokesRef.current) {
      drawStroke(ctx, stroke, boardWidth, boardHeight, 1);
    }
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    const update = () => {
      const rect = wrap.getBoundingClientRect();
      const availableWidth = Math.max(1, rect.width - 20);
      const availableHeight = Math.max(1, rect.height - 20);
      let width = availableWidth;
      let height = width / BOARD_RATIO;
      if (height > availableHeight) {
        height = availableHeight;
        width = height * BOARD_RATIO;
      }
      const next = {
        width: Math.max(1, Math.floor(width)),
        height: Math.max(1, Math.floor(height))
      };
      boardBoxRef.current = next;
      setBoardBox(next);
    };
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(wrap);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    redraw();
  }, [boardBox, redraw]);

  useEffect(() => () => {
    for (const timer of patchTimers.current.values()) clearTimeout(timer);
    patchTimers.current.clear();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !callId) return undefined;

    function onState(payload) {
      if (payload?.callId !== callId) return;
      strokesRef.current = Array.isArray(payload.strokes) ? payload.strokes : [];
      const list = Array.isArray(payload.elements) ? payload.elements : [];
      elementsRef.current = list;
      setElements(list);
      setSelectedId((current) => (list.some((item) => item.id === current) ? current : null));
      setEditingId((current) => (list.some((item) => item.id === current) ? current : null));
      redraw();
    }

    function onStrokeStart(payload) {
      if (payload?.callId !== callId || !payload.stroke) return;
      if (strokesRef.current.some((item) => item.id === payload.stroke.id)) return;
      strokesRef.current = [...strokesRef.current, payload.stroke];
      redraw();
    }

    function onStrokePoints(payload) {
      if (payload?.callId !== callId || !payload.id || !Array.isArray(payload.points)) return;
      const index = strokesRef.current.findIndex((item) => item.id === payload.id);
      if (index < 0) return;
      const stroke = strokesRef.current[index];
      strokesRef.current[index] = {
        ...stroke,
        points: [...(stroke.points || []), ...payload.points]
      };
      redraw();
    }

    function onElementAdd(payload) {
      if (payload?.callId !== callId || !payload.element) return;
      setElements((current) => {
        if (current.some((item) => item.id === payload.element.id)) return current;
        const next = [...current, payload.element];
        elementsRef.current = next;
        return next;
      });
    }

    function onElementUpdate(payload) {
      if (payload?.callId !== callId || !payload.id || !payload.patch) return;
      setElements((current) => {
        const next = current.map((item) => (
          item.id === payload.id ? { ...item, ...payload.patch } : item
        ));
        elementsRef.current = next;
        return next;
      });
    }

    function onElementRemove(payload) {
      if (payload?.callId !== callId || !payload.id) return;
      setElements((current) => {
        const next = current.filter((item) => item.id !== payload.id);
        elementsRef.current = next;
        return next;
      });
      setSelectedId((current) => (current === payload.id ? null : current));
      setEditingId((current) => (current === payload.id ? null : current));
    }

    socket.on('whiteboard:state', onState);
    socket.on('whiteboard:stroke:start', onStrokeStart);
    socket.on('whiteboard:stroke:points', onStrokePoints);
    socket.on('whiteboard:element:add', onElementAdd);
    socket.on('whiteboard:element:update', onElementUpdate);
    socket.on('whiteboard:element:remove', onElementRemove);
    socket.emit('whiteboard:sync', { callId });

    return () => {
      socket.off('whiteboard:state', onState);
      socket.off('whiteboard:stroke:start', onStrokeStart);
      socket.off('whiteboard:stroke:points', onStrokePoints);
      socket.off('whiteboard:element:add', onElementAdd);
      socket.off('whiteboard:element:update', onElementUpdate);
      socket.off('whiteboard:element:remove', onElementRemove);
    };
  }, [callId, redraw]);

  function pointFromEvent(event) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: clamp01((event.clientX - rect.left) / rect.width),
      y: clamp01((event.clientY - rect.top) / rect.height)
    };
  }

  function flushPoints() {
    const stroke = drawingRef.current;
    const points = pendingRef.current;
    if (!stroke || !points.length) return;
    getSocket()?.emit('whiteboard:stroke:points', { callId, id: stroke.id, points });
    pendingRef.current = [];
    lastEmitRef.current = Date.now();
  }

  function onCanvasDown(event) {
    if (!drawingTool || !callId) return;
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    canvasRef.current?.setPointerCapture?.(event.pointerId);
    const point = pointFromEvent(event);
    const stroke = {
      id: makeId(),
      from: myId,
      color: tool === 'erase' ? '#ffffff' : color,
      width,
      tool: tool === 'erase' ? 'erase' : 'pen',
      points: [point]
    };
    strokesRef.current = [...strokesRef.current, stroke];
    drawingRef.current = stroke;
    pendingRef.current = [];
    lastEmitRef.current = Date.now();
    redraw();
    getSocket()?.emit('whiteboard:stroke:start', { callId, stroke: { ...stroke, point } });
  }

  function onCanvasMove(event) {
    const stroke = drawingRef.current;
    if (!stroke) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    stroke.points.push(point);
    pendingRef.current.push(point);
    redraw();
    if (Date.now() - lastEmitRef.current >= 40) flushPoints();
  }

  function onCanvasUp(event) {
    canvasRef.current?.releasePointerCapture?.(event?.pointerId);
    flushPoints();
    drawingRef.current = null;
  }

  function patchElement(id, patch, delay = 0) {
    const socket = getSocket();
    if (!socket) return;
    const send = () => socket.emit('whiteboard:element:update', { callId, id, patch });
    if (delay > 0) {
      clearTimeout(patchTimers.current.get(id));
      patchTimers.current.set(id, setTimeout(() => {
        patchTimers.current.delete(id);
        send();
      }, delay));
    } else {
      clearTimeout(patchTimers.current.get(id));
      patchTimers.current.delete(id);
      send();
    }
  }

  function changeElement(id, patch, delay = 0) {
    setElements((current) => {
      const next = current.map((item) => (item.id === id ? { ...item, ...patch } : item));
      elementsRef.current = next;
      return next;
    });
    patchElement(id, patch, delay);
  }

  function addElement(input, options = {}) {
    const id = input.id || makeId();
    const element = {
      id,
      type: input.type,
      x: Number(input.x) || 0,
      y: Number(input.y) || 0,
      w: clamp(input.w || 0.16, 0.04, 1),
      h: clamp(input.h || 0.12, 0.04, 1),
      text: input.text || '',
      title: input.title || '',
      color: input.color || color,
      fontSize: input.fontSize || 18,
      rotation: input.rotation || 0,
      src: input.src,
      from: myId
    };
    element.x = clamp(element.x, 0, Math.max(0, 1 - element.w));
    element.y = clamp(element.y, 0, Math.max(0, 1 - element.h));
    setElements((current) => {
      const next = [...current, element];
      elementsRef.current = next;
      return next;
    });
    setSelectedId(id);
    if (options.edit) setEditingId(id);
    if (element.type !== 'frame') setTool('select');
    getSocket()?.emit('whiteboard:element:add', { callId, element }, (response) => {
      if (!response?.error) return;
      setElements((current) => {
        const next = current.filter((item) => item.id !== id);
        elementsRef.current = next;
        return next;
      });
      setSelectedId((current) => (current === id ? null : current));
      setEditingId((current) => (current === id ? null : current));
      setError(response.error);
    });
    return element;
  }

  function removeElement(id) {
    setElements((current) => {
      const next = current.filter((item) => item.id !== id);
      elementsRef.current = next;
      return next;
    });
    setSelectedId((current) => (current === id ? null : current));
    setEditingId((current) => (current === id ? null : current));
    getSocket()?.emit('whiteboard:element:remove', { callId, id });
  }

  function onLayerDown(event) {
    if (event.target !== event.currentTarget) return;
    if (event.button !== undefined && event.button !== 0) return;
    setSelectedId(null);
    setEditingId(null);
    if (!['note', 'text', 'rect', 'circle'].includes(tool)) return;
    const point = pointFromEvent(event);
    const size = DEFAULT_SIZES[tool];
    const noteColor = textColorFor(color) === '#111827' ? color : '#fef08a';
    addElement({
      type: tool,
      x: point.x - size.w / 2,
      y: point.y - size.h / 2,
      w: size.w,
      h: size.h,
      color: tool === 'note' ? noteColor : color,
      text: '',
      fontSize: tool === 'text' ? 22 : 16
    }, { edit: tool === 'note' || tool === 'text' });
  }

  function startDrag(event, element) {
    if (event.button !== undefined && event.button !== 0) return;
    if (editingId === element.id) return;
    if (event.target?.closest?.('textarea, input, button, .wb-resize, .wb-el-delete')) return;
    event.stopPropagation();
    setSelectedId(element.id);
    setEditingId(null);
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const start = {
      px: event.clientX,
      py: event.clientY,
      x: element.x,
      y: element.y,
      w: element.w,
      h: element.h
    };
    let moved = false;
    const move = (moveEvent) => {
      if (!moved && Math.hypot(moveEvent.clientX - start.px, moveEvent.clientY - start.py) < 3) return;
      moved = true;
      const dx = (moveEvent.clientX - start.px) / rect.width;
      const dy = (moveEvent.clientY - start.py) / rect.height;
      const x = clamp(start.x + dx, 0, Math.max(0, 1 - start.w));
      const y = clamp(start.y + dy, 0, Math.max(0, 1 - start.h));
      setElements((current) => {
        const next = current.map((item) => (item.id === element.id ? { ...item, x, y } : item));
        elementsRef.current = next;
        return next;
      });
      if (Date.now() - dragEmitRef.current > 70) {
        dragEmitRef.current = Date.now();
        patchElement(element.id, { x, y }, 0);
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!moved) return;
      const current = elementsRef.current.find((item) => item.id === element.id);
      if (current) patchElement(element.id, { x: current.x, y: current.y }, 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  function startResize(event, element) {
    event.preventDefault();
    event.stopPropagation();
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const start = {
      px: event.clientX,
      py: event.clientY,
      x: element.x,
      y: element.y,
      w: element.w,
      h: element.h
    };
    const move = (moveEvent) => {
      const maxWidth = Math.max(0.04, 1 - start.x);
      const maxHeight = Math.max(0.04, 1 - start.y);
      const w = clamp(start.w + (moveEvent.clientX - start.px) / rect.width, 0.04, maxWidth);
      const h = clamp(start.h + (moveEvent.clientY - start.py) / rect.height, 0.04, maxHeight);
      setElements((current) => {
        const next = current.map((item) => (item.id === element.id ? { ...item, w, h } : item));
        elementsRef.current = next;
        return next;
      });
      if (Date.now() - dragEmitRef.current > 70) {
        dragEmitRef.current = Date.now();
        patchElement(element.id, { w, h }, 0);
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const current = elementsRef.current.find((item) => item.id === element.id);
      if (current) patchElement(element.id, { w: current.w, h: current.h }, 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  const addImages = useCallback(async (files) => {
    const list = [...(files || [])]
      .filter((file) => /^image\/(png|jpeg|webp|gif)$/.test(file.type))
      .slice(0, 8);
    if (!list.length) {
      setError('Elegí una imagen PNG, JPG, WEBP o GIF.');
      return;
    }
    if (!getSocket()) return;
    setUploading(true);
    setError('');
    const baseCount = elementsRef.current.filter((item) => item.type === 'image').length;
    for (let index = 0; index < list.length; index += 1) {
      const file = list[index];
      try {
        const image = await compressImage(file);
        let w = 0.34;
        let h = w * BOARD_RATIO * (image.height / image.width);
        if (h > 0.72) {
          h = 0.72;
          w = (h * (image.width / image.height)) / BOARD_RATIO;
        }
        w = clamp(w, 0.1, 0.6);
        h = clamp(h, 0.08, 0.8);
        const offset = ((baseCount + index) % 5) * 0.025;
        addElement({
          type: 'image',
          x: 0.5 - w / 2 + offset,
          y: 0.5 - h / 2 + offset,
          w,
          h,
          src: image.src,
          title: file.name.slice(0, 120),
          color: '#3b82f6'
        });
      } catch (loadError) {
        setError(`No se pudo cargar ${file.name}: ${loadError.message}`);
      }
    }
    setUploading(false);
  }, [callId]);

  useEffect(() => {
    function onPaste(event) {
      const items = event.clipboardData?.items || [];
      const files = [];
      for (const item of items) {
        if (item.type?.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length) {
        event.preventDefault();
        addImages(files);
      }
    }
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addImages]);

  useEffect(() => {
    function onKeyDown(event) {
      const target = event.target;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (typing) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedRef.current) {
        event.preventDefault();
        removeElement(selectedRef.current);
        return;
      }
      if (event.key === 'Escape') {
        setSelectedId(null);
        setEditingId(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // removeElement usa callId y los setters estables del componente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callId]);

  function addRetroTemplate() {
    const frames = [
      { title: '✅ Funcionó', color: '#10b981', x: 0.02 },
      { title: '⚠️ A mejorar', color: '#f59e0b', x: 0.35 },
      { title: '🚀 Acciones', color: '#3b82f6', x: 0.68 }
    ];
    for (const frame of frames) {
      addElement({
        type: 'frame',
        x: frame.x,
        y: 0.06,
        w: 0.3,
        h: 0.88,
        title: frame.title,
        color: frame.color
      });
    }
    setSelectedId(null);
    setEditingId(null);
    setTool('select');
  }

  function handleClear() {
    if (!strokesRef.current.length && !elementsRef.current.length) return;
    if (!window.confirm('¿Borrar toda la pizarra para todos?')) return;
    strokesRef.current = [];
    elementsRef.current = [];
    setElements([]);
    setSelectedId(null);
    setEditingId(null);
    redraw();
    getSocket()?.emit('whiteboard:clear', { callId });
  }

  async function exportBoard() {
    if (exporting) return;
    setExporting(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = EXPORT_WIDTH;
      canvas.height = EXPORT_HEIGHT;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
      const scale = EXPORT_WIDTH / Math.max(1, boardBoxRef.current.width);
      for (const stroke of strokesRef.current) {
        drawStroke(ctx, stroke, EXPORT_WIDTH, EXPORT_HEIGHT, scale);
      }
      for (const element of elementsRef.current) {
        await drawElement(ctx, element, EXPORT_WIDTH, EXPORT_HEIGHT, scale);
      }
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('no se pudo generar el archivo');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `heph-retro-${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (exportError) {
      setError(`No se pudo descargar la pizarra: ${exportError.message}`);
    } finally {
      setExporting(false);
    }
  }

  function stop(event) {
    event.stopPropagation();
  }

  function renderElement(element) {
    const selected = selectedId === element.id;
    const style = {
      left: `${element.x * 100}%`,
      top: `${element.y * 100}%`,
      width: `${element.w * 100}%`,
      height: `${element.h * 100}%`,
      transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined
    };
    const deleteButton = selected && (
      <button
        type="button"
        className="wb-el-delete"
        title="Eliminar"
        onPointerDown={stop}
        onClick={(event) => { event.stopPropagation(); removeElement(element.id); }}
      >
        <Trash2 size={12} />
      </button>
    );
    const editButton = selected && ['note', 'text', 'frame'].includes(element.type) && (
      <button
        type="button"
        className="wb-el-edit"
        title="Editar texto"
        onPointerDown={stop}
        onClick={(event) => {
          event.stopPropagation();
          setSelectedId(element.id);
          setEditingId(element.id);
        }}
      >
        <Pencil size={12} />
      </button>
    );
    const resizeHandle = selected && (
      <span
        className="wb-resize"
        title="Cambiar tamaño"
        onPointerDown={(event) => startResize(event, element)}
      />
    );

    if (element.type === 'frame') {
      return (
        <div
          key={element.id}
          data-wb-id={element.id}
          className={cx('wb-el', 'wb-el-frame', selected && 'is-selected')}
          style={{ ...style, '--wb-el-color': element.color }}
        >
          <div
            className="wb-frame-bar"
            style={{ borderColor: element.color, color: element.color }}
            onPointerDown={(event) => startDrag(event, element)}
            onDoubleClick={(event) => { event.stopPropagation(); setEditingId(element.id); }}
          >
            {editingId === element.id ? (
              <input
                className="wb-frame-input"
                value={element.title}
                maxLength={120}
                autoFocus
                onPointerDown={stop}
                onChange={(event) => changeElement(element.id, { title: event.target.value }, 300)}
                onBlur={(event) => {
                  setEditingId(null);
                  patchElement(element.id, { title: event.target.value }, 0);
                }}
              />
            ) : (
              <span>{element.title || 'Columna'}</span>
            )}
          </div>
          {editButton}
          {deleteButton}
          {resizeHandle}
        </div>
      );
    }

    if (element.type === 'note') {
      return (
        <div
          key={element.id}
          data-wb-id={element.id}
          className={cx('wb-el', 'wb-el-note', selected && 'is-selected')}
          style={{
            ...style,
            background: element.color,
            color: textColorFor(element.color),
            fontSize: `${element.fontSize || 16}px`
          }}
          onPointerDown={(event) => startDrag(event, element)}
          onDoubleClick={(event) => { event.stopPropagation(); setEditingId(element.id); }}
        >
          {editingId === element.id ? (
            <textarea
              className="wb-note-input"
              value={element.text}
              maxLength={2000}
              autoFocus
              placeholder="Escribí acá…"
              onPointerDown={stop}
              onDoubleClick={stop}
              onChange={(event) => changeElement(element.id, { text: event.target.value }, 300)}
              onBlur={(event) => {
                setEditingId(null);
                patchElement(element.id, { text: event.target.value }, 0);
              }}
            />
          ) : (
            <div className="wb-note-text">{element.text || 'Doble clic para escribir'}</div>
          )}
          {editButton}
          {deleteButton}
          {resizeHandle}
        </div>
      );
    }

    if (element.type === 'text') {
      return (
        <div
          key={element.id}
          data-wb-id={element.id}
          className={cx('wb-el', 'wb-el-text', selected && 'is-selected')}
          style={{
            ...style,
            color: element.color,
            fontSize: `${element.fontSize || 22}px`
          }}
          onPointerDown={(event) => startDrag(event, element)}
          onDoubleClick={(event) => { event.stopPropagation(); setEditingId(element.id); }}
        >
          {editingId === element.id ? (
            <textarea
              className="wb-text-input"
              value={element.text}
              maxLength={2000}
              autoFocus
              placeholder="Escribí un título…"
              onPointerDown={stop}
              onDoubleClick={stop}
              onChange={(event) => changeElement(element.id, { text: event.target.value }, 300)}
              onBlur={(event) => {
                setEditingId(null);
                patchElement(element.id, { text: event.target.value }, 0);
              }}
            />
          ) : (
            <div className="wb-text-content">{element.text || 'Texto'}</div>
          )}
          {editButton}
          {deleteButton}
          {resizeHandle}
        </div>
      );
    }

    if (element.type === 'image') {
      return (
        <div
          key={element.id}
          data-wb-id={element.id}
          className={cx('wb-el', 'wb-el-image', selected && 'is-selected')}
          style={style}
          onPointerDown={(event) => startDrag(event, element)}
          title={element.title || 'Imagen'}
        >
          <img src={element.src} alt={element.title || 'Imagen de la pizarra'} draggable={false} />
          {deleteButton}
          {resizeHandle}
        </div>
      );
    }

    return (
      <div
        key={element.id}
        data-wb-id={element.id}
        className={cx('wb-el', element.type === 'circle' ? 'wb-el-circle' : 'wb-el-rect', selected && 'is-selected')}
        style={{ ...style, borderColor: element.color, background: `${element.color}22` }}
        onPointerDown={(event) => startDrag(event, element)}
      >
        {deleteButton}
        {resizeHandle}
      </div>
    );
  }

  return (
    <div className="wb-panel">
      <div className="wb-toolbar">
        <div className="wb-toolbar-row">
          <div className="wb-group">
            <button type="button" className={cx('wb-tool', tool === 'select' && 'active')} onClick={() => setTool('select')} title="Seleccionar y mover">
              <MousePointer2 size={16} /><span>Mover</span>
            </button>
            <button type="button" className={cx('wb-tool', tool === 'pen' && 'active')} onClick={() => setTool('pen')} title="Dibujar">
              <Pencil size={16} /><span>Lápiz</span>
            </button>
            <button type="button" className={cx('wb-tool', tool === 'erase' && 'active')} onClick={() => setTool('erase')} title="Borrar trazos">
              <Eraser size={16} /><span>Borrar</span>
            </button>
          </div>
          <div className="wb-group">
            <button type="button" className={cx('wb-tool', tool === 'note' && 'active')} onClick={() => setTool('note')} title="Agregar una nota adhesiva">
              <StickyNote size={16} /><span>Nota</span>
            </button>
            <button type="button" className={cx('wb-tool', tool === 'text' && 'active')} onClick={() => setTool('text')} title="Agregar texto">
              <Type size={16} /><span>Texto</span>
            </button>
            <button type="button" className="wb-tool" onClick={() => fileRef.current?.click()} title="Cargar una foto">
              <ImagePlus size={16} /><span>Foto</span>
            </button>
            <button type="button" className={cx('wb-tool', tool === 'rect' && 'active')} onClick={() => setTool('rect')} title="Agregar un rectángulo">
              <Square size={16} /><span>Forma</span>
            </button>
            <button type="button" className={cx('wb-tool', tool === 'circle' && 'active')} onClick={() => setTool('circle')} title="Agregar un círculo">
              <Circle size={16} /><span>Círculo</span>
            </button>
          </div>
          <div className="wb-group wb-group-actions">
            <button type="button" className="wb-action" onClick={addRetroTemplate} title="Insertar columnas de retrospectiva">
              <LayoutTemplate size={15} /><span>Retro</span>
            </button>
            <button type="button" className="wb-action" onClick={() => getSocket()?.emit('whiteboard:undo', { callId })} title="Deshacer mi último trazo">
              <Undo2 size={15} /><span>Deshacer</span>
            </button>
            <button type="button" className="wb-action" onClick={handleClear} title="Borrar toda la pizarra">
              <Trash2 size={15} /><span>Limpiar</span>
            </button>
            <button type="button" className="wb-action" onClick={exportBoard} disabled={exporting} title="Descargar la pizarra como imagen">
              <Download size={15} /><span>{exporting ? 'Guardando…' : 'PNG'}</span>
            </button>
            <button type="button" className="icon-btn wb-close" onClick={onClose} title="Cerrar pizarra">
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="wb-toolbar-row wb-toolbar-options">
          <div className="wb-group">
            <span className="tiny muted">Color</span>
            {COLORS.map((item) => (
              <button
                key={item}
                type="button"
                className={cx('wb-color', color === item && 'active')}
                style={{ background: item }}
                title={item}
                onClick={() => setColor(item)}
              />
            ))}
          </div>
          {drawingTool && (
            <div className="wb-group">
              <span className="tiny muted">Grosor</span>
              {WIDTHS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={cx('wb-width', width === item && 'active')}
                  onClick={() => setWidth(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
          <span className="tiny muted wb-hint">
            Doble clic para editar. Arrastrá para mover. Pegá fotos con Ctrl+V.
          </span>
        </div>
      </div>

      {error && (
        <div className="wb-error" role="status">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} title="Cerrar aviso"><X size={13} /></button>
        </div>
      )}

      <div
        className={cx('wb-canvas-wrap', draggingFile && 'is-dragging')}
        ref={wrapRef}
        onDragEnter={(event) => { event.preventDefault(); setDraggingFile(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => { if (event.currentTarget === event.target) setDraggingFile(false); }}
        onDrop={(event) => {
          event.preventDefault();
          setDraggingFile(false);
          const files = [...(event.dataTransfer?.files || [])];
          if (files.length) addImages(files);
        }}
      >
        <div
          className="wb-board"
          ref={boardRef}
          style={{ width: `${boardBox.width}px`, height: `${boardBox.height}px` }}
        >
          <canvas
            ref={canvasRef}
            className={cx('wb-canvas', drawingTool && 'is-drawing')}
            onPointerDown={onCanvasDown}
            onPointerMove={onCanvasMove}
            onPointerUp={onCanvasUp}
            onPointerCancel={onCanvasUp}
          />
          <div
            className={cx('wb-elements', drawingTool && 'is-drawing', placingTool && 'is-placing')}
            onPointerDown={onLayerDown}
          >
            {elements.map((element) => renderElement(element))}
          </div>
        </div>
        {uploading && <div className="wb-uploading">Preparando imagen…</div>}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files || [])];
          event.target.value = '';
          if (files.length) addImages(files);
        }}
      />

      <div className="tiny muted wb-hint wb-hint-bottom">
        Los cambios se ven en vivo en la llamada. Las fotos se comprimen antes de compartirse.
      </div>
    </div>
  );
}
