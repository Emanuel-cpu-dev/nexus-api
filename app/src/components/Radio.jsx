import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioLines, ExternalLink, RefreshCw, Search } from 'lucide-react';
import { initials, openExternal } from '../utils.js';

const HOSTS = [
  'https://de1.api.radio-browser.info',
  'https://de2.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info'
];

const COUNTRY_ES = {
  AR: 'Argentina', US: 'Estados Unidos', GB: 'Reino Unido', DE: 'Alemania',
  FR: 'Francia', IT: 'Italia', ES: 'España', BR: 'Brasil', CL: 'Chile',
  UY: 'Uruguay', PY: 'Paraguay', BO: 'Bolivia', PE: 'Perú', CO: 'Colombia',
  VE: 'Venezuela', EC: 'Ecuador', MX: 'México', CA: 'Canadá', JP: 'Japón',
  KR: 'Corea del Sur', CN: 'China', IN: 'India', RU: 'Rusia', AU: 'Australia',
  NZ: 'Nueva Zelanda', ZA: 'Sudáfrica', PT: 'Portugal', NL: 'Países Bajos',
  SE: 'Suecia', NO: 'Noruega', DK: 'Dinamarca', FI: 'Finlandia', CH: 'Suiza',
  AT: 'Austria', BE: 'Bélgica', PL: 'Polonia', TR: 'Turquía', IL: 'Israel'
};

async function radioGet(path) {
  let lastError = null;
  for (const host of HOSTS) {
    try {
      const response = await fetch(`${host}${path}`, { cache: 'no-store' });
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status}`);
        continue;
      }
      return await response.json();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('No se pudo conectar con el directorio de radios.');
}

function countryName(country) {
  const code = String(country?.iso_3166_1 || '').toUpperCase();
  return COUNTRY_ES[code] || country?.name || code || 'Radio';
}

function stationMeta(station) {
  const parts = [];
  if (station.codec) parts.push(station.codec);
  if (station.bitrate) parts.push(`${station.bitrate} kbps`);
  const tag = String(station.tags || '').split(',').map((item) => item.trim()).filter(Boolean)[0];
  if (tag) parts.push(tag);
  return parts.join(' · ');
}

function StationRow({ station, active, onPlay }) {
  const favicon = /^https:\/\//i.test(station.favicon || '') ? station.favicon : '';
  return (
    <button
      type="button"
      className={`station-row ${active ? 'active' : ''}`}
      onClick={() => onPlay(station)}
      title={`Escuchar ${station.name}`}
    >
      <span className="station-avatar" aria-hidden="true">
        {favicon ? <img src={favicon} alt="" loading="lazy" /> : initials(station.name)}
      </span>
      <span className="station-info">
        <strong>{station.name}</strong>
        <small>{stationMeta(station) || 'Radio en vivo'}</small>
      </span>
      <span className="station-play" aria-hidden="true">
        <AudioLines size={17} strokeWidth={1.9} />
      </span>
    </button>
  );
}

export default function Radio() {
  const [countries, setCountries] = useState([]);
  const [country, setCountry] = useState(() => localStorage.getItem('nexus_radio_country') || 'AR');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [stations, setStations] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    radioGet('/json/countries?hidebroken=true&order=stationcount&reverse=true&limit=400')
      .then((rows) => setCountries((rows || []).filter((item) => Number(item.stationcount) > 0)))
      .catch(() => setCountries([]));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const loadStations = useCallback(async (offset = 0, reset = false) => {
    setLoading(true);
    const params = new URLSearchParams({
      countrycode: country,
      hidebroken: 'true',
      is_https: 'true',
      order: 'votes',
      reverse: 'true',
      limit: '100',
      offset: String(offset)
    });
    if (search) params.set('name', search);
    try {
      const rows = await radioGet(`/json/stations/search?${params.toString()}`);
      const list = Array.isArray(rows) ? rows : [];
      setStations((previous) => (reset ? list : [...previous, ...list]));
      setHasMore(list.length === 100);
      setError('');
    } catch (err) {
      setError(err.message || 'No se pudo cargar el directorio de radios.');
      if (reset) setStations([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [country, search]);

  useEffect(() => {
    localStorage.setItem('nexus_radio_country', country);
    setCurrent(null);
    loadStations(0, true);
  }, [country, search, loadStations]);

  const sortedCountries = useMemo(() => {
    const list = countries.map((item) => ({
      code: String(item.iso_3166_1 || '').toUpperCase(),
      label: countryName(item)
    })).filter((item) => item.code);
    return list.sort((a, b) => a.label.localeCompare(b.label, 'es'));
  }, [countries]);

  const play = async (station) => {
    setError('');
    setStarting(true);
    let streamUrl = station.url_resolved;
    try {
      const response = await fetch(`${HOSTS[0]}/json/url/${station.stationuuid}`, { method: 'POST', cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        if (/^https:\/\//i.test(data?.url || '')) streamUrl = data.url;
      }
    } catch {
      /* si el contador falla, usamos el stream que ya trajo el directorio */
    }
    setCurrent({ ...station, streamUrl });
    setStarting(false);
  };

  return (
    <div className="page media-page">
      <div className="card news-hero media-hero">
        <div>
          <div className="news-eyebrow">RADIOS DEL MUNDO · EN VIVO</div>
          <h1 className="news-title-big">Radio sin fronteras.</h1>
          <p className="muted">
            Elegí un país y escuchá las emisoras disponibles. El directorio es público y se actualiza solo.
          </p>
        </div>
        <button type="button" className="ghost" onClick={() => loadStations(0, true)} disabled={loading}>
          <RefreshCw size={15} strokeWidth={1.9} /> {loading ? 'Cargando…' : 'Actualizar'}
        </button>
      </div>

      <div className="card media-player">
        <div className="media-player-head">
          <div className="media-player-title">
            <AudioLines size={18} strokeWidth={1.9} />
            <strong>{current ? current.name : 'Aún no elegiste una radio'}</strong>
          </div>
          {current?.homepage && /^https?:\/\//i.test(current.homepage) && (
            <button
              type="button"
              className="link-button"
              onClick={() => openExternal(current.homepage)}
            >
              Sitio de la radio <ExternalLink size={14} />
            </button>
          )}
        </div>
        {current ? (
          <audio
            key={current.stationuuid}
            controls
            autoPlay
            src={current.streamUrl}
            onPlaying={() => setError('')}
            onError={() => setError('Esta emisora no responde ahora. Probá otra de la lista.')}
          />
        ) : (
          <p className="muted media-player-hint">
            {starting ? 'Conectando con la emisora…' : 'Tocá una radio de la lista para empezar a escuchar.'}
          </p>
        )}
        {error && <div className="error-box">{error}</div>}
      </div>

      <div className="media-toolbar">
        <label className="media-field">
          <span>País</span>
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            <option value="AR">Argentina</option>
            {sortedCountries.map((item) => (
              item.code !== 'AR' && <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </label>
        <label className="media-field media-search">
          <span>Buscar emisora</span>
          <div className="media-search-input">
            <Search size={16} strokeWidth={1.9} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nombre, género, ciudad…"
            />
          </div>
        </label>
      </div>

      <div className="tiny muted media-count">
        {loading && !stations.length
          ? 'Buscando emisoras…'
          : `${stations.length} emisora${stations.length === 1 ? '' : 's'} HTTPS disponible${stations.length === 1 ? '' : 's'}`}
      </div>

      <div className="station-list">
        {stations.map((station) => (
          <StationRow
            key={station.stationuuid}
            station={station}
            active={current?.stationuuid === station.stationuuid}
            onPlay={play}
          />
        ))}
      </div>

      {!loading && !stations.length && !error && (
        <div className="card media-empty">No hay emisoras con ese nombre en el país elegido. Probá otra búsqueda.</div>
      )}
      {hasMore && (
        <button type="button" className="ghost media-more" onClick={() => loadStations(stations.length)} disabled={loading}>
          {loading ? 'Cargando…' : 'Cargar más radios'}
        </button>
      )}
    </div>
  );
}
