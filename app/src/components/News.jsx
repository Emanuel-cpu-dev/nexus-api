import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';

const relativeFormatter = new Intl.RelativeTimeFormat('es-AR', { numeric: 'auto' });

function relativeDate(value) {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(diff)) return '';
  const minutes = Math.round(diff / 60000);
  if (Math.abs(minutes) < 1) return 'ahora';
  if (Math.abs(minutes) < 60) return relativeFormatter.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relativeFormatter.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) return relativeFormatter.format(-days, 'day');
  return new Date(value).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
}

function sourceInitial(name) {
  const clean = String(name || 'N').replace(/^(Google Noticias|Noticias)\s*·?\s*/i, '').trim();
  return (clean || 'N').charAt(0).toUpperCase();
}

function NewsCard({ item }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = item.image && !imageFailed;
  return (
    <article className="card news-card">
      <div className="news-thumb-wrap" aria-hidden={Boolean(showImage)}>
        <span className="news-stamp">{sourceInitial(item.source?.name)}</span>
        {showImage && (
          <img
            className="news-thumb"
            src={item.image}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        )}
      </div>
      <div className="news-body">
        <a
          className="news-headline"
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
        >
          {item.title}
        </a>
        {item.summary && <p className="news-summary">{item.summary}</p>}
        <div className="news-meta tiny muted">
          <span>{item.source?.name || 'Fuente'}</span>
          <span>·</span>
          <span>{relativeDate(item.publishedAt)}</span>
          <span>·</span>
          <a href={item.link} target="_blank" rel="noopener noreferrer">Leer nota ↗</a>
        </div>
      </div>
    </article>
  );
}

export default function News({ section, title, eyebrow }) {
  const [data, setData] = useState({ items: [], stale: false, error: null, fetchedAt: null, degraded: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const result = await api(`/news/${section}${force ? '?refresh=1' : ''}`);
      setData(result || { items: [] });
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const refresh = () => load(true);
    window.addEventListener('nexus:refresh', refresh);
    return () => window.removeEventListener('nexus:refresh', refresh);
  }, [load]);

  const items = useMemo(() => {
    const all = data.items || [];
    if (filter === 'photo') return all.filter((item) => item.image);
    if (filter === 'today') {
      const limit = Date.now() - 24 * 60 * 60 * 1000;
      return all.filter((item) => item.publishedAt && new Date(item.publishedAt).getTime() >= limit);
    }
    return all;
  }, [data.items, filter]);

  return (
    <div className="page news-page">
      <div className="card news-hero">
        <div>
          <div className="news-eyebrow">{eyebrow}</div>
          <h1 className="news-title-big">{title}</h1>
          <p className="muted">
            Fuentes públicas y verificadas. Se actualizan solas al abrir la sección.
          </p>
        </div>
        <button type="button" className="ghost" onClick={() => load(true)} disabled={loading}>
          {loading ? 'Actualizando…' : '⟳ Actualizar'}
        </button>
      </div>

      <div className="news-filters">
        <button type="button" className={filter === 'all' ? 'chip active' : 'chip'} onClick={() => setFilter('all')}>Todo</button>
        <button type="button" className={filter === 'photo' ? 'chip active' : 'chip'} onClick={() => setFilter('photo')}>Con foto</button>
        <button type="button" className={filter === 'today' ? 'chip active' : 'chip'} onClick={() => setFilter('today')}>Últimas 24 h</button>
        {data.fetchedAt && (
          <span className="tiny muted news-updated">
            Actualizado {new Date(data.fetchedAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {data.stale && (
        <div className="ok-box">Mostrando las últimas noticias guardadas: no se pudo actualizar el feed.</div>
      )}
      {data.degraded?.length > 0 && (
        <small className="hint">Algunas fuentes no respondieron; se muestran las demás.</small>
      )}
      {error && <div className="error-box">{error}</div>}

      {loading && items.length === 0 && (
        <div className="news-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <div className="card news-card news-skeleton" key={index}>
              <div className="news-thumb-wrap" />
              <div className="news-body">
                <div className="news-line" />
                <div className="news-line short" />
                <div className="news-line tiny-line" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <p className="muted empty-state">No hay noticias para este filtro. Probá con “Todo”.</p>
      )}

      <div className="news-grid">
        {items.map((item) => <NewsCard item={item} key={`${item.feedId}:${item.id}`} />)}
      </div>
    </div>
  );
}
