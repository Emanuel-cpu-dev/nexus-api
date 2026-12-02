// Canales oficiales que transmiten en vivo por YouTube y permiten incrustación.
// Se reproducen dentro de Heph con el reproductor de YouTube: el video sale de
// YouTube, así que no consume el ancho de banda de Render.
//
// Cada canal usa `embed/live_stream?channel=ID`, de modo que siempre muestra la
// transmisión actual del canal, sin guardar un video fijo que quede viejo.

export const TV_LIVE = [
  // Argentina
  { name: 'Todo Noticias', country: 'Argentina', youtubeId: 'UCj6PcyLvpnIRT_2W_mwa9Aw', categories: ['Noticias'], color: '#1f6feb', note: 'TN en vivo las 24 horas.' },
  { name: 'C5N', country: 'Argentina', youtubeId: 'UCFgk2Q2mVO1BklRQhSv6p0w', categories: ['Noticias'], color: '#d93b3b', note: 'C5N en vivo las 24 horas.' },
  { name: 'LN+', country: 'Argentina', youtubeId: 'UCba3hpU7EFBSk817y9qZkiA', categories: ['Noticias'], color: '#2f5f9e', note: 'La Nación+ en vivo.' },
  { name: 'Crónica TV', country: 'Argentina', youtubeId: 'UCT7KFGv6s2a-rh2Jq8ZdM1g', categories: ['Noticias'], color: '#c0392b', note: 'Crónica en vivo las 24 horas.' },
  { name: 'Canal 26', country: 'Argentina', youtubeId: 'UCrpMfcQNog595v5gAS-oUsQ', categories: ['Noticias'], color: '#2b6cb0', note: 'Canal 26 en vivo.' },

  // América
  { name: 'MILENIO', country: 'México', youtubeId: 'UCFxHplbcoJK9m70c4VyTIxg', categories: ['Noticias'], color: '#c53030', note: 'Noticias de México y el mundo.' },
  { name: 'Azteca Noticias', country: 'México', youtubeId: 'UCUP6qv-_EIL0hwTsJaKYnvw', categories: ['Noticias'], color: '#b83280', note: 'Cobertura informativa de TV Azteca.' },
  { name: 'Chilevisión', country: 'Chile', youtubeId: 'UC8EdTmyUaFIfZvVttJ9lgIA', categories: ['Noticias', 'Actualidad'], color: '#e07b39', note: 'Señal y coberturas en vivo de Chilevisión.' },
  { name: 'TV Brasil', country: 'Brasil', youtubeId: 'UCjaWLFTNqLkq3ZY2BJ4NYRg', categories: ['Noticias', 'Cultura'], color: '#2f855a', note: 'Televisión pública brasileña en vivo.' },
  { name: 'TV Perú', country: 'Perú', youtubeId: 'UCrAb_x80PtTiN3lCkQOSFPg', categories: ['Noticias', 'Cultura'], color: '#c05621', note: 'Televisión pública peruana; transmite en vivo según programación.' },

  // España y Portugal
  { name: 'RTVE 24h', country: 'España', youtubeId: 'UC7QZIf0dta-XPXsp9Hv4dTw', categories: ['Noticias'], color: '#2b6cb0', note: 'Canal 24 horas de RTVE.' },
  { name: 'Euronews Português', country: 'Portugal', youtubeId: 'UCUmEPYxmnyQDeRUcFkslmQw', categories: ['Noticias'], color: '#2c7a7b', note: 'Euronews en portugués.' },

  // Europa
  { name: 'DW Español', country: 'Alemania', youtubeId: 'UCT4Jg8h03dD0iN3Pb5L0PMA', categories: ['Noticias', 'Documentales'], color: '#1a56a0', note: 'DW en español, 24 horas.' },
  { name: 'DW News', country: 'Alemania', youtubeId: 'UCknLrEdhRCp1aegoMqRaCZg', categories: ['Noticias'], color: '#1a56a0', note: 'DW News en inglés.' },
  { name: 'Euronews Deutsch', country: 'Alemania', youtubeId: 'UCACdxU3VrJIJc7ujxtHWs1w', categories: ['Noticias'], color: '#2c7a7b', note: 'Euronews en alemán.' },
  { name: 'France 24 Español', country: 'Francia', youtubeId: 'UCUdOoVWuWmgo1wByzcsyKDQ', categories: ['Noticias'], color: '#1f4e79', note: 'France 24 en español, 24 horas.' },
  { name: 'France 24 English', country: 'Francia', youtubeId: 'UCQfwfsi5VrQ8yKZ-UWmAEFg', categories: ['Noticias'], color: '#1f4e79', note: 'France 24 en inglés, 24 horas.' },
  { name: 'franceinfo', country: 'Francia', youtubeId: 'UCO6K_kkdP-lnSCiO3tPx7WA', categories: ['Noticias'], color: '#b7791f', note: 'Actualidad francesa en continuo.' },
  { name: 'Euronews Français', country: 'Francia', youtubeId: 'UCW2QcKZiU8aUGg4yxCIditg', categories: ['Noticias'], color: '#2c7a7b', note: 'Euronews en francés.' },
  { name: 'Euronews English', country: 'Unión Europea', youtubeId: 'UCSrZ3UV4jOidv8ppoVuvW9Q', categories: ['Noticias'], color: '#2c7a7b', note: 'Euronews en inglés.' },
  { name: 'Euronews Español', country: 'Unión Europea', youtubeId: 'UCyoGb3SMlTlB8CLGVH4c8Rw', categories: ['Noticias'], color: '#2c7a7b', note: 'Euronews en español.' },
  { name: 'Euronews Italiano', country: 'Italia', youtubeId: 'UC1mX9vuLOYf8fhaXS_KcDRg', categories: ['Noticias'], color: '#2c7a7b', note: 'Euronews en italiano.' },
  { name: 'Africanews', country: 'África', youtubeId: 'UC25EuGAePOPvPrUA5cmu3dQ', categories: ['Noticias'], color: '#2f855a', note: 'Información africana en continuo.' },
  { name: 'Sky News', country: 'Reino Unido', youtubeId: 'UCoMdktPbSTixAyNGwb-UYkQ', categories: ['Noticias'], color: '#b83280', note: 'Sky News en vivo.' },
  { name: 'BBC News', country: 'Reino Unido', youtubeId: 'UC16niRr50-MSBwiO3YDb3RA', categories: ['Noticias'], color: '#9b2c2c', note: 'BBC News en vivo y coberturas especiales.' },

  // Estados Unidos
  { name: 'ABC News Live', country: 'Estados Unidos', youtubeId: 'UCBi2mrWuNuyYy4gbM6fU18Q', categories: ['Noticias'], color: '#2b6cb0', note: 'ABC News Live, 24/7.' },
  { name: 'NBC News NOW', country: 'Estados Unidos', youtubeId: 'UCeY0bbntWzzVIaj2z3QigXg', categories: ['Noticias'], color: '#6b46c1', note: 'NBC News NOW en vivo.' },
  { name: 'CBS News 24/7', country: 'Estados Unidos', youtubeId: 'UC8p1vwvWtl6T73JiExfWs1g', categories: ['Noticias'], color: '#1a365d', note: 'CBS News 24/7.' },
  { name: 'CNN', country: 'Estados Unidos', youtubeId: 'UCupvZG-5ko_eiXAupbDfxWw', categories: ['Noticias'], color: '#9b2c2c', note: 'CNN Headlines en vivo.' },
  { name: 'Bloomberg TV', country: 'Estados Unidos', youtubeId: 'UCIALMKvObZNtJ6AmdCLP7Lg', categories: ['Noticias', 'Economía'], color: '#2d3748', note: 'Bloomberg Television en vivo.' },

  // Medio Oriente, Asia y Oceanía
  { name: 'Al Jazeera English', country: 'Catar', youtubeId: 'UCNye-wNBqNL5ZzHSJj3l8Bg', categories: ['Noticias'], color: '#b7791f', note: 'Al Jazeera English en vivo.' },
  { name: 'Al Arabiya', country: 'Emiratos Árabes Unidos', youtubeId: 'UCahpxixMCwoANAftn6IxkTg', categories: ['Noticias'], color: '#2c5282', note: 'Al Arabiya en árabe, 24 horas.' },
  { name: 'TRT World', country: 'Turquía', youtubeId: 'UC7fWeaHhqgM4Ry-RMpM2YYw', categories: ['Noticias'], color: '#c53030', note: 'TRT World en vivo.' },
  { name: 'NHK WORLD-JAPAN', country: 'Japón', youtubeId: 'UCSPEjw8F2nQDtmUKPFNF7_A', categories: ['Noticias', 'Cultura'], color: '#2b6cb0', note: 'NHK World en vivo.' },
  { name: 'Arirang TV', country: 'Corea del Sur', youtubeId: 'UCCW7Z4RTTQoFix1dvn0D3LA', categories: ['Noticias', 'Cultura'], color: '#2f855a', note: 'Arirang TV en vivo.' },
  { name: 'KBS WORLD TV', country: 'Corea del Sur', youtubeId: 'UC5BMQOsAB8hKUyHu9KI6yig', categories: ['Cultura', 'Entretenimiento'], color: '#1a56a0', note: 'KBS World, contenido coreano.' },
  { name: 'CNA', country: 'Singapur', youtubeId: 'UC83jt4dlz1Gjl58fzQrrKZg', categories: ['Noticias'], color: '#b83280', note: 'CNA 24/7, noticias de Asia.' },
  { name: 'WION', country: 'India', youtubeId: 'UC_gUM8rL-Lrg6O3adPW9K1g', categories: ['Noticias'], color: '#c05621', note: 'WION en vivo.' },
  { name: 'i24NEWS English', country: 'Israel', youtubeId: 'UCvHDpsWKADrDia0c99X37vg', categories: ['Noticias'], color: '#2c5282', note: 'i24NEWS en inglés.' },

  // Música continua
  { name: 'Lofi Girl', country: 'Música', youtubeId: 'UCSJ4gkVC6NrvII8umztf0Ow', categories: ['Música'], color: '#6b46c1', note: 'Música relajada las 24 horas.' },
  { name: 'Chillhop Music', country: 'Música', youtubeId: 'UCOxqgCwgOqC2lMqC5PYz_Dg', categories: ['Música'], color: '#2c7a7b', note: 'Chillhop en vivo las 24 horas.' }
];

export const TV_COUNTRIES = [...new Set(TV_LIVE.map((item) => item.country))]
  .sort((a, b) => a.localeCompare(b, 'es'));

export const TV_CATEGORIES = [...new Set(TV_LIVE.flatMap((item) => item.categories || []))]
  .sort((a, b) => a.localeCompare(b, 'es'));

export function tvInitials(name = '') {
  return String(name || '?')
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function tvEmbedUrl(channel) {
  return `https://www.youtube-nocookie.com/embed/live_stream?channel=${encodeURIComponent(channel.youtubeId)}&autoplay=1&playsinline=1&rel=0`;
}

export function tvExternalUrl(channel) {
  return `https://www.youtube.com/channel/${channel.youtubeId}/live`;
}
