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
  AF: 'Afganistán', AL: 'Albania', DZ: 'Argelia', AS: 'Samoa Americana', AD: 'Andorra',
  AO: 'Angola', AI: 'Anguila', AG: 'Antigua y Barbuda', AR: 'Argentina', AM: 'Armenia',
  AW: 'Aruba', AU: 'Australia', AT: 'Austria', AZ: 'Azerbaiyán', BS: 'Bahamas',
  BH: 'Baréin', BD: 'Bangladés', BB: 'Barbados', BY: 'Bielorrusia', BE: 'Bélgica',
  BZ: 'Belice', BJ: 'Benín', BM: 'Bermudas', BT: 'Bután', BO: 'Bolivia',
  BW: 'Botsuana', BR: 'Brasil', IO: 'Territorio Británico del Océano Índico',
  BN: 'Brunéi', BG: 'Bulgaria', BF: 'Burkina Faso', BI: 'Burundi', CV: 'Cabo Verde',
  KH: 'Camboya', CM: 'Camerún', KY: 'Islas Caimán', CF: 'República Centroafricana',
  TD: 'Chad', CL: 'Chile', CN: 'China', CX: 'Isla de Navidad', CC: 'Islas Cocos',
  CO: 'Colombia', KM: 'Comoras', CD: 'Rep. Democrática del Congo', CG: 'Congo',
  CK: 'Islas Cook', CR: 'Costa Rica', CI: 'Costa de Marfil', HR: 'Croacia',
  CU: 'Cuba', CW: 'Curazao', CY: 'Chipre', CZ: 'Chequia', DK: 'Dinamarca',
  DJ: 'Yibuti', DM: 'Dominica', DO: 'República Dominicana', EC: 'Ecuador',
  EG: 'Egipto', SV: 'El Salvador', GQ: 'Guinea Ecuatorial', ER: 'Eritrea',
  EE: 'Estonia', SZ: 'Esuatini', ET: 'Etiopía', FK: 'Islas Malvinas',
  FO: 'Islas Feroe', FJ: 'Fiyi', FI: 'Finlandia', FR: 'Francia', GF: 'Guayana Francesa',
  PF: 'Polinesia Francesa', TF: 'Territorios Francesos del Sur', GA: 'Gabón',
  GM: 'Gambia', GE: 'Georgia', DE: 'Alemania', GH: 'Ghana', GI: 'Gibraltar',
  GR: 'Grecia', GL: 'Groenlandia', GD: 'Granada', GP: 'Guadalupe', GT: 'Guatemala',
  GG: 'Guernsey', GN: 'Guinea', GW: 'Guinea-Bisáu', GY: 'Guyana', HT: 'Haití',
  HM: 'Isla Heard y McDonald', VA: 'Ciudad del Vaticano', HN: 'Honduras',
  HK: 'Hong Kong', HU: 'Hungría', IS: 'Islandia', IN: 'India', ID: 'Indonesia',
  IR: 'Irán', IQ: 'Irak', IE: 'Irlanda', IM: 'Isla de Man', IL: 'Israel',
  IT: 'Italia', JM: 'Jamaica', JE: 'Jersey', JO: 'Jordania', KZ: 'Kazajistán',
  KE: 'Kenia', KI: 'Kiribati', KP: 'Corea del Norte', KR: 'Corea del Sur',
  KW: 'Kuwait', KG: 'Kirguistán', LA: 'Laos', LV: 'Letonia', LB: 'Líbano',
  LS: 'Lesoto', LR: 'Liberia', LY: 'Libia', LI: 'Liechtenstein', LT: 'Lituania',
  LU: 'Luxemburgo', MO: 'Macao', MG: 'Madagascar', MW: 'Malaui', MY: 'Malasia',
  MV: 'Maldivas', ML: 'Malí', MT: 'Malta', MH: 'Islas Marshall', MQ: 'Martinica',
  MR: 'Mauritania', MU: 'Mauricio', YT: 'Mayotte', MX: 'México',
  FM: 'Micronesia', MD: 'Moldavia', MC: 'Mónaco', MN: 'Mongolia',
  ME: 'Montenegro', MS: 'Montserrat', MA: 'Marruecos', MZ: 'Mozambique',
  MM: 'Myanmar', NA: 'Namibia', NR: 'Nauru', NP: 'Nepal', NL: 'Países Bajos',
  NC: 'Nueva Caledonia', NZ: 'Nueva Zelanda', NI: 'Nicaragua', NE: 'Níger',
  NG: 'Nigeria', NU: 'Niue', NF: 'Isla Norfolk', MK: 'Macedonia del Norte',
  MP: 'Islas Marianas del Norte', NO: 'Noruega', OM: 'Omán', PK: 'Pakistán',
  PW: 'Palaos', PS: 'Palestina', PA: 'Panamá', PG: 'Papúa Nueva Guinea',
  PY: 'Paraguay', PE: 'Perú', PH: 'Filipinas', PN: 'Islas Pitcairn',
  PL: 'Polonia', PT: 'Portugal', PR: 'Puerto Rico', QA: 'Catar',
  RE: 'Reunión', RO: 'Rumania', RU: 'Rusia', RW: 'Ruanda',
  BL: 'San Bartolomé', SH: 'Santa Elena', KN: 'San Cristóbal y Nieves',
  LC: 'Santa Lucía', MF: 'San Martín', PM: 'San Pedro y Miquelón',
  VC: 'San Vicente y las Granadinas', WS: 'Samoa', SM: 'San Marino',
  ST: 'Santo Tomé y Príncipe', SA: 'Arabia Saudita', SN: 'Senegal',
  RS: 'Serbia', SC: 'Seychelles', SL: 'Sierra Leona', SG: 'Singapur',
  SX: 'Sint Maarten', SK: 'Eslovaquia', SI: 'Eslovenia', SB: 'Islas Salomón',
  SO: 'Somalia', ZA: 'Sudáfrica', LK: 'Sri Lanka', SD: 'Sudán',
  SS: 'Sudán del Sur', ES: 'España', SR: 'Surinam', SJ: 'Svalbard',
  SE: 'Suecia', CH: 'Suiza', SY: 'Siria', TW: 'Taiwán', TJ: 'Tayikistán',
  TZ: 'Tanzania', TH: 'Tailandia', TL: 'Timor Oriental', TG: 'Togo',
  TK: 'Tokelau', TO: 'Tonga', TT: 'Trinidad y Tobago', TN: 'Túnez',
  TR: 'Turquía', TM: 'Turkmenistán', TC: 'Islas Turcas y Caicos',
  TV: 'Tuvalu', UG: 'Uganda', UA: 'Ucrania', AE: 'Emiratos Árabes Unidos',
  GB: 'Reino Unido', US: 'Estados Unidos', UM: 'Islas Menores de EE. UU.',
  UY: 'Uruguay', UZ: 'Uzbekistán', VU: 'Vanuatu', VE: 'Venezuela',
  VN: 'Vietnam', VG: 'Islas Vírgenes Británicas', VI: 'Islas Vírgenes de EE. UU.',
  WF: 'Wallis y Futuna', EH: 'Sahara Occidental', YE: 'Yemen',
  ZM: 'Zambia', ZW: 'Zimbabue'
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
