import {
  Bell, Globe2, House, MapPin, MessageCircle, MessagesSquare,
  Newspaper, Radio as RadioIcon, Settings, Trophy, UserRound, Users
} from 'lucide-react';
import Avatar from './Avatar.jsx';
import BrandWordmark from './BrandWordmark.jsx';
import { isNativeApp } from '../updater.js';
import { UI_VERSION } from '../version.js';
import { STATUSES } from '../preferences.js';

const NAV = [
  { id: 'home', icon: House, label: 'Inicio', short: 'Inicio' },
  { id: 'friends', icon: Users, label: 'Amigos', short: 'Amigos' },
  { id: 'messages', icon: MessageCircle, label: 'Mensajes', short: 'Chats' },
  { id: 'notifications', icon: Bell, label: 'Avisos', short: 'Avisos' },
  { id: 'newsArgentina', icon: Newspaper, label: 'Noticias de Argentina', short: 'Arg.' },
  { id: 'newsWorld', icon: Globe2, label: 'NOTICIAS MUNDIALES', short: 'Mundo' },
  { id: 'futbol', icon: Trophy, label: 'TV y Fútbol', short: 'TV/Fútbol' },
  { id: 'radio', icon: RadioIcon, label: 'Radio', short: 'Radio' },
  { id: 'communities', icon: MessagesSquare, label: 'Comunidades', short: 'Grupos' },
  { id: 'location', icon: MapPin, label: 'Ubicación', short: 'Ubicación' },
  { id: 'profile', icon: UserRound, label: 'Mi perfil', short: 'Perfil' },
  { id: 'settings', icon: Settings, label: 'Configuración', short: 'Ajustes' }
];

function dotClass(friend) {
  if (!friend.online) return '';
  if (!friend.status || friend.status === 'active') return 'online';
  return friend.status;
}

export default function Sidebar({
  me, view, changeView, friends, activeChat, unread = {}, noticeCount = 0, storyCount = 0, onDm, onLogout,
  status, onStatus, soundOn, onToggleSound
}) {
  const messageUnread = Object.entries(unread).reduce((total, [key, count]) => (
    key.startsWith('community:') ? total : total + Number(count || 0)
  ), 0);

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="brand-mark small">H</div>
        <BrandWordmark compact />
        {!isNativeApp() && (
          <div className="pc-version" title={`Versión de Heph ${UI_VERSION}`}>v{UI_VERSION}</div>
        )}
      </div>

      <nav className="nav-list">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${item.id.startsWith('news') ? 'nav-news' : ''} ${view === item.id ? 'active' : ''}`}
            onClick={() => changeView(item.id)}
            title={item.label}
          >
            <span className="nav-icon"><item.icon size={18} strokeWidth={1.8} aria-hidden="true" /></span>
            <span className="nav-label nav-label-full">{item.label}</span>
            <span className="nav-label nav-label-short">{item.short || item.label}</span>
            {item.id === 'messages' && messageUnread > 0 && (
              <span className="nav-badge">{messageUnread > 99 ? '99+' : messageUnread}</span>
            )}
            {item.id === 'notifications' && noticeCount > 0 && (
              <span className="nav-badge">{noticeCount > 99 ? '99+' : noticeCount}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-section">
        <div className="sidebar-section-title">Mensajes directos</div>
        <div className="dm-list">
          {friends.length === 0 && <p className="tiny muted pad">Aún no tienes amigos. Agrega uno con su código.</p>}
          {friends.map((friend) => (
            <button
              type="button"
              key={friend.id}
              className={`dm-item ${activeChat?.userId === friend.id && view === 'messages' ? 'active' : ''}`}
              onClick={() => onDm(friend)}
              title={friend.online ? `En línea (${STATUSES.find((s) => s.id === friend.status)?.label || 'Activo'})` : 'Desconectado'}
            >
              <Avatar user={friend} size="xs" />
              <span className="dm-name">{friend.displayName}</span>
              <span className={`presence-dot ${dotClass(friend)}`} />
              {unread[friend.id] > 0 && <span className="dm-badge">{unread[friend.id]}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-foot">
        <Avatar user={me} />
        <div className="grow">
          <strong className="block">{me?.displayName}</strong>
          <span className="tiny muted">@{me?.username}</span>
        </div>
        <button type="button" className="icon-btn" title="Cerrar sesión" onClick={onLogout}>
          ⏻
        </button>
        <div className="presence-controls">
          <select
            className="status-select"
            value={status}
            onChange={(event) => onStatus(event.target.value)}
            title="Mi estado"
            aria-label="Mi estado"
          >
            {STATUSES.map((item) => (
              <option key={item.id} value={item.id}>{item.icon} {item.label}</option>
            ))}
          </select>
          <button
            type="button"
            className="icon-btn"
            title={soundOn ? 'Silenciar avisos' : 'Activar sonido de avisos'}
            onClick={onToggleSound}
          >
            {soundOn ? '🔔' : '🔕'}
          </button>
        </div>
      </div>
    </aside>
  );
}
