import { useRef, useState } from 'react';
import { api, uploadFile } from '../api.js';
import Avatar from './Avatar.jsx';

const MAX_STORY_BYTES = 50 * 1024 * 1024;
const MIME_BY_EXT = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', heic: 'image/heic', heif: 'image/heif',
  mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm'
};

function storyMime(file) {
  const type = String(file?.type || '').toLowerCase();
  if (/^(image|video)\//.test(type) && type !== 'image/heic' && type !== 'image/heif') return type;
  const ext = String(file?.name || '').split('.').pop()?.toLowerCase() || '';
  return MIME_BY_EXT[ext] || type || '';
}

export default function StoryBar({ groups = [], me, horoscope, onHoroscope, onOpen, onChange, onError }) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const [progress, setProgress] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const own = groups.find((group) => group.user?.id === me?.id);
  const others = groups.filter((group) => group.user?.id !== me?.id);

  async function attach(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCreateOpen(false);
    try {
      if (file.size > MAX_STORY_BYTES) {
        throw new Error('La historia no puede superar 50 MB. Probá con un video más corto.');
      }
      if (!/^(image|video)\//.test(storyMime(file))) {
        throw new Error('La historia debe ser una foto o un video (JPG, PNG, WEBP o MP4).');
      }
      setProgress(0);
      const uploaded = await uploadFile(file, setProgress);
      if (!/^(image|video)\//.test(uploaded?.mime || '')) {
        throw new Error('No se pudo reconocer el archivo. Probá con JPG, PNG o MP4.');
      }
      await api('/stories', { method: 'POST', body: { fileId: uploaded.id } });
      await onChange?.();
    } catch (error) {
      onError?.(error.message);
    } finally {
      setProgress(null);
      event.target.value = '';
    }
  }

  function openGroup(group) {
    if (group?.items?.length) onOpen?.(group.user.id, group.items[0].id);
  }

  return (
    <div className="story-bar card">
      <div className="story-bar-list">
        {horoscope && (
          <button
            type="button"
            className="story-item horoscope-item"
            title={`Horóscopo del ${horoscope.title || 'día'}`}
            onClick={() => onHoroscope?.()}
          >
            <span className="story-ring horoscope-ring"><span className="story-symbol">✨</span></span>
            <span className="story-name">Horóscopo</span>
            <span className="story-today">HOY {String(horoscope.date || '').slice(8)}</span>
          </button>
        )}
        <div className="story-own-wrap">
          <button
            type="button"
            className="story-item"
            onClick={() => (own?.items?.length ? openGroup(own) : setCreateOpen((value) => !value))}
          >
            <span className={`story-ring ${own?.seen ? 'seen' : ''}`}>
              <Avatar user={me} size="sm" />
            </span>
            <span className="story-name">Tu historia</span>
          </button>
          <button
            type="button"
            className="story-plus"
            title="Agregar a tu historia"
            onClick={() => setCreateOpen((value) => !value)}
          >
            +
          </button>
        </div>
        {others.map((group) => (
          <button type="button" className="story-item" key={group.user.id} onClick={() => openGroup(group)}>
            <span className={`story-ring ${group.seen ? 'seen' : ''}`}>
              <Avatar user={group.user} size="sm" />
            </span>
            <span className="story-name">{group.user.displayName}</span>
          </button>
        ))}
      </div>
      {createOpen && (
        <div className="story-create-menu">
          <button type="button" onClick={() => cameraRef.current?.click()}>📷 Sacar foto</button>
          <button type="button" onClick={() => galleryRef.current?.click()}>🖼️ Elegir foto o video</button>
        </div>
      )}
      {progress !== null && (
        <div className="progress story-progress-upload"><div style={{ width: `${progress}%` }} /></div>
      )}
      <input ref={galleryRef} type="file" accept="image/*,video/*" hidden onChange={attach} />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*,video/*"
        capture="environment"
        hidden
        onChange={attach}
      />
    </div>
  );
}
