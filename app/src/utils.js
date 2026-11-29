export function initials(name = '') {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(value) {
  if (!value) return '';
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (!Number.isFinite(seconds)) return '';
  if (seconds < 60) return 'ahora';
  if (seconds < 3600) return `hace ${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `hace ${Math.floor(seconds / 3600)} h`;
  return `hace ${Math.floor(seconds / 86400)} d`;
}

export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

export function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function isImage(mime = '') {
  return String(mime).startsWith('image/');
}

export function isVideo(mime = '') {
  return String(mime).startsWith('video/');
}

export function secondsToClock(value = 0) {
  const total = Math.max(0, Math.floor(Number(value) || 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function youtubeIdFromUrl(value) {
  try {
    const url = new URL(String(value || ''));
    if (url.hostname.endsWith('youtu.be')) return url.pathname.slice(1);
    if (url.hostname.includes('youtube.com')) {
      const param = url.searchParams.get('v');
      if (param) return param;
      const match = url.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)/);
      if (match) return match[1];
    }
  } catch {
    /* no es una URL absoluta */
  }
  return null;
}

export function openExternal(url) {
  const value = String(url || '');
  if (!/^https?:\/\//i.test(value)) return;
  const fallback = () => window.open(value, '_blank', 'noopener,noreferrer');
  if (window.electronAPI?.openExternal) {
    try {
      Promise.resolve(window.electronAPI.openExternal(value))
        .then((ok) => { if (ok === false) fallback(); })
        .catch(fallback);
      return;
    } catch {
      /* caemos al navegador del sistema */
    }
  }
  fallback();
}
