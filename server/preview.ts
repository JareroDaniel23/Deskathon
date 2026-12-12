// Vista previa instantánea del producto para el formulario: datos públicos de GitHub + metadatos de la página.
// No llama a ningún modelo. Bloquea destinos internos (la página la escribe el usuario).
import {lookup} from 'node:dns/promises';
import net from 'node:net';

type Preview = {
  repo: string; name: string; description: string | null; homepage: string | null; avatar: string | null; stars: number; language: string | null;
  history: {commits: number; first_date: string; first_message: string; days: number} | null;
  landing: {url: string; title: string | null; description: string | null; theme_color: string | null; image: string | null} | null;
};
const cache = new Map<string, {at: number; value: Preview}>();

const isPrivate = (ip: string) => {
  if (net.isIPv6(ip)) return /^(::1|::|fc|fd|fe80|::ffff:(10|127|169\.254|172\.(1[6-9]|2\d|3[01])|192\.168)\.)/i.test(ip);
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
};
async function safeFetch(url: string, hops = 3): Promise<Response> {
  const u = new URL(url);
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw new Error('protocolo');
  if (/^(localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/i.test(u.hostname)) throw new Error('destino interno');
  const all = await lookup(u.hostname, {all: true});
  if (!all.length || all.some((a) => isPrivate(a.address))) throw new Error('destino interno');
  const res = await fetch(u, {redirect: 'manual', signal: AbortSignal.timeout(5000), headers: {'User-Agent': 'Mozilla/5.0 (compatible; DeskathonStudio/1.0)', Accept: 'text/html,application/json'}});
  const loc = res.headers.get('location');
  if (res.status >= 300 && res.status < 400 && loc && hops > 0) return safeFetch(new URL(loc, u).toString(), hops - 1);
  return res;
}
const meta = (html: string, key: string) => {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]*>`, 'i');
  const tag = re.exec(html)?.[0];
  return tag ? (/content=["']([^"']*)["']/i.exec(tag)?.[1] ?? null) : null;
};
const decode = (s: string | null) => s?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() || null;

export async function preview(repo: string, landingOverride: string | null): Promise<Preview> {
  const key = `${repo}|${landingOverride ?? ''}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.value;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const gh = await fetch(`https://api.github.com/repos/${repo}`, {signal: AbortSignal.timeout(5000), headers: {Accept: 'application/vnd.github+json', 'User-Agent': 'deskathon-studio', ...(token ? {Authorization: `Bearer ${token}`} : {})}});
  if (gh.status === 404) throw Object.assign(new Error('No encontré ese repo. ¿Es público?'), {status: 404});
  if (!gh.ok) throw Object.assign(new Error('GitHub no respondió; intenta en un momento.'), {status: 502});
  const info: any = await gh.json();
  const value: Preview = {
    repo, name: info.name, description: info.description ?? null, homepage: info.homepage || null,
    avatar: info.owner?.avatar_url ?? null, stars: info.stargazers_count ?? 0, language: info.language ?? null, landing: null, history: null,
  };
  // Historia del repo para el adelanto de «Hecho en público»: total de commits y el primero.
  try {
    const headers = {Accept: 'application/vnd.github+json', 'User-Agent': 'deskathon-studio', ...(token ? {Authorization: `Bearer ${token}`} : {})};
    const r1 = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=1`, {signal: AbortSignal.timeout(5000), headers});
    const last = Number(/[?&]page=(\d+)>; rel="last"/.exec(r1.headers.get('link') ?? '')?.[1] ?? 1);
    let first: any = (await r1.json())[0];
    if (last > 1) first = (await (await fetch(`https://api.github.com/repos/${repo}/commits?per_page=1&page=${last}`, {signal: AbortSignal.timeout(5000), headers})).json())[0];
    if (first) {
      const date = first.commit.author.date.slice(0, 10);
      value.history = {commits: last, first_date: date, first_message: first.commit.message.split('\n')[0].slice(0, 80), days: Math.max(1, Math.round((Date.now() - Date.parse(date)) / 864e5))};
    }
  } catch { /* sin historia */ }
  const url = landingOverride || value.homepage;
  if (url) {
    try {
      const res = await safeFetch(/^https?:\/\//.test(url) ? url : `https://${url}`);
      const html = (await res.text()).slice(0, 600_000);
      const img = meta(html, 'og:image') || meta(html, 'twitter:image');
      value.landing = {
        url: res.url || url,
        title: decode(meta(html, 'og:title') || /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] || null),
        description: decode(meta(html, 'og:description') || meta(html, 'description')),
        theme_color: meta(html, 'theme-color'),
        image: img ? new URL(img, res.url || url).toString() : null,
      };
    } catch { value.landing = {url, title: null, description: null, theme_color: null, image: null}; }
  }
  cache.set(key, {at: Date.now(), value});
  return value;
}
