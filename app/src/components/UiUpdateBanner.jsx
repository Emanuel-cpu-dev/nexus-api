import { isNativeApp } from '../updater.js';

export default function UiUpdateBanner({ update, onInstall }) {
  if (!update) return null;
  const native = isNativeApp();
  return (
    <div className="update-banner force" role="status">
      <span className="update-icon">{native ? '📱' : '🖥️'}</span>
      <div className="grow">
        <strong>Nueva versión de Heph disponible</strong>
        <div className="tiny muted">
          {update.notes || `Interfaz ${update.uiVersion || update.uiCode}`}
          {' · '}Tocá Actualizar para cargarla. No hay que descargar ni instalar nada.
        </div>
      </div>
      <button type="button" className="primary small" onClick={onInstall}>Actualizar</button>
    </div>
  );
}
