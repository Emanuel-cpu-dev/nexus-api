import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { fileUrl } from '../config.js';
import { cx, isImage, isVideo, timeAgo } from '../utils.js';
import Avatar from './Avatar.jsx';

const STORY_MS = 7000;
const VIDEO_MS = 12000;
const CLOSE_MS = 180;

function authorKey(item) {
  if (!item) return '';
  return item.group?.user?.id
    || item.story?.user?.id
    || item.group?.items?.[0]?.id
    || '';
}

// Cada autor es un "rollo" independiente, como en Instagram/Facebook.
function groupBounds(items, index) {
  const key = authorKey(items[index]);
  let start = index;
  let end = index;
  if (!key) return { start, end };
  while (start > 0 && authorKey(items[start - 1]) === key) start -= 1;
  while (end < items.length - 1 && authorKey(items[end + 1]) === key) end += 1;
  return { start, end };
}

function storyDuration(story) {
  return story?.file?.mime?.startsWith('video') ? VIDEO_MS : STORY_MS;
}

export default function StoryViewer({ groups = [], me, initial, onClose, onChange, onProfile }) {
  const items = useMemo(() => groups.flatMap((group) => (
    (group.items || []).map((story) => ({ story, group }))
  )), [groups]);

  const findIndex = useCallback((target) => {
    if (!target) return 0;
    const byId = items.findIndex((item) => item.story.id === target.storyId);
    if (byId >= 0) return byId;
    if (target.userId) {
      const byUser = items.findIndex((item) => item.story.user?.id === target.userId);
      if (byUser >= 0) return byUser;
    }
    return 0;
  }, [items]);

  const [index, setIndex] = useState(() => findIndex(initial));
  const [viewers, setViewers] = useState(null);
  const [closing, setClosing] = useState(false);
  const marked = useRef(new Set());
  const closingRef = useRef(false);
  const closeTimer = useRef(null);
  const current = items[index];
  const bounds = groupBounds(items, index);

  // Solo reposicionamos cuando cambia el objetivo; no al actualizarse la lista
  // después de marcar una vista (si no, el visor saltaría hacia atrás).
  const initialKey = `${initial?.storyId || ''}:${initial?.userId || ''}`;
  useEffect(() => {
    setIndex(findIndex(initial));
  }, [initialKey]);

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => onClose?.(), CLOSE_MS);
  }, [onClose]);

  const go = useCallback((delta) => {
    if (closingRef.current || !items.length) return;
    const { start, end } = groupBounds(items, index);
    if (delta > 0) {
      // Terminó este autor: cerramos con una transición suave. Si querés
      // seguir con otra persona, usá el botón explícito "Siguiente: ...".
      if (index >= end) {
        requestClose();
        return;
      }
      setIndex(index + 1);
      return;
    }
    if (index <= start) {
      // La primera historia del autor vuelve a la última del anterior.
      const previous = start - 1;
      if (previous >= 0) setIndex(groupBounds(items, previous).end);
      return;
    }
    setIndex(index - 1);
  }, [index, items, requestClose]);

  const nextAuthorIndex = bounds.end + 1;
  const nextItem = items[nextAuthorIndex];
  const skipToNextAuthor = useCallback(() => {
    if (closingRef.current) return;
    if (nextItem) setIndex(nextAuthorIndex);
    else requestClose();
  }, [nextAuthorIndex, nextItem, requestClose]);

  useEffect(() => {
    if (!current) return undefined;
    setViewers(null);
    const authorId = current.story.user?.id;
    const id = current.story.id;
    if (authorId && authorId !== me?.id && !current.story.viewed && !marked.current.has(id)) {
      marked.current.add(id);
      api(`/stories/${id}/view`, { method: 'POST' })
        .then(() => onChange?.())
        .catch(() => {});
    }
    return undefined;
  }, [current?.story?.id, current?.story?.viewed, current?.story?.user?.id, me?.id, onChange]);

  useEffect(() => {
    if (!current) return undefined;
    const timer = setTimeout(() => go(1), storyDuration(current.story));
    return () => clearTimeout(timer);
  }, [current?.story?.id, go]);

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') requestClose();
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, requestClose]);

  async function showViewers() {
    if (!current) return;
    try {
      const data = await api(`/stories/${current.story.id}/views`);
      setViewers(data.viewers || []);
    } catch {
      setViewers([]);
    }
  }

  if (!current) {
    return (
      <div className="overlay" onClick={(event) => { if (event.target === event.currentTarget) requestClose(); }}>
        <div className="card story-viewer empty-state">No hay historias disponibles.</div>
      </div>
    );
  }

  const mine = current.story.user?.id === me?.id;
  const file = current.story.file;
  const groupItems = items.slice(bounds.start, bounds.end + 1);
  const isLastOfAuthor = index === bounds.end;
  return (
    <div
      className={cx('overlay', closing && 'closing')}
      onClick={(event) => { if (event.target === event.currentTarget) requestClose(); }}
    >
      <div className="card story-viewer">
        <div className="story-segments">
          {groupItems.map((item, position) => (
            <span
              key={item.story.id}
              className={cx(
                'story-segment',
                bounds.start + position < index && 'done',
                bounds.start + position === index && 'active'
              )}
              style={{ '--story-duration': `${storyDuration(item.story)}ms` }}
            >
              <i />
            </span>
          ))}
        </div>
        <header className="story-head">
          <Avatar user={current.story.user} size="xs" />
          <div className="grow">
            <strong>{mine ? 'Tu historia' : current.story.user?.displayName}</strong>
            <div className="tiny muted">
              {timeAgo(current.story.createdAt)}
              {groupItems.length > 1 && ` · ${index - bounds.start + 1}/${groupItems.length}`}
            </div>
          </div>
          <button type="button" className="icon-btn" title="Cerrar" onClick={requestClose}>✕</button>
        </header>

        <div className="story-media">
          {!file && <div className="empty-state">Esta historia ya venció.</div>}
          {file && isImage(file.mime) && (
            <img className="post-media" src={fileUrl(file.url)} alt="Historia" />
          )}
          {file && isVideo(file.mime) && (
            <video
              className="post-media"
              src={fileUrl(file.url)}
              controls
              autoPlay
              playsInline
              onEnded={() => go(1)}
            />
          )}
          <button
            type="button"
            className="story-nav story-prev"
            title={index === bounds.start ? 'Historia anterior de otro autor' : 'Anterior'}
            disabled={index === 0}
            onClick={() => go(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="story-nav story-next"
            title={isLastOfAuthor ? 'Cerrar historia' : 'Siguiente'}
            onClick={() => go(1)}
          >
            {isLastOfAuthor ? '✕' : '›'}
          </button>
          {isLastOfAuthor && nextItem && (
            <button
              type="button"
              className="story-next-author"
              onClick={skipToNextAuthor}
            >
              Siguiente: {nextItem.group?.user?.displayName || nextItem.story.user?.displayName || 'historia'} ›
            </button>
          )}
        </div>

        {current.story.caption && (
          <div className="story-caption">{current.story.caption}</div>
        )}

        <footer className="story-footer">
          <span className="tiny muted">
            {mine ? `👁️ ${current.story.viewCount || 0} vistas` : 'Se borra en 24 horas'}
          </span>
          {mine && (
            <button type="button" className="ghost small" onClick={showViewers}>
              Ver quién la vio
            </button>
          )}
          {!mine && onProfile && (
            <button
              type="button"
              className="ghost small"
              onClick={() => { onProfile(current.story.user); requestClose(); }}
            >
              Ver perfil
            </button>
          )}
        </footer>

        {viewers && (
          <div className="story-viewers">
            <div className="tiny muted">Vista por</div>
            {viewers.length === 0 && <div className="tiny muted">Todavía nadie la vio.</div>}
            {viewers.map((view) => (
              <button
                type="button"
                className="like-row"
                key={view.user.id}
                onClick={() => { if (onProfile) { onProfile(view.user); requestClose(); } }}
              >
                <Avatar user={view.user} size="xs" />
                <span className="grow">{view.user.displayName}</span>
                <span className="tiny muted">{timeAgo(view.viewedAt)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
