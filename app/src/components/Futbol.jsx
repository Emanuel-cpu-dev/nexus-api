import { useState } from 'react';
import { ExternalLink, Play, Trophy } from 'lucide-react';
import { openExternal, youtubeIdFromUrl } from '../utils.js';

const CONTACT_URL = 'https://wa.me/5493516990418';

const SOURCES = [
  {
    name: 'FIFA+',
    detail: 'Partidos completos, resúmenes y transmisiones oficiales gratis con cuenta.',
    url: 'https://plus.fifa.com/'
  },
  {
    name: 'FIFA en YouTube',
    detail: 'Canal oficial: en vivo, resúmenes y clásicos del fútbol mundial.',
    url: 'https://www.youtube.com/@FIFA'
  },
  {
    name: 'CONMEBOL',
    detail: 'Eliminatorias y futsal sudamericano en vivo, desde el canal oficial.',
    url: 'https://www.youtube.com/@CONMEBOL'
  },
  {
    name: 'Libertadores',
    detail: 'Canal oficial de la Copa CONMEBOL Libertadores.',
    url: 'https://www.youtube.com/Libertadores'
  },
  {
    name: 'Sudamericana',
    detail: 'Canal oficial de la CONMEBOL Sudamericana.',
    url: 'https://www.youtube.com/channel/UCw7eDYHnA-2PIr-qIldYeBQ'
  },
  {
    name: 'DEPORTV',
    detail: 'El canal público de deportes de Argentina: fútbol en vivo y bajo demanda.',
    url: 'https://www.youtube.com/@canaldeportv'
  },
  {
    name: 'AFA',
    detail: 'Contenido oficial de la Selección Argentina y el fútbol argentino.',
    url: 'https://www.youtube.com/@AFA'
  },
  {
    name: 'UEFA',
    detail: 'Canal oficial de la UEFA: resúmenes y contenido de competencias europeas.',
    url: 'https://www.youtube.com/@UEFA'
  },
  {
    name: 'CAF TV',
    detail: 'Fútbol africano oficial: resúmenes y contenido de la CAF.',
    url: 'https://www.youtube.com/channel/UCr5K057x3mHroPHsNk9OiwA'
  },
  {
    name: 'AFC',
    detail: 'Canal oficial de la Confederación Asiática de Fútbol.',
    url: 'https://www.youtube.com/@theafc'
  },
  {
    name: 'CONCACAF',
    detail: 'Canal oficial de fútbol de Norteamérica, Centroamérica y el Caribe.',
    url: 'https://www.youtube.com/@CONCACAF'
  },
  {
    name: 'Olympics',
    detail: 'Canal oficial olímpico: fútbol y otros deportes en vivo y bajo demanda.',
    url: 'https://www.youtube.com/@olympics'
  }
];

export default function Futbol() {
  const [link, setLink] = useState('');
  const [videoId, setVideoId] = useState('');
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const id = youtubeIdFromUrl(link.trim());
    if (!id) {
      setError('Pegá un link de YouTube: youtube.com/watch?v=… o youtu.be/…');
      setVideoId('');
      return;
    }
    setError('');
    setVideoId(id);
  };

  return (
    <div className="page media-page">
      <div className="card news-hero media-hero">
        <div>
          <div className="news-eyebrow">FÚTBOL · FUENTES OFICIALES GRATUITAS</div>
          <h1 className="news-title-big">El fútbol, sin pagar de más.</h1>
          <p className="muted">
            Heph no transmite partidos ni incluye páginas piratas. Acá están las fuentes oficiales que
            publican fútbol gratis, y podés reproducir sus videos dentro de la app.
          </p>
        </div>
        <Trophy size={26} strokeWidth={1.6} aria-hidden="true" />
      </div>

      <div className="card media-player">
        <form className="media-link-form" onSubmit={submit}>
          <label className="media-field media-grow">
            <span>Pegá un video o transmisión pública de YouTube</span>
            <input
              type="url"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://www.youtube.com/watch?v=…"
              inputMode="url"
            />
          </label>
          <button type="submit" className="primary">
            <Play size={15} fill="currentColor" /> Reproducir
          </button>
        </form>
        {error && <div className="error-box">{error}</div>}
        {videoId && (
          <div className="media-frame-wrap">
            <iframe
              key={videoId}
              title="Fútbol en YouTube"
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&playsinline=1`}
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        )}
        {!videoId && (
          <p className="muted media-player-hint">
            Si el video es privado o su dueño no permite embeberlo, YouTube lo avisará acá mismo.
          </p>
        )}
      </div>

      <div className="media-section-title">
        <h2>Dónde ver en vivo gratis</h2>
        <span className="tiny muted">Enlaces oficiales · se abren en tu navegador</span>
      </div>

      <div className="media-grid">
        {SOURCES.map((source) => (
          <article className="card media-card" key={source.name}>
            <div className="media-card-icon" aria-hidden="true"><Trophy size={18} strokeWidth={1.7} /></div>
            <div className="media-card-body">
              <strong>{source.name}</strong>
              <p>{source.detail}</p>
              <button type="button" className="link-button" onClick={() => openExternal(source.url)}>
                Abrir fuente <ExternalLink size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="card media-note">
        <strong>Importante:</strong> la disponibilidad depende del país y de cada competencia. Las ligas con
        derechos pagos no aparecen acá.{' '}
        <button type="button" className="link-button" onClick={() => openExternal(CONTACT_URL)}>
          Desarrollo, integraciones o consultas por WhatsApp <ExternalLink size={14} />
        </button>
      </div>
    </div>
  );
}
