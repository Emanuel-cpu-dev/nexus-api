// Noticias reales desde feeds RSS públicos y gratuitos. Sin claves, sin SQLite:
// la caché vive en memoria y se descarta en cada deploy, igual que el horóscopo.
const FEEDS = {
  argentina: [
    { id: 'gn-ar', name: 'Google Noticias · Argentina', url: 'https://news.google.com/rss/headlines/section/topic/NATION?hl=es-419&gl=AR&ceid=AR:es-419' },
    { id: 'gn-ar-economia', name: 'Google Noticias · Economía', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=es-419&gl=AR&ceid=AR:es-419' },
    { id: 'gn-ar-deportes', name: 'Google Noticias · Deportes', url: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=es-419&gl=AR&ceid=AR:es-419' },
    { id: 'lanacion', name: 'La Nación', url: 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/' },
    { id: 'clarin', name: 'Clarín · Lo último', url: 'https://www.clarin.com/rss/lo-ultimo/' }
  ],
  mundo: [
    { id: 'gn-world', name: 'Google Noticias · Mundo', url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=es-419&gl=AR&ceid=AR:es-419' },
    { id: 'gn-world-economia', name: 'Google Noticias · Economía mundial', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=es-419&gl=AR&ceid=AR:es-419' },
    { id: 'gn-world-tecnologia', name: 'Google Noticias · Tecnología', url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=es-419&gl=AR&ceid=AR:es-419' },
    { id: 'bbc-mundo', name: 'BBC Mundo', url: 'https://feeds.bbci.co.uk/mundo/rss.xml' },
    { id: 'onu', name: 'Noticias ONU', url: 'https://news.un.org/feed/subscribe/es/news/all/rss.xml' }
  ]
};

export const NEWS_SECTIONS = Object.keys(FEEDS);

const TTL = 10 * 60 * 1000;
const MIN_REFRESH = 60 * 1000;
const cache = new Map();
const inflight = new Map();

function decode(value = '') {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch { return ''; }
    })
    .replace(/&#(\d+);/g, (_, number) => {
      try { return String.fromCodePoint(Number(number)); } catch { return ''; }
    })
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tag(block, name) {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return decode(match?.[1] || '');
}

function attr(block, name, key) {
  const match = block.match(new RegExp(`<${name}\\b[^>]*\\b${key}=["']([^"']+)["']`, 'i'));
  return decode(match?.[1] || '');
}

function safeUrl(value) {
  const url = String(value || '').trim();
  return /^https?:\/\//i.test(url) ? url : null;
}

function imageOf(block) {
  for (const [name, key] of [
    ['media:content', 'url'],
    ['media:thumbnail', 'url'],
    ['enclosure', 'url'],
    ['image', 'url']
  ]) {
    const url = safeUrl(attr(block, name, key));
    if (url) return url;
  }
  const encoded = block.match(/<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i)?.[1] || '';
  return safeUrl(decode(encoded.match(/<img[^>]+src=["'](https?:\/\/[^"']+)/i)?.[1] || ''));
}

function normalize(block, feed, section) {
  const link = safeUrl(tag(block, 'link'));
  if (!link) return null;
  const sourceName = tag(block, 'source') || feed.name;
  let title = tag(block, 'title');
  const suffix = ` - ${sourceName.toLowerCase()}`;
  if (sourceName && title.toLowerCase().endsWith(suffix)) title = title.slice(0, -suffix.length);
  const publishedAt = new Date(tag(block, 'pubDate'));
  return {
    id: link,
    title: title.slice(0, 300) || 'Sin título',
    link,
    source: {
      name: sourceName.slice(0, 80),
      url: safeUrl(attr(block, 'source', 'url'))
    },
    publishedAt: Number.isNaN(publishedAt.getTime()) ? null : publishedAt.toISOString(),
    summary: tag(block, 'description').slice(0, 280) || null,
    image: imageOf(block),
    feedId: feed.id,
    section
  };
}

function dedupe(items) {
  const seen = new Set();
  const keyOf = (item) => String(item.title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 90) || item.link;
  return items.filter((item) => {
    const key = keyOf(item);
    if (seen.has(key) || seen.has(item.link)) return false;
    seen.add(key);
    seen.add(item.link);
    return true;
  });
}

async function fetchFeed(feed, section) {
  const response = await fetch(feed.url, {
    headers: {
      Accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.8',
      'User-Agent': 'Heph/1.25 (lector RSS personal)'
    },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error(`${feed.name}: HTTP ${response.status}`);
  const xml = await response.text();
  const items = (xml.match(/<item\b[\s\S]*?<\/item>/gi) || [])
    .map((block) => normalize(block, feed, section))
    .filter(Boolean);
  if (!items.length) throw new Error(`${feed.name}: feed vacío`);
  return items;
}

async function load(section) {
  const results = await Promise.allSettled(FEEDS[section].map((feed) => fetchFeed(feed, section)));
  const errors = [];
  const all = [];
  for (const result of results) {
    if (result.status === 'fulfilled') all.push(...result.value);
    else errors.push(result.reason?.message || 'Fuente no disponible');
  }
  if (!all.length) throw new Error(errors.join(' · ') || 'Feeds no disponibles');
  const items = dedupe(all)
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
    .slice(0, 60);
  return {
    section,
    title: section === 'mundo' ? 'NOTICIAS MUNDIALES' : 'Noticias de Argentina',
    items,
    fetchedAt: new Date().toISOString(),
    stale: false,
    error: null,
    degraded: errors,
    sources: FEEDS[section].map(({ id, name }) => ({ id, name }))
  };
}

export async function getNews(section, { force = false } = {}) {
  const now = Date.now();
  const hit = cache.get(section);
  const age = hit ? now - hit.fetchedAt : Infinity;
  if (!force && age < TTL) return hit.payload;
  if (force && hit && age < MIN_REFRESH) return hit.payload;
  if (inflight.has(section)) return inflight.get(section);

  const promise = load(section)
    .then((payload) => {
      cache.set(section, { payload, fetchedAt: Date.now() });
      return payload;
    })
    .catch((error) => {
      if (hit?.payload) return { ...hit.payload, stale: true, error: error.message };
      return {
        section,
        title: section === 'mundo' ? 'NOTICIAS MUNDIALES' : 'Noticias de Argentina',
        items: [],
        fetchedAt: null,
        stale: true,
        error: `No se pudieron cargar las noticias: ${error.message}`,
        degraded: [],
        sources: FEEDS[section].map(({ id, name }) => ({ id, name }))
      };
    })
    .finally(() => inflight.delete(section));

  inflight.set(section, promise);
  return promise;
}
