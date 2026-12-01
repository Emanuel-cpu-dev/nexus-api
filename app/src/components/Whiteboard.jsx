import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../socket.js';
import { cx } from '../utils.js';

const COLORS = ['#111827', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
const WIDTHS = [2, 4, 8, 14];

function clamp(value) {
  return Math.min(1, Math.max(0, Number(value) || 0));
}

export default function Whiteboard({ callId, myId, onClose }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const strokesRef = useRef([]);
  const drawingRef = useRef(null);
  const pendingRef = useRef([]);
  const lastEmitRef = useRef(0);
  const sizeRef = useRef({ width: 1, height: 1 });

  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(4);
  const [erasing, setErasing] = useState(false);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width: w, height: h } = sizeRef.current;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    for (const stroke of strokesRef.current) {
      if (!stroke.points?.length) continue;
      ctx.strokeStyle = stroke.tool === 'erase' ? '#ffffff' : (stroke.color || '#111827');
      ctx.lineWidth = Number(stroke.width) || 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      stroke.points.forEach((point, index) => {
        const x = clamp(point.x) * w;
        const y = clamp(point.y) * h;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      if (stroke.points.length === 1) {
        const point = stroke.points[0];
        ctx.lineTo(clamp(point.x) * w + 0.01, clamp(point.y) * h + 0.01);
      }
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const widthPx = Math.max(1, Math.floor(rect.width));
      const heightPx = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(widthPx * dpr);
      canvas.height = Math.floor(heightPx * dpr);
      canvas.style.width = `${widthPx}px`;
      canvas.style.height = `${heightPx}px`;
      canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { width: widthPx, height: heightPx };
      redraw();
    };

    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(wrap);
    return () => observer?.disconnect();
  }, [redraw]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !callId) return undefined;

    function onState(payload) {
      if (payload?.callId !== callId) return;
      strokesRef.current = Array.isArray(payload.strokes) ? payload.strokes : [];
      redraw();
    }

    function onStrokeStart(payload) {
      if (payload?.callId !== callId || !payload.stroke) return;
      if (strokesRef.current.some((item) => item.id === payload.stroke.id)) return;
      strokesRef.current.push(payload.stroke);
      redraw();
    }

    function onStrokePoints(payload) {
      if (payload?.callId !== callId) return;
      const stroke = strokesRef.current.find((item) => item.id === payload.id);
      if (!stroke || !Array.isArray(payload.points)) return;
      stroke.points = [...(stroke.points || []), ...payload.points];
      redraw();
    }

    socket.on('whiteboard:state', onState);
    socket.on('whiteboard:stroke:start', onStrokeStart);
    socket.on('whiteboard:stroke:points', onStrokePoints);
    socket.emit('whiteboard:sync', { callId });

    return () => {
      socket.off('whiteboard:state', onState);
      socket.off('whiteboard:stroke:start', onStrokeStart);
      socket.off('whiteboard:stroke:points', onStrokePoints);
    };
  }, [callId, redraw]);

  const flush = useCallback(() => {
    const active = drawingRef.current;
    const points = pendingRef.current;
    if (!active || !points.length) return;
    getSocket()?.emit('whiteboard:stroke:points', { callId, id: active.id, points });
    pendingRef.current = [];
    lastEmitRef.current = Date.now();
  }, [callId]);

  function pointOf(event) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: clamp((event.clientX - rect.left) / rect.width),
      y: clamp((event.clientY - rect.top) / rect.height)
    };
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas || !callId) return;
    canvas.setPointerCapture?.(event.pointerId);
    const point = pointOf(event);
    const stroke = {
      id: `${myId || 'me'}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      from: myId,
      color,
      width,
      tool: erasing ? 'erase' : 'pen',
      points: [point]
    };
    strokesRef.current.push(stroke);
    drawingRef.current = stroke;
    // El primer punto ya viaja en `stroke:start`; acá solo acumulamos los nuevos.
    pendingRef.current = [];
    lastEmitRef.current = Date.now();
    redraw();
    getSocket()?.emit('whiteboard:stroke:start', { callId, stroke: { ...stroke, point } });
  }

  function onPointerMove(event) {
    const stroke = drawingRef.current;
    if (!stroke) return;
    const point = pointOf(event);
    stroke.points.push(point);
    pendingRef.current.push(point);
    if (Date.now() - lastEmitRef.current >= 40) flush();
    else redraw();
  }

  function onPointerUp(event) {
    const canvas = canvasRef.current;
    canvas?.releasePointerCapture?.(event.pointerId);
    flush();
    drawingRef.current = null;
  }

  function undo() {
    getSocket()?.emit('whiteboard:undo', { callId });
  }

  function clear() {
    strokesRef.current = [];
    redraw();
    getSocket()?.emit('whiteboard:clear', { callId });
  }

  return (
    <div className="wb-panel">
      <div className="wb-toolbar">
        <div className="wb-group">
          <span className="tiny muted">Color</span>
          {COLORS.map((item) => (
            <button
              key={item}
              type="button"
              className={cx('wb-color', !erasing && color === item && 'active')}
              style={{ background: item }}
              title={item}
              onClick={() => { setColor(item); setErasing(false); }}
            />
          ))}
        </div>
        <div className="wb-group">
          <span className="tiny muted">Grosor</span>
          {WIDTHS.map((item) => (
            <button
              key={item}
              type="button"
              className={cx('wb-width', width === item && !erasing && 'active')}
              onClick={() => { setWidth(item); setErasing(false); }}
            >
              {item}
            </button>
          ))}
        </div>
        <button type="button" className={cx('wb-action', erasing && 'active')} onClick={() => setErasing(!erasing)}>
          🧽 Borrador
        </button>
        <button type="button" className="wb-action" onClick={undo}>↩️ Deshacer</button>
        <button type="button" className="wb-action danger-outline" onClick={clear}>🗑️ Limpiar</button>
        <button type="button" className="icon-btn wb-close" title="Cerrar pizarra" onClick={onClose}>✕</button>
      </div>
      <div className="wb-canvas-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="wb-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
      </div>
      <div className="tiny muted wb-hint">Todos los participantes ven los trazos en vivo. Funciona con mouse o dedo.</div>
    </div>
  );
}
