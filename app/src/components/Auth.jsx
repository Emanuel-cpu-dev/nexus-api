import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { getServerUrl, setServerUrl, isServerUrlAutomatic } from '../config.js';
import BrandWordmark from './BrandWordmark.jsx';

const USER_KEY = 'nexus_user';
const PASS_KEY = 'nexus_pass';
const REMEMBER_KEY = 'nexus_remember';
const WA = 'https://wa.me/5493516990418?text=Hola%20Emanuel%2C%20quiero%20hablar%20con%20vos%20sobre%20Heph.';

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
    <div className="auth-screen">
      <section className="landing">
        <div className="landing-hero">
          <span className="landing-tag">red social · chat · videollamadas · comunidades</span>
          <h1>Todo lo que querés,<br />en una sola app.</h1>
          <p className="landing-lead">
            Heph junta mensajes, llamadas, videollamadas, historias, comunidades, noticias reales y horóscopo.
            En tu celular y en tu PC. Entrás con usuario y contraseña, sin Google, correo ni SMS.
          </p>
          <div className="landing-actions">
            <a className="landing-btn primary" href={downloadUrl} onClick={() => track('apk_click')}>
              Descargar gratis para Android
            </a>
            <a className="landing-btn ghost" href={contactUrl} target="_blank" rel="noreferrer" onClick={() => track('contacto_click')}>
              Hablar con el creador
            </a>
            <a className="landing-btn gold" href={supportUrl} target="_blank" rel="noreferrer" onClick={() => track('pro_click')}>
              Apoyar Heph · USD 5
            </a>
          </div>
          <p className="landing-note">Gratis para usar. El apoyo de USD 5 es opcional y se coordina por WhatsApp.</p>
        </div>

        <div className="landing-grid">
          <div className="landing-card"><span>💬</span><b>Mensajes</b><p>Chats individuales y grupales, menciones y avisos que llegan al celular y a la PC.</p></div>
          <div className="landing-card"><span>📞</span><b>Llamadas y video</b><p>Audio, videollamadas y pantalla compartida. Lo mismo en Android, Windows y web.</p></div>
          <div className="landing-card"><span>✨</span><b>Historias</b><p>Publicá momentos, mirá los de tus amigos y reaccioná en un solo lugar.</p></div>
          <div className="landing-card"><span>👥</span><b>Comunidades</b><p>Grupos por tema, curso o equipo, con administradores y espacios privados.</p></div>
          <div className="landing-card"><span>📰</span><b>Noticias</b><p>Resúmenes reales del día, sin salir de la app ni perderte entre diez sitios.</p></div>
          <div className="landing-card"><span>🔮</span><b>Horóscopo</b><p>Tu signo, tu lectura diaria y la carta del día, al lado de tus chats.</p></div>
        </div>

        <h2 className="landing-h2">Así se ve Heph</h2>
        <p className="landing-sub">Vistas previas ilustrativas de las pantallas principales.</p>
        <div className="mock-grid">
          <div className="mock-card">
            <b>Chat e historias</b>
            <div className="mock-screen mock-chat">
              <div className="mock-stories"><i /><i /><i /><i /><i /></div>
              <div className="mock-bubble other">Hola, ¿vemos la peli?</div>
              <div className="mock-bubble me">¡Dale! A las 21</div>
              <div className="mock-bubble other">Nos vemos en Cine · general</div>
              <div className="mock-input" />
            </div>
            <p>Mensajes, reacciones y el canal de cine en la misma conversación.</p>
          </div>
          <div className="mock-card">
            <b>Videollamadas</b>
            <div className="mock-screen mock-video">
              <div className="mock-video-grid"><i /><i /><i /><i /><i /><i /></div>
              <div className="mock-controls"><i /> <i /> <i /></div>
            </div>
            <p>Llamadas de audio y video con varias personas y pantalla compartida.</p>
          </div>
          <div className="mock-card">
            <b>Comunidades</b>
            <div className="mock-screen mock-community">
              <div className="mock-side"><i /><i /><i /><i /></div>
              <div className="mock-posts"><i /><i /><i /></div>
            </div>
            <p>Grupos, publicaciones y canales por tema o por institución.</p>
          </div>
          <div className="mock-card">
            <b>Noticias</b>
            <div className="mock-screen mock-news">
              <div className="mock-news-hero" />
              <div className="mock-news-row"><i /><i /><i /></div>
            </div>
            <p>La actualidad del día, resumida y a mano en la app.</p>
          </div>
          <div className="mock-card">
            <b>Horóscopo</b>
            <div className="mock-screen mock-horoscope">
              <div className="mock-zodiac">♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓</div>
              <div className="mock-horo-card" />
            </div>
            <p>Lectura diaria, signo y carta, sin abrir otra app.</p>
          </div>
        </div>

        <h2 className="landing-h2">Para quién</h2>
        <div className="landing-grid">
          <div className="landing-card"><span>👤</span><b>Personas</b><p>Chateá, llamá, compartí historias y mirá noticias y horóscopo con amigos y familia.</p></div>
          <div className="landing-card"><span>🏢</span><b>Empresas</b><p>Comunidades privadas, atención a clientes y videollamadas. <a href="/empresas">Ver más →</a></p></div>
          <div className="landing-card"><span>🎓</span><b>Escuelas</b><p>Grupos por curso, avisos a familias y clases por video. <a href="/escuelas">Ver más →</a></p></div>
          <div className="landing-card"><span>🚀</span><b>Enterprise</b><p>Plan corporativo tipo Meet, armado por nosotros. <a href="/enterprise">Ver más →</a></p></div>
        </div>

        <div className="landing-steps">
          <div><b>1</b><span>Descargá la app o entrá desde el navegador.</span></div>
          <div><b>2</b><span>Creá tu cuenta con usuario y contraseña.</span></div>
          <div><b>3</b><span>Invitá a tu gente y armá tus comunidades.</span></div>
        </div>

        <div className="landing-cta">
          <b>¿Querés que lo armemos para tu equipo, tu escuela o tu proyecto?</b>
          <p>Escribinos por WhatsApp: desarrollo a medida, integraciones, licencias o simplemente para charlar.</p>
          <a className="landing-btn primary" href={contactUrl} target="_blank" rel="noreferrer" onClick={() => track('contacto_click')}>
            Hablar por WhatsApp
          </a>
        </div>

        <p className="landing-owner">
          Creador y único titular: Emanuel Nicolás Maggio De Maggi (emaggi22).
          No vendemos datos. <a href="/privacy.html" target="_blank" rel="noreferrer">Privacidad</a> ·
          <a href="/descargar">Página de descarga</a>
        </p>
      </section>

      <div className="auth-card">
        <BrandWordmark />
        <p className="muted">Tu espacio para hablar, llamar y ver videos juntos.</p>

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

          <small className="hint">
            Entrá con tu usuario y contraseña. Si sos nuevo, elegí Crear cuenta.
          </small>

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
          <small className="hint">
            Al entrar aceptás la <a href="https://nexus-api-cdxi.onrender.com/privacy.html" target="_blank" rel="noreferrer">política de privacidad</a>.
          </small>

          {error && <div className="error-box">{error}</div>}

          <button className="primary wide" type="submit" disabled={busy}>
            {busy ? 'Un momento…' : view === 'login' ? 'Entrar' : 'Crear cuenta'}
          </button>
        </form>
      </div>
    </div>
  );
}
