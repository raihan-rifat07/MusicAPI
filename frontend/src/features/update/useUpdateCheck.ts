// Update check: one shared store behind the banner, the blocking
// min-version modal and Settings' "Check for updates" row.
//
// - Tauri desktop: @tauri-apps/plugin-updater check() ->
//   downloadAndInstall() -> relaunch() from plugin-process.
// - Capacitor Android / web: latest GitHub Release for the repo,
//   compared against APP_VERSION; the button opens the APK asset
//   (native) or the release page (web).
// - Every launch also reads version.json from main: below minVersion
//   the app shows a blocking update modal instead of the banner.
//
// Auto-checks are throttled (GitHub's unauthenticated rate limit);
// manual checks from Settings always run. ?demoUpdate=1 shows a fake
// banner and ?demoUpdate=blocking the blocking modal, for previews.

import { useEffect, useState } from 'react';
import {
  APP_VERSION, RELEASES_API_URL, RELEASES_PAGE_URL, VERSION_JSON_URL,
  isTauri,
} from '../../lib/config';
import { isBelowMin, isNewer, parseRelease } from './version';

export interface AvailableUpdate {
  version: string;
  notes: string;
  /** Where the update button goes (APK / release page); '' on Tauri. */
  url: string;
  kind: 'tauri' | 'release';
}

export type UpdateStatus =
  | 'idle' | 'checking' | 'up-to-date' | 'available' | 'blocked' | 'error';

export interface UpdateState {
  status: UpdateStatus;
  update: AvailableUpdate | null;
  /** Minimum supported version when status is 'blocked'. */
  minVersion: string;
  dismissed: boolean;
  installing: boolean;
  /** Download progress 0-100 while installing (Tauri), else null. */
  progress: number | null;
}

const INITIAL: UpdateState = {
  status: 'idle', update: null, minVersion: '',
  dismissed: false, installing: false, progress: null,
};

let state: UpdateState = INITIAL;
const listeners = new Set<(s: UpdateState) => void>();
let launchChecked = false;
let installTauriUpdate: (() => Promise<void>) | null = null;

function setState(patch: Partial<UpdateState>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

export function useUpdateState(): UpdateState {
  const [snapshot, setSnapshot] = useState(state);
  useEffect(() => {
    listeners.add(setSnapshot);
    setSnapshot(state); // catch updates fired before subscribing
    return () => { listeners.delete(setSnapshot); };
  }, []);
  return snapshot;
}

/** Capacitor injects window.Capacitor in the native shell. */
function isNative(): boolean {
  const cap = (window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  }).Capacitor;
  return !!cap?.isNativePlatform?.();
}

function demoMode(): 'banner' | 'blocking' | null {
  try {
    const flag = new URLSearchParams(location.search).get('demoUpdate')
      || localStorage.getItem('wf_demo_update');
    if (flag === '1' || flag === 'banner') return 'banner';
    if (flag === 'blocking') return 'blocking';
  } catch { /* no storage */ }
  return null;
}

const DEMO_NOTES = [
  '• Faster home shelves and search suggestions',
  '• Word-synced lyrics for more Hindi and Bangla tracks',
  '• Stability fixes for rooms and downloads',
].join('\n');

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Latest release as an AvailableUpdate, or null when up to date. */
async function checkRelease(): Promise<AvailableUpdate | null> {
  const release = parseRelease(await fetchJson(RELEASES_API_URL));
  if (!release || !isNewer(release.version, APP_VERSION)) return null;
  return {
    version: release.version,
    notes: release.notes,
    url: (isNative() && release.apkUrl) || release.pageUrl
      || RELEASES_PAGE_URL,
    kind: 'release',
  };
}

/** Tauri updater check; keeps the install closure for the button. */
async function checkTauri(): Promise<AvailableUpdate | null> {
  const { check } = await import('@tauri-apps/plugin-updater');
  const update = await check();
  if (!update) return null;
  installTauriUpdate = async () => {
    let downloaded = 0;
    let total = 0;
    await update.downloadAndInstall((event) => {
      if (event.event === 'Started') {
        total = event.data.contentLength || 0;
      } else if (event.event === 'Progress') {
        downloaded += event.data.chunkLength;
        setState({
          progress: total ? Math.min(100, Math.round(
            (downloaded / total) * 100)) : null,
        });
      }
    });
    const { relaunch } = await import('@tauri-apps/plugin-process');
    await relaunch();
  };
  return {
    version: update.version,
    notes: update.body || '',
    url: '',
    kind: 'tauri',
  };
}

const THROTTLE_MS = 6 * 60 * 60 * 1000;

function throttled(): boolean {
  try {
    const last = Number(localStorage.getItem('wf_update_checked_at') || 0);
    return Date.now() - last < THROTTLE_MS;
  } catch {
    return false;
  }
}

function markChecked() {
  try {
    localStorage.setItem('wf_update_checked_at', String(Date.now()));
  } catch { /* no storage */ }
}

function wasDismissed(version: string): boolean {
  try {
    return sessionStorage.getItem('wf_update_dismissed') === version;
  } catch {
    return false;
  }
}

export function dismissUpdate() {
  if (state.update) {
    try {
      sessionStorage.setItem('wf_update_dismissed', state.update.version);
    } catch { /* no storage */ }
  }
  setState({ dismissed: true });
}

/**
 * Run an update check. Resolves with the resulting status so Settings
 * can toast it. `manual` bypasses the auto-check throttle and any
 * earlier dismissal.
 */
export async function runUpdateCheck(
  manual = false,
): Promise<UpdateStatus> {
  const demo = demoMode();
  if (demo) {
    setState({
      status: demo === 'blocking' ? 'blocked' : 'available',
      minVersion: demo === 'blocking' ? '4.1.0' : '',
      dismissed: false,
      update: {
        version: '4.1.0', notes: DEMO_NOTES,
        url: RELEASES_PAGE_URL, kind: 'release',
      },
    });
    return state.status;
  }

  setState({ status: 'checking' });

  // Min-version gate first (cheap raw file, no rate limit, never
  // throttled); only the release / updater lookup below is throttled.
  let minVersion = '';
  try {
    const data = await fetchJson(VERSION_JSON_URL) as
      { minVersion?: string };
    minVersion = data.minVersion || '';
  } catch { /* offline: never block on a failed check */ }

  let update: AvailableUpdate | null = null;
  let failed = false;
  if (manual || !throttled()) {
    try {
      update = isTauri() ? await checkTauri() : await checkRelease();
      markChecked();
    } catch {
      failed = true;
    }
  } else {
    update = state.update;
  }

  if (minVersion && isBelowMin(APP_VERSION, minVersion)) {
    setState({
      status: 'blocked',
      minVersion,
      dismissed: false,
      update: update || {
        version: minVersion, notes: '',
        url: RELEASES_PAGE_URL, kind: 'release',
      },
    });
  } else if (update) {
    setState({
      status: 'available',
      update,
      minVersion: '',
      dismissed: manual ? false : wasDismissed(update.version),
    });
  } else {
    setState({
      status: failed ? 'error' : 'up-to-date',
      update: null, minVersion: '', dismissed: false,
    });
  }
  return state.status;
}

/** "Update now": install in place on Tauri, open the download else. */
export async function installUpdate(): Promise<void> {
  const update = state.update;
  if (!update || state.installing) return;
  if (update.kind === 'tauri' && installTauriUpdate) {
    setState({ installing: true, progress: 0 });
    try {
      await installTauriUpdate();
    } catch {
      setState({ installing: false, progress: null, status: 'error' });
    }
    return;
  }
  window.open(update.url || RELEASES_PAGE_URL, '_blank', 'noopener');
}

/** Launch check, run once by the banner on mount. */
export function useLaunchUpdateCheck() {
  useEffect(() => {
    if (launchChecked) return;
    launchChecked = true;
    void runUpdateCheck(false);
  }, []);
}
