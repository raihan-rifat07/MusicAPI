// Pure version helpers for the update check. No imports, no DOM —
// unit-testable under plain Node (type stripping) as well as Vite.

export interface ReleaseInfo {
  /** Normalised version, e.g. "4.1.0" (tag "v4.1.0" -> "4.1.0"). */
  version: string;
  /** Release title, when GitHub provides one. */
  title: string;
  /** Changelog / release notes (Markdown, shown as plain text). */
  notes: string;
  /** Release page on GitHub. */
  pageUrl: string;
  /** Direct .apk asset URL, when the release ships one. */
  apkUrl: string | null;
}

interface ReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface ReleaseJson {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: ReleaseAsset[];
}

/** "v4.1.0" / "4.1" / "4.1.0-beta.2" -> [4, 1, 0]. Junk -> [0, 0, 0]. */
export function parseVersion(value: string): [number, number, number] {
  const core = String(value || '').trim().replace(/^v/i, '').split(/[-+]/)[0];
  const parts = core.split('.').map((p) => {
    const n = parseInt(p, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

/** -1 when a < b, 0 when equal, 1 when a > b. */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}

export const isNewer = (candidate: string, current: string): boolean =>
  compareVersions(candidate, current) > 0;

/** True when this install is below the minimum supported version. */
export const isBelowMin = (current: string, minVersion: string): boolean =>
  compareVersions(current, minVersion) < 0;

/** Android versionCode for a version: 4.0.0 -> 40000. */
export function versionCode(version: string): number {
  const [major, minor, patch] = parseVersion(version);
  return major * 10000 + minor * 100 + patch;
}

/** First .apk asset in a release, or null. */
export function pickApkAsset(assets: ReleaseAsset[] | undefined): string | null {
  const apk = (assets || []).find(
    (a) => /\.apk$/i.test(a.name || '') && a.browser_download_url);
  return apk?.browser_download_url || null;
}

/** Normalise a GitHub "latest release" payload; null when unusable. */
export function parseRelease(json: unknown): ReleaseInfo | null {
  const release = (json || {}) as ReleaseJson;
  if (!release.tag_name || release.draft) return null;
  const [major, minor, patch] = parseVersion(release.tag_name);
  if (major === 0 && minor === 0 && patch === 0) return null;
  return {
    version: `${major}.${minor}.${patch}`,
    title: (release.name || '').trim(),
    notes: (release.body || '').trim(),
    pageUrl: release.html_url || '',
    apkUrl: pickApkAsset(release.assets),
  };
}
