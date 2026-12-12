// Runtime config: API origin + app version.
//
// Web build: VITE_API_BASE is unset, so API_BASE is '' and every call
// stays same-origin (Flask/Vercel serves /api next to the UI).
// Native builds (Capacitor Android, Tauri desktop) have no server of
// their own, so they are built with
//   VITE_API_BASE=https://musicapi-theta-inky.vercel.app
// and apiUrl() prefixes that origin onto every /api and /static path.

import versionData from '../../../version.json';

/** Current app version, from the repo-root version.json. */
export const APP_VERSION: string = versionData.version;

/** API origin with no trailing slash; '' means same-origin (web). */
export const API_BASE: string =
  (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

/** Prefix a root-relative path (/api/..., /static/...) with API_BASE.
 *  Absolute URLs and data URIs pass through untouched. */
export function apiUrl(path: string): string {
  if (!path.startsWith('/')) return path;
  return API_BASE + path;
}

/** True inside the Tauri desktop shell. */
export const isTauri = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export const GITHUB_REPO = 'raihan-rifat07/MusicAPI';
export const RELEASES_API_URL =
  `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const RELEASES_PAGE_URL =
  `https://github.com/${GITHUB_REPO}/releases/latest`;
/** Live min-version gate, read from the repo's main branch. */
export const VERSION_JSON_URL =
  `https://raw.githubusercontent.com/${GITHUB_REPO}/main/version.json`;
