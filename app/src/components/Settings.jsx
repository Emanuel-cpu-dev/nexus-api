import { useEffect, useRef, useState } from 'react';
import { api, uploadFile } from '../api.js';
import { getServerUrl, setServerUrl, isServerUrlAutomatic, fileUrl } from '../config.js';
import { STATUSES } from '../preferences.js';
import { DEFAULT_THEME, THEME_PRESETS, compressBackground, normalizeTheme } from '../theme.js';

export default function Settings({
  onLogout, status, onStatus, soundOn, onToggleSound, isOwner = false,
  theme, onThemePreview, onThemeSaved
}) {
  const [url, setUrl] = useState(getServerUrl());
  const [turn, setTurn] = useState(() => localStorage.getItem('nexus_turn') || '');
  const [message, setMessage] = useState('');

  const [draft, setDraft] = useState(() => normalizeTheme(theme));
  const [dirty, setDirty] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [themeMessage, setThemeMessage] = useState('');
  const [themeError, setThemeError] = useState('');
  const dirtyRef = useRef(false);
  const themeRef = useRef(normalizeTheme(theme));

  useEffect(() => {
    setUrl(getServerUrl());
  }, []);

  // Al entrar o cuando el servidor devuelve otro tema, sincronizamos el borrador.
  useEffect(() => {
    const next = normalizeTheme(theme);
    themeRef.current = next;
    setDraft(next);
    setDirty(false);
    dirtyRef.current = false;
  }, [theme]);

  // Vista previa inmediata, sin guardar todavía.
  useEffect(() => {
    if (dirty) onThemePreview(draft);
  }, [draft, dirty, onThemePreview]);

  // Si se va de Ajustes sin guardar, vuelve al tema que estaba aplicado.
  useEffect(() => () => {
    if (dirtyRef.current) onThemePreview(themeRef.current);
  }, [onThemePreview]);

  function updateDraft(patch) {
    setDraft((current) => normalizeTheme({ ...current, ...patch }));
    setDirty(true);
    dirtyRef.current = true;
    setThemeMessage('');
    setThemeError('');
  }

  function save(event) {
    event.preventDefault();
    setServerUrl(url);
    if (turn.trim()) {
      try {
        JSON.parse(turn);
        localStorage.setItem('nexus_turn', turn.trim());
      } catch {
        setMessage('El JSON del TURN no es válido.');
        return;
      }
    } else {
      localStorage.removeItem('nexus_turn');
    }
    setMessage('Guardado. Reinicia Heph para aplicar el cambio de servidor.');
  }

  async function saveTheme(event) {
    event.preventDefault();
    setSavingTheme(true);
    setThemeError('');
    setThemeMessage('');
    try {
      await api('/me', { method: 'PATCH', body: { theme: draft } });
      dirtyRef.current = false;
      setDirty(false);
      onThemeSaved(draft);
      setThemeMessage('Apariencia guardada. Ya se aplica en tu PC y en tu celular.');
    } catch (error) {
      setThemeError(error.message);
    } finally {
      setSavingTheme(false);
    }
  }

  async function pickBackground(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setThemeError('');
    setThemeMessage('');
    try {
      const compressed = await compressBackground(file);
      const uploaded = await uploadFile(compressed);
      updateDraft({ image: uploaded.url });
      setThemeMessage('Imagen lista. Guardá los cambios para que quede en tu cuenta.');
    } catch (error) {
      setThemeError(error.message);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  function useDefault() {
    setDraft(normalizeTheme(DEFAULT_THEME));
    setDirty(true);
    dirtyRef.current = true;
    setThemeMessage('Tema por defecto. Guardá para aplicarlo en todos tus dispositivos.');
    setThemeError('');
  }

  return (
    <div className="page settings-page">
      <h2>Configuración</h2>

      <form className="card settings-card" onSubmit={saveTheme}>
        <div className="settings-card-head">
          <div className="settings-icon">🎨</div>
          <div className="grow">
            <h3>Apariencia</h3>
            <p className="tiny muted">Tu color, tu fondo. Se guarda en tu cuenta.</p>
          </div>
        </div>
        <div className="settings-body">
          <div className="theme-preview" style={{
            backgroundImage: draft.image
              ? `linear-gradient(180deg, rgba(8, 9, 14, .25), rgba(8, 9, 14, .78)), url("${fileUrl(draft.image)}")`
              : 'none',
            backgroundColor: draft.bg
          }}>
            <span className="theme-preview-pill" style={{ background: draft.accent }}>Heph</span>
            <span className="theme-preview-text">Así se va a ver tu Heph.</span>
          </div>

          <div>
            <span className="tiny muted block theme-label">Estilos rápidos</span>
            <div className="theme-presets">
              {THEME_PRESETS.map((preset) => {
                const active = draft.accent === preset.accent && draft.bg === preset.bg;
                return (
                  <button
                    type="button"
                    key={preset.id}
                    className={`theme-preset${active ? ' active' : ''}`}
                    onClick={() => updateDraft({ accent: preset.accent, bg: preset.bg })}
                  >
                    <span className="theme-preset-dot" style={{ background: preset.accent }} />
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="theme-colors">
            <label className="settings-field">
              Color de acento
              <span className="theme-color-control">
                <input type="color" value={draft.accent} onChange={(event) => updateDraft({ accent: event.target.value })} />
                <code>{draft.accent.toUpperCase()}</code>
              </span>
            </label>
            <label className="settings-field">
              Color de fondo
              <span className="theme-color-control">
                <input type="color" value={draft.bg} onChange={(event) => updateDraft({ bg: event.target.value })} />
                <code>{draft.bg.toUpperCase()}</code>
              </span>
            </label>
          </div>
          <p className="tiny muted hint">
            El fondo se ajusta a un tono oscuro para que el texto y los paneles siempre se lean bien.
          </p>

          <div className="theme-image">
            <div className="theme-image-copy">
              <strong>Imagen de fondo</strong>
              <span className="tiny muted">JPG, PNG o WebP. Se comprime sola antes de subirla.</span>
            </div>
            <div className="theme-image-actions">
              <button type="button" className="ghost small" disabled={uploading} onClick={() => document.getElementById('theme-file')?.click()}>
                {uploading ? 'Subiendo…' : 'Subir imagen'}
              </button>
              {draft.image && (
                <button type="button" className="ghost small" onClick={() => updateDraft({ image: '' })}>
                  Quitar
                </button>
              )}
              <input id="theme-file" type="file" accept="image/*" hidden onChange={pickBackground} />
            </div>
          </div>

          {themeError && <div className="error-box">{themeError}</div>}
          {themeMessage && <div className="ok-box">{themeMessage}</div>}
        </div>
        <div className="settings-footer">
          <button type="button" className="ghost" onClick={useDefault}>Tema por defecto</button>
          <button type="submit" className="primary" disabled={savingTheme || uploading}>
            {savingTheme ? 'Guardando…' : 'Guardar apariencia'}
          </button>
        </div>
      </form>

      <form className={`card settings-card ${isOwner ? '' : 'settings-locked'}`} onSubmit={save}>
        <div className="settings-card-head">
          <div className="settings-icon">🛠️</div>
          <div className="grow">
            <h3>Servidor y llamadas</h3>
            <p className="tiny muted">Conexión y red de videollamadas</p>
          </div>
          {!isOwner && <span className="tiny muted">🔒 Solo el dueño</span>}
        </div>
        <div className="settings-body">
          {!isOwner && (
            <div className="lock-note">🔒 Estas opciones solo las puede cambiar el dueño de Heph.</div>
          )}
          <label className="settings-field">
            URL del servidor
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              readOnly={!isOwner || isServerUrlAutomatic()}
              disabled={!isOwner}
              spellCheck={false}
            />
          </label>
          <p className="tiny muted hint">
            {isServerUrlAutomatic()
              ? 'La interfaz se actualiza sola desde Render y se conecta automáticamente. No hace falta cambiar esta URL.'
              : 'Usa la URL de Render (https://…onrender.com) para conectarte desde cualquier PC.'}
          </p>
          <label className="settings-field">
            TURN (opcional, JSON)
            <textarea
              value={turn}
              onChange={(e) => setTurn(e.target.value)}
              rows={4}
              disabled={!isOwner}
              placeholder={'{"urls":"turn:servidor:3478","username":"user","credential":"pass"}'}
            />
          </label>
          <p className="tiny muted hint">
            Las llamadas usan STUN de Google. Si estás detrás de un firewall estricto, agregá un servidor TURN.
          </p>
          {message && <div className="ok-box">{message}</div>}
        </div>
        <div className="settings-footer">
          <button type="submit" className="primary" disabled={!isOwner || isServerUrlAutomatic()}>
            {isOwner ? 'Guardar cambios' : 'Solo el dueño puede guardar'}
          </button>
        </div>
      </form>

      <section className="card settings-card">
        <div className="settings-card-head">
          <div className="settings-icon">🔔</div>
          <div className="grow">
            <h3>Notificaciones y estado</h3>
            <p className="tiny muted">Avisos de mensajes y llamadas</p>
          </div>
        </div>
        <div className="settings-body">
          <label className="settings-check">
            <input type="checkbox" checked={soundOn} onChange={onToggleSound} />
            Sonido al recibir mensajes o llamadas
          </label>
          <p className="tiny muted hint">
            También podés silenciar rápido desde el ícono 🔔 al pie del menú.
          </p>
          <label className="settings-field">
            Mi estado
            <select value={status} onChange={(event) => onStatus(event.target.value)}>
              {STATUSES.map((item) => (
                <option key={item.id} value={item.id}>{item.icon} {item.label}</option>
              ))}
            </select>
          </label>
          <p className="tiny muted hint">
            Ocupado y Durmiendo no muestran avisos emergentes ni suenan. Tus amigos ven el estado al costado de tu nombre.
          </p>
        </div>
      </section>

      <section className="card settings-card">
        <div className="settings-card-head">
          <div className="settings-icon">🚪</div>
          <div className="grow">
            <h3>Sesión</h3>
            <p className="tiny muted">Cerrar la sesión actual</p>
          </div>
        </div>
        <div className="settings-footer">
          <button type="button" className="danger" onClick={onLogout}>Cerrar sesión</button>
        </div>
      </section>
    </div>
  );
}
