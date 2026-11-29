import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown, ArrowUpRight, Images, MapPin, MessageCircle,
  MoonStar, Newspaper, PhoneCall, UsersRound
} from 'lucide-react';
import { api } from '../api.js';
import { getServerUrl, setServerUrl, isServerUrlAutomatic } from '../config.js';

const USER_KEY = 'nexus_user';
const PASS_KEY = 'nexus_pass';
const REMEMBER_KEY = 'nexus_remember';
const WA = 'https://wa.me/5493516990418?text=Hola%20Emanuel%2C%20quiero%20hablar%20con%20vos%20sobre%20Heph.';

const FEATURES = [
  { icon: MessageCircle, title: 'Mensajes', text: 'Chats individuales y grupales, menciones y avisos que llegan al celular y a la PC.' },
  { icon: PhoneCall, title: 'Llamadas y video', text: 'Audio, videollamadas y pantalla compartida con la misma cuenta en todos lados.' },
  { icon: Images, title: 'Historias', text: 'Publicá un momento y mirá los de tu gente sin cambiar de app.' },
  { icon: UsersRound, title: 'Comunidades', text: 'Grupos por tema, curso o equipo, con administradores y canales privados.' },
  { icon: Newspaper, title: 'Noticias', text: 'Lo que pasa en Argentina y en el mundo, disponible dentro de Heph.' },
  { icon: MoonStar, title: 'Horóscopo', text: 'Lectura del día por signo, con datos actualizados y carta.' }
];

const SHOTS = [
  { src: '/screens/ejemplo-chats.jpg', label: 'Mensajes', alt: 'Vista de ejemplo de conversaciones de Heph en el celular' },
  { src: '/screens/ejemplo-inicio.jpg', label: 'Inicio', alt: 'Vista de ejemplo del inicio de Heph con publicaciones y amigos' },
  { src: '/screens/ejemplo-historias.jpg', label: 'Historias y noticias', alt: 'Vista de ejemplo de historias y noticias de Heph' },
  { src: '/screens/ejemplo-horoscopo.jpg', label: 'Horóscopo', alt: 'Vista de ejemplo del horóscopo de Heph en el celular' },
  { src: '/screens/ejemplo-ubicacion.jpg', label: 'Ubicación', alt: 'Vista de ejemplo de ubicación compartida en Heph' }
];

const NODES = [
  { title: 'Vos', sub: 'Tu cuenta' },
  { title: 'Mensajes', sub: 'Chat y video' },
  { title: 'Comunidades', sub: 'Grupos propios' },
  { title: 'Tu gente', sub: 'Sin intermediarios' }
];

function readRemembered() {
  try {
    if (localStorage.getItem(REMEMBER_KEY) !== '1') return null;
    const username = localStorage.getItem(USER_KEY) || '';
    const password = localStorage.getItem(PASS_KEY) || '';
    return username && password ? { username, password } : null;
  } catch {
    return null;
  }
}

function track(event) {
  try {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, page: '/' })
    }).catch(() => {});
  } catch { /* la métrica nunca debe romper la app */ }
}

export default function Auth({ onAuthenticated }) {
  const rootRef = useRef(null);
  const [view, setView] = useState('login');
  const [serverUrl, setUrl] = useState(getServerUrl());
  const automatic = isServerUrlAutomatic();
  const remembered = useRef(readRemembered());
  const [username, setUsername] = useState(remembered.current?.username || '');
  const [password, setPassword] = useState(remembered.current?.password || '');
  const [displayName, setDisplayName] = useState('');
  // Viene marcado por defecto: nadie tiene que acordarse de tocar la casilla.
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const autoTried = useRef(false);
  const [sales, setSales] = useState({});

  useEffect(() => {
    fetch('/config-ventas.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setSales)
      .catch(() => {});
  }, []);

  // Movimiento ligero: revelar al entrar en pantalla y volver al estado inicial al salir.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !('IntersectionObserver' in window)) return undefined;
    const items = root.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  function prepare() {
    if (!automatic) {
      if (!serverUrl.trim()) {
        setError('Escribe la URL del servidor.');
        return false;
      }
      setServerUrl(serverUrl.trim());
    }
    return true;
  }

  function storeSession(data, credentials = null) {
    localStorage.setItem('nexus_token', data.token);
    if (credentials) {
      localStorage.setItem(USER_KEY, credentials.username.trim().toLowerCase());
      localStorage.setItem(PASS_KEY, credentials.password);
      localStorage.setItem(REMEMBER_KEY, '1');
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(PASS_KEY);
      localStorage.removeItem(REMEMBER_KEY);
    }
    onAuthenticated(data.user);
  }

  async function authenticate(kind, userValue, passValue, nameValue = '') {
    setError('');
    if (!prepare()) return false;
    setBusy(true);
    try {
      const data = await api(kind === 'login' ? '/auth/login' : '/auth/register', {
        method: 'POST',
        auth: false,
        body: {
          username: userValue.trim().toLowerCase(),
          password: passValue,
          displayName: nameValue.trim()
        }
      });
      storeSession(data, remember ? { username: userValue, password: passValue } : null);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (autoTried.current) return;
    autoTried.current = true;
    const saved = remembered.current;
    if (saved && !localStorage.getItem('nexus_token')) {
      authenticate('login', saved.username, saved.password);
    }
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    authenticate(view === 'register' ? 'register' : 'login', username, password, displayName);
  }

  const downloadUrl = sales.apkUrl || '/Nexus.apk';
  const contactUrl = sales.contactWhatsapp || WA;
  const supportUrl = sales.payPro5 || contactUrl;

  return (
    <div className="auth-screen" ref={rootRef}>
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <a className="lp-brand" href="/" aria-label="Heph, inicio"><span>H</span><b>HEPH</b></a>
          <nav>
            <a href="#funciones">Funciones</a>
            <a href="#pantallas">Pantallas</a>
            <a href="/empresas">Empresas</a>
            <a href="/descargar">Descargar</a>
          </nav>
          <a className="lp-nav-login" href="#acceso">Entrar</a>
        </div>
      </header>

      <main className="lp-main">
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <div className="lp-hero-logo" aria-label="HEPH, conectados">
              <svg className="lp-logo-rays" viewBox="0 0 460 150" aria-hidden="true">
                <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M34 72 L8 58" />
                  <path d="M34 94 L10 110" />
                  <path d="M426 72 L452 58" />
                  <path d="M426 94 L450 110" />
                  <path d="M148 24 L132 10" />
                  <path d="M312 24 L328 10" />
                  <path d="M148 132 L132 146" />
                  <path d="M312 132 L328 146" />
                </g>
                <ellipse className="lp-logo-orbit" cx="230" cy="82" rx="202" ry="56" />
              </svg>
              <span className="lp-logo-word">HEPH</span>
              <span className="lp-logo-tag">· conectados ·</span>
            </div>
            <p className="lp-eyebrow">Red social propia · Argentina</p>
            <h1>Tu gente, tus conversaciones, tu servidor.</h1>
            <p className="lp-lead">
              Mensajes, llamadas, historias, comunidades, noticias y horóscopo en una sola app.
              Usá la misma cuenta en Android, Windows y el navegador.
            </p>
            <div className="lp-actions">
              <a className="lp-btn lp-btn-solid" href={downloadUrl} onClick={() => track('apk_click')}>
                Descargar para Android <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <a className="lp-btn lp-btn-text" href="#pantallas">
                Ver pantallas <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
            <p className="lp-fine">Entrás con usuario y contraseña. Sin Google, correo ni SMS.</p>
          </div>

          <div className="lp-access" id="acceso">
            <div className="lp-access-head"><b>Ingresar a Heph</b><span className="lp-access-index">Cuenta propia</span></div>
            <div className="auth-card">
              {automatic ? (
                <small className="hint">Conectado automáticamente a {serverUrl}</small>
              ) : (
                <label>
                  URL del servidor
                  <input
                    type="text"
                    value={serverUrl}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://tu-app.onrender.com"
                    spellCheck={false}
                  />
                </label>
              )}

              <form onSubmit={handleSubmit}>
                <div className="tabs">
                  <button type="button" className={view === 'login' ? 'active' : ''} onClick={() => { setView('login'); setError(''); }}>
                    Iniciar sesión
                  </button>
                  <button type="button" className={view === 'register' ? 'active' : ''} onClick={() => { setView('register'); setError(''); }}>
                    Crear cuenta
                  </button>
                </div>

                <label>
                  Usuario
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="mi_usuario"
                    autoComplete="username"
                    required
                  />
                </label>

                {view === 'register' && (
                  <label>
                    Nombre visible
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Cómo te verán tus amigos"
                      required
                    />
                  </label>
                )}

                <label>
                  Contraseña
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    autoComplete={view === 'login' ? 'current-password' : 'new-password'}
                    required
                  />
                </label>

                <label className="remember-row">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  Recordarme en este dispositivo
                </label>
                <small className="hint">Si cerrás sesión a propósito, se borran los datos guardados.</small>

                {error && <div className="error-box">{error}</div>}

                <button className="primary wide" type="submit" disabled={busy}>
                  {busy ? 'Un momento…' : view === 'login' ? 'Entrar' : 'Crear cuenta'}
                </button>
                <small className="hint">
                  Al entrar aceptás la <a href="/privacy.html" target="_blank" rel="noreferrer">política de privacidad</a>.
                </small>
              </form>
            </div>
            <p className="lp-access-foot">Tus datos quedan en el servidor de Heph. <a href="/privacy.html" target="_blank" rel="noreferrer">Cómo los manejamos</a></p>
          </div>
        </section>

        <section className="lp-shot reveal" aria-label="Heph en la computadora">
          <div className="lp-shot-bar"><i /><i /><i /><span>heph · escritorio</span></div>
          <img src="/screens/ejemplo-pc.jpg" alt="Vista de ejemplo de Heph en la computadora: menú, mensajes directos y publicaciones" loading="lazy" />
          <p className="lp-shot-cap">La misma cuenta en la PC: menú, mensajes, avisos, noticias y comunidades. Usuarios y textos de ejemplo.</p>
        </section>

        <section className="lp-section" id="funciones">
          <div className="lp-section-head reveal"><span>01 / Funciones</span><h2>Lo que hay adentro</h2></div>
          <div className="lp-features">
            {FEATURES.map(({ icon: Icon, title, text }, index) => (
              <div className="lp-feature reveal" style={{ '--d': `${(index % 3) * 90}ms` }} key={title}>
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                <div><b>{title}</b><p>{text}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-section lp-net-section" id="conexion">
          <div className="lp-section-head reveal"><span>02 / Conexión</span><h2>Un solo hilo entre vos y tu gente</h2><p>Mensajes, comunidades y noticias comparten la misma cuenta.</p></div>
          <div className="lp-net reveal">
            <div className="lp-net-line-wrap" aria-hidden="true">
              <svg viewBox="0 0 100 2" preserveAspectRatio="none">
                <path className="lp-net-track" d="M0 1 H100" />
                <path className="lp-net-draw" d="M0 1 H100" pathLength="1" />
                <path className="lp-net-flow" d="M0 1 H100" pathLength="1" />
              </svg>
            </div>
            <div className="lp-net-nodes">
              {NODES.map((node, index) => (
                <div className="lp-net-node" style={{ '--d': `${index * 180}ms` }} key={node.title}>
                  <i />
                  <b>{node.title}</b>
                  <span>{node.sub}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section" id="pantallas">
          <div className="lp-section-head reveal">
            <span>03 / Pantallas</span>
            <h2>Así se ve en el celular</h2>
            <p>Vistas de ejemplo con datos ficticios: la interfaz es Heph, las conversaciones no son de nadie.</p>
          </div>
          <div className="lp-shots">
            {SHOTS.map((shot, index) => (
              <div className="lp-phone reveal" style={{ '--d': `${index * 100}ms` }} key={shot.src}>
                <div className="lp-phone-frame"><img src={shot.src} alt={shot.alt} loading="lazy" /></div>
                <b>{shot.label}</b>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-section lp-split">
          <div className="reveal">
            <span>04 / Instituciones</span>
            <h2>Empresas y escuelas</h2>
          </div>
          <div className="lp-split-cols reveal">
            <div>
              <h3>Empresas</h3>
              <p>Comunidades privadas, canales de atención y videollamadas de equipo con una sola cuenta.</p>
              <a href="/empresas">Heph para empresas →</a>
              <p style={{ marginTop: '10px' }}><a href="/enterprise">Enterprise, tipo Meet →</a></p>
            </div>
            <div>
              <h3>Escuelas</h3>
              <p>Grupos por curso, avisos a familias y clases por video, sin depender de tres apps distintas.</p>
              <a href="/escuelas">Heph para escuelas →</a>
            </div>
          </div>
        </section>

        <section className="lp-cta reveal">
          <div>
            <span>05 / Contacto</span>
            <h2>¿Querés hablar conmigo?</h2>
            <p>Desarrollo, integraciones, licencias o una consulta. Escribime directo por WhatsApp.</p>
          </div>
          <a className="lp-btn lp-btn-light" href={contactUrl} target="_blank" rel="noreferrer" onClick={() => track('contacto_click')}>
            Abrir WhatsApp <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </section>

        <footer className="lp-footer">
          <span>© 2026 Heph · Emanuel Nicolás Maggio De Maggi (emaggi22), único titular.</span>
          <span>
            <a href="/descargar">Descargar</a>
            <a href="/privacy.html" target="_blank" rel="noreferrer">Privacidad</a>
            <a href={supportUrl} target="_blank" rel="noreferrer" onClick={() => track('pro_click')}>Apoyar Heph</a>
          </span>
        </footer>
      </main>
    </div>
  );
}
