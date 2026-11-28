import { useEffect, useRef, useState } from 'react';
import { api, uploadFile } from '../api.js';
import { fileUrl } from '../config.js';
import { getSocket } from '../socket.js';
import { formatSize, isImage, isVideo, timeAgo } from '../utils.js';
import Avatar from './Avatar.jsx';

export default function UserProfile({ user, onBack, onDm }) {
  const [posts, setPosts] = useState([]);
  const [privateProfile, setPrivateProfile] = useState(Boolean(user.privateProfile));
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [fileId, setFileId] = useState(null);
  const [fileName, setFileName] = useState('');
  const [progress, setProgress] = useState(null);
  const [busy, setBusy] = useState(false);
  const [openComments, setOpenComments] = useState(null);
  const [commentText, setCommentText] = useState('');
  const fileInput = useRef(null);
  const cameraInput = useRef(null);

  const canPost = user.friendState === 'friend' && !privateProfile;

  useEffect(() => {
    let cancelled = false;
    setPrivateProfile(Boolean(user.privateProfile));
    setError('');
    api(`/users/${user.id}`)
      .then((data) => {
        if (cancelled) return;
        setPrivateProfile(Boolean(data.private));
        setPosts(data.posts || []);
      })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [user.id]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const onNew = (event) => {
      if (event?.ownerId !== user.id || !event.post) return;
      setPosts((current) => (current.some((item) => item.id === event.post.id)
        ? current
        : [event.post, ...current]));
    };
    const onDeleted = (event) => {
      if (event?.ownerId !== user.id) return;
      setPosts((current) => current.filter((item) => item.id !== event.id));
    };
    socket.on('wall:new', onNew);
    socket.on('wall:deleted', onDeleted);
    return () => {
      socket.off('wall:new', onNew);
      socket.off('wall:deleted', onDeleted);
    };
  }, [user.id]);

  async function publish(event) {
    event.preventDefault();
    if (busy || (!text.trim() && !fileId)) return;
    setError('');
    setBusy(true);
    try {
      const data = await api('/posts', {
        method: 'POST',
        body: { text: text.trim(), fileId, profileOwnerId: user.id }
      });
      setPosts((current) => [data.post, ...current]);
      setText('');
      setFileId(null);
      setFileName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function attach(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setProgress(0);
    try {
      const uploaded = await uploadFile(file, setProgress);
      setFileId(uploaded.id);
      setFileName(uploaded.name);
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
      event.target.value = '';
    }
  }

  async function toggleLike(post) {
    try {
      const data = await api(`/posts/${post.id}/like`, { method: 'POST' });
      setPosts((current) => current.map((item) => (
        item.id === post.id ? { ...item, liked: data.liked, likes: data.likes } : item
      )));
    } catch (err) {
      setError(err.message);
    }
  }

  async function addComment(post) {
    if (!commentText.trim()) return;
    try {
      const data = await api(`/posts/${post.id}/comments`, {
        method: 'POST',
        body: { text: commentText.trim() }
      });
      setPosts((current) => current.map((item) => (
        item.id === post.id ? { ...item, comments: [...(item.comments || []), data.comment] } : item
      )));
      setCommentText('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page">
      <button type="button" className="ghost" onClick={onBack}>← Volver</button>
      <div className="card profile-card">
        <div className="profile-preview">
          <Avatar user={user} size="xl" />
          <strong>{user.displayName}</strong>
          <span className="muted">@{user.username}{privateProfile ? ' · 🔒 Privado' : ''}</span>
          <span className={`presence-dot inline ${user.online ? 'online' : ''}`} />
          {user.bio && <p className="muted">{user.bio}</p>}
          <button type="button" className="primary" onClick={onDm}>💬 Enviar mensaje</button>
        </div>
      </div>

      <h2>Publicaciones de {user.displayName}</h2>
      {error && <div className="error-box">{error}</div>}

      {canPost && (
        <form className="card composer wall-composer" onSubmit={publish}>
          <small className="hint">Escribí en el muro de {user.displayName}. Tus amigos lo verán en su perfil.</small>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={`Dejale un mensaje a ${user.displayName}…`}
            rows={3}
          />
          {fileId && (
            <div className="chip">
              📎 {fileName}
              <button type="button" onClick={() => { setFileId(null); setFileName(''); }}>✕</button>
            </div>
          )}
          {progress !== null && <div className="progress"><div style={{ width: `${progress}%` }} /></div>}
          <div className="composer-actions">
            <input ref={fileInput} type="file" hidden onChange={attach} />
            <input
              ref={cameraInput}
              type="file"
              accept="image/*,video/*"
              capture="environment"
              hidden
              onChange={attach}
            />
            <button type="button" className="ghost" onClick={() => fileInput.current?.click()}>📎 Adjuntar</button>
            <button type="button" className="ghost" onClick={() => cameraInput.current?.click()}>📷 Cámara</button>
            <button type="submit" className="primary" disabled={busy || (!text.trim() && !fileId)}>
              {busy ? 'Publicando…' : 'Publicar en su muro'}
            </button>
          </div>
        </form>
      )}

      <div className="post-list">
        {posts.length === 0 && (
          <p className="muted empty-state">
            {privateProfile
              ? 'Este perfil es privado. Sus publicaciones solo son visibles para sus amigos.'
              : 'Todavía no hay publicaciones en este muro.'}
          </p>
        )}
        {posts.map((post) => (
          <article className="card post" key={post.id}>
            <header className="post-head">
              <Avatar user={post.author} />
              <div className="grow">
                <strong>{post.author?.displayName || user.displayName}</strong>
                <div className="tiny muted">@{post.author?.username || user.username} · {timeAgo(post.createdAt)}</div>
                {post.profileOwnerId && (
                  <div className="tiny wall-badge">📌 En el muro de {post.profileOwner?.displayName || user.displayName}</div>
                )}
              </div>
            </header>
            {post.text && <p className="post-text">{post.text}</p>}
            {post.file && isImage(post.file.mime) && (
              <img className="post-media" src={fileUrl(post.file.url)} alt={post.file.name} />
            )}
            {post.file && isVideo(post.file.mime) && (
              <video className="post-media" src={fileUrl(post.file.url)} controls />
            )}
            {post.file && !isImage(post.file.mime) && !isVideo(post.file.mime) && (
              <a className="file-chip" href={fileUrl(post.file.url)} target="_blank" rel="noreferrer">
                📎 {post.file.name} <span className="muted">({formatSize(post.file.size)})</span>
              </a>
            )}
            <div className="post-actions">
              <button
                type="button"
                className="ghost"
                onClick={() => toggleLike(post)}
              >
                ❤️ {post.likes || 0}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => setOpenComments(openComments === post.id ? null : post.id)}
              >
                💬 {post.comments?.length || 0}
              </button>
            </div>
            {openComments === post.id && (
              <div className="comments">
                {(post.comments || []).map((comment) => (
                  <div className="comment" key={comment.id}>
                    <Avatar user={comment.author} size="xs" />
                    <div className="comment-body">
                      <div className="comment-meta">
                        <strong className="tiny">{comment.author?.displayName || 'Alguien'}</strong>
                        <span className="tiny muted">@{comment.author?.username || 'usuario'} · {timeAgo(comment.createdAt)}</span>
                      </div>
                      <span className="comment-text">{comment.text}</span>
                    </div>
                  </div>
                ))}
                <div className="comment-input">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') addComment(post); }}
                    placeholder="Escribe un comentario…"
                  />
                  <button type="button" className="primary small" onClick={() => addComment(post)}>Enviar</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
