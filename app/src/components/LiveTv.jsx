import { useMemo, useRef, useState } from 'react';
import { ExternalLink, Play, Search, Tv2 } from 'lucide-react';
import { openExternal } from '../utils.js';
import {
  TV_CATEGORIES, TV_COUNTRIES, TV_LIVE,
  tvEmbedUrl, tvExternalUrl, tvInitials
} from '../liveTv.js';

export default function LiveTv() {
  const [selected, setSelected] = useState(null);
  const [country, setCountry] = useState('Todos');
  const [category, setCategory] = useState('Todas');
  const [query, setQuery] = useState('');
  const playerRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('es');
    return TV_LIVE.filter((channel) => {
      if (country !== 'Todos' && channel.country !== country) return false;
      if (category !== 'Todas' && !(channel.categories || []).includes(category)) return false;
      if (!q) return true;
      return [channel.name, channel.country, channel.note, ...(channel.categories || [])]
        .join(' ')
        .toLocaleLowerCase('es')
        .includes(q);
    });
  }, [country, category, query]);

  function play(channel) {
    setSelected(channel);
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="livetv">
      <div className="card livetv-player" ref={playerRef}>
        {selected ? (
          <>
            <div className="livetv-head">
              <span className="livetv-logo" style={{ background: selected.color }} aria-hidden="true">
                {tvInitials(selected.name)}
              </span>
              <div className="livetv-title">
                <strong>{selected.name}</strong>
                <span className="tiny muted">
                  {selected.country} · {(selected.categories || []).join(' · ')}
                </span>
              </div>
              <span className="livetv-live"><span className="livetv-live-dot" /> EN VIVO</span>
              <button
                type="button"
                className="ghost small livetv-open"
                onClick={() => openExternal(tvExternalUrl(selected))}
              >
                Abrir en YouTube <ExternalLink size={13} />
              </button>
            </div>
            <div className="media-frame-wrap livetv-frame">
              <iframe
                key={selected.youtubeId}
                title={`${selected.name} en vivo`}
                src={tvEmbedUrl(selected)}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <p className="tiny muted livetv-hint">{selected.note} Si el canal no está transmitiendo en este momento, YouTube lo muestra acá mismo.</p>
          </>
        ) : (
          <div className="livetv-empty">
            <span className="livetv-empty-icon"><Tv2 size={30} strokeWidth={1.5} /></span>
            <strong>Elegí un canal y miralo acá.</strong>
            <span className="muted">Se reproduce dentro de Heph, sin salir a otra página. Todos son canales oficiales que permiten incrustación.</span>
          </div>
        )}
      </div>

      <div className="media-toolbar media-tv-toolbar">
        <label className="media-field media-search">
          <span>Buscar canal</span>
          <div className="media-search-input">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Canal, país o categoría…"
            />
          </div>
        </label>
        <label className="media-field">
          <span>País o región</span>
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            <option value="Todos">Todos</option>
            {TV_COUNTRIES.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="media-field">
          <span>Categoría</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="Todas">Todas</option>
            {TV_CATEGORIES.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <span className="tiny muted">
          {filtered.length} canal{filtered.length === 1 ? '' : 'es'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="card media-empty">No hay canales con esos filtros.</div>
      ) : (
        <div className="livetv-grid">
          {filtered.map((channel) => (
            <button
              type="button"
              key={channel.youtubeId}
              className={`card livetv-card${selected?.youtubeId === channel.youtubeId ? ' active' : ''}`}
              onClick={() => play(channel)}
            >
              <span className="livetv-logo" style={{ background: channel.color }} aria-hidden="true">
                {tvInitials(channel.name)}
              </span>
              <span className="livetv-card-body">
                <strong>{channel.name}</strong>
                <span className="tiny muted">{channel.country} · {(channel.categories || []).join(' · ')}</span>
                <span className="livetv-card-play"><Play size={12} fill="currentColor" /> Ver ahora</span>
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="card media-note">
        <strong>Canales oficiales:</strong> Heph reproduce la señal pública que cada canal publica en YouTube.
        Si un canal cambia su transmisión o la restringe, queda el botón “Abrir en YouTube”. No se incluyen señales privadas ni piratas.
      </div>
    </div>
  );
}
