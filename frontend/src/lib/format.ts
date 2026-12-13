// Formatting + track normalisation helpers (ported from the vanilla UI).

import { apiUrl } from './config';
import type { Track } from './types';

export const PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#242428"/><stop offset="1" stop-color="#0B0B0D"/>' +
      '</linearGradient></defs><rect width="500" height="500" fill="url(#g)"/>' +
      '<text x="250" y="290" font-size="180" text-anchor="middle" ' +
      'fill="rgba(255,255,255,0.35)" font-family="sans-serif">♪</text></svg>',
  );

const ENT: Record<string, string> = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ',
};

export function decodeEntities(s: unknown): string {
  return String(s ?? '').replace(/&(#x?[0-9a-fA-F]+|\w+);/g, (m, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X'
        ? parseInt(body.slice(2), 16)
        : parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENT[body] ?? m;
  });
}

export const fmtTime = (s: number): string => {
  s = Math.max(0, Math.round(Number(s) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Audio streams: Saavn's CDN sends no CORS headers, and the player
 *  runs the <audio> element through a WebAudio graph with
 *  crossOrigin="anonymous" — a no-CORS stream decodes but plays
 *  silently. Route those hosts through the same-origin /api/audio
 *  proxy (adds ACAO:* + Range passthrough). Hosts that already send
 *  ACAO:* (Spotify preview, Apple) stay direct. */
const NO_CORS_AUDIO = ['saavncdn.com', 'jiosaavn.com', 'gaana.com'];

export function audioUrl(u: string): string {
  if (!u || !u.startsWith('https://')) return u;
  let host = '';
  try { host = new URL(u).hostname.toLowerCase(); } catch { return u; }
  if (NO_CORS_AUDIO.some((h) => host === h || host.endsWith('.' + h))) {
    return apiUrl('/api/audio?url=' + encodeURIComponent(u));
  }
  return u;
}

export function imgUrl(t: Partial<Track> | null | undefined): string {
  const u = (t && (t.image || (t as { cover?: string }).cover)) || '';
  if (!u || u.includes('default-album')) return PLACEHOLDER;
  // Covers load DIRECT from the CDN — an <img> needs no CORS headers,
  // so proxying them through /api/img only flooded the serverless
  // function with dozens of slow requests per page. That flood starved
  // the audio request behind it (same origin, connection + function
  // limits): first play took 17-30s to start. Direct covers load from
  // the CDN in parallel and leave /api/audio a clear path.
  return u;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normTrack(t: any): Track {
  return {
    id: String(t?.id || ''),
    name: decodeEntities(t?.name || t?.title || 'Unknown Song'),
    artist: decodeEntities(t?.artist || t?.artists || 'Unknown Artist'),
    album: decodeEntities(t?.album?.name || t?.album || t?.albumName || ''),
    albumId: t?.albumId || t?.album?.id || '',
    artistId: t?.artistId || '',
    image: imgUrl(t),
    duration: Number(t?.duration) || 0,
    year: String(t?.year || ''),
    // Backend stream URLs can be root-relative (/api/apple/.../stream);
    // prefix them so native builds reach the production origin.
    // Saavn streams go through the /api/audio proxy (no CORS on CDN).
    play_url: t?.play_url ? audioUrl(apiUrl(t.play_url)) : '',
    preview_url: t?.preview_url ? audioUrl(apiUrl(t.preview_url)) : '',
    source: t?.source || '',
    audio_source: t?.audio_source || '',
    downloadUrls: (t?.downloadUrls || []).map(
      (d: { quality: string; url: string }) =>
        ({ ...d, url: d?.url ? apiUrl(d.url) : d?.url })),
    explicit: !!(t?.explicitContent ?? t?.explicit),
    local: !!t?.local,
    localUrl: t?.localUrl || '',
  };
}

/**
 * Stored value must match the shape the caller expects: a value saved
 * by an older build (or a bad write) under the same key must never
 * crash the app. A wrong-typed value falls back to the default instead.
 * This matters at startup: AppProvider builds a Set from `favorites`
 * and arrays from `fav_tracks`/`playlists`/`history`, so e.g. an
 * object saved under `wf_favorites` used to throw inside the provider
 * and unmount the whole tree (black page, no ErrorBoundary to catch
 * it) on every load until the key was cleared by hand.
 */
function matchesShape(v: unknown, d: unknown): boolean {
  if (Array.isArray(d)) return Array.isArray(v);
  if (d !== null && typeof d === 'object') {
    return v !== null && typeof v === 'object';
  }
  return typeof v === typeof d;
}

export const store = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem('wf_' + k);
      if (v == null) return d;
      const parsed = JSON.parse(v) as T;
      return matchesShape(parsed, d) ? parsed : d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown): void {
    try {
      localStorage.setItem('wf_' + k, JSON.stringify(v));
    } catch {
      /* storage full/blocked */
    }
  },
};

/** Hide explicit-flagged tracks when the setting is on. Sources that
 *  do not flag explicit content (most non-JioSaavn ones) pass through. */
export function filterExplicit<T extends { explicit?: boolean }>(
  list: T[], hide: boolean,
): T[] {
  return hide ? list.filter((t) => !t.explicit) : list;
}
