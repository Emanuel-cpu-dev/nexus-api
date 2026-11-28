import { getServerUrl } from './config.js';
import { UI_CODE } from './version.js';

const ACK_KEY = 'nexus_ui_update_ack';

// La interfaz se sirve desde Render también en Android. Si el WebView guardó
// una versión vieja en caché, la comparamos con la publicada y ofrecemos
// recargar con un parámetro nuevo para que traiga los archivos actuales.
export async function checkUiUpdate() {
  try {
    const response = await fetch(`${getServerUrl()}/api/ui-version`, { cache: 'no-store' });
    if (!response.ok) return null;
    const remote = await response.json();
    const acknowledged = Number(localStorage.getItem(ACK_KEY)) || 0;
    if (!remote.uiCode || remote.uiCode <= UI_CODE || acknowledged >= remote.uiCode) return null;
    return remote;
  } catch {
    return null;
  }
}

export function applyUiUpdate(update) {
  if (!update?.uiCode) return;
  localStorage.setItem(ACK_KEY, String(update.uiCode));
  const url = new URL(window.location.href);
  url.searchParams.set('nexus_ui', String(update.uiCode));
  url.searchParams.set('_', String(Date.now()));
  window.location.replace(url.toString());
}
