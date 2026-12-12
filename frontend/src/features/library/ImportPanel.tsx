// Playlist import: Spotify / YouTube URL or CSV, matched against
// /api/search/songs, saved as a local (and cloud, when signed in) playlist.

import { useState } from 'react';
import Icon from '../../components/Icon';
import { normTrack } from '../../lib/format';
import { useApp } from '../../lib/store';
import type { Track } from '../../lib/types';
import { api, post } from '../../services/api';

export default function ImportPanel() {
  const { closeModal, playlists, savePlaylists, toast, user, navigate } =
    useApp();
  const [url, setUrl] = useState('');
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState('');

  const run = async () => {
    setBusy('Reading playlist…');
    setResult('');
    try {
      const d = await post<{
        name?: string; source: string;
        tracks: { title: string; artist: string }[];
      }>('/api/import/playlist', csv.trim() ? { csv } : { url });
      if (!d.tracks.length) {
        setResult('No tracks found in that playlist.');
        setBusy('');
        return;
      }
      const matched: Track[] = [];
      for (let i = 0; i < d.tracks.length; i++) {
        const row = d.tracks[i];
        setBusy(`Matching ${i + 1}/${d.tracks.length}: ${row.title}`);
        try {
          const q = `${row.title} ${row.artist}`.trim();
          const hits = await api<unknown[]>(
            '/api/search/songs?query=' + encodeURIComponent(q));
          const first = (Array.isArray(hits) ? hits : [])[0];
          if (first) matched.push(normTrack(first));
        } catch { /* skip unmatched */ }
      }
      const name = d.name || 'Imported playlist';
      const playlist = { id: 'user:' + Date.now(), name, songs: matched };
      savePlaylists([...playlists, playlist]);
      if (user) {
        await post('/api/library/playlists',
          { name, songs: matched }).catch(() => {});
      }
      setResult(`Imported ${matched.length}/${d.tracks.length} songs `
        + `into "${name}".`);
      toast('Playlist imported', 'success');
    } catch (e) {
      setResult((e as Error).message);
    }
    setBusy('');
  };

  return (
    <div>
      <div className="modal-head">
        <h2>Import playlist</h2>
        <button className="icon-btn" onClick={closeModal} aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      <p className="modal-note">
        Paste a Spotify or YouTube playlist link, or CSV rows
        (Title, Artist). Songs are matched to the catalogue.
      </p>
      <div className="form-row">
        <input className="form-input" placeholder="Playlist URL"
          value={url} onChange={(e) => setUrl(e.target.value)} />
      </div>
      <div className="auth-divider"><span>or CSV</span></div>
      <div className="form-row">
        <textarea className="form-input import-csv" rows={6}
          placeholder={'title,artist\nShape of You,Ed Sheeran'}
          value={csv} onChange={(e) => setCsv(e.target.value)} />
      </div>
      <div className="form-row">
        <input type="file" accept=".csv,text/csv" aria-label="CSV file"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) setCsv(await file.text());
          }} />
      </div>
      {busy && <p className="modal-note">{busy}</p>}
      {result && <p className="modal-note">{result}</p>}
      <div className="modal-actions">
        <button className="btn-primary" disabled={!!busy} onClick={run}>
          {busy ? 'Importing…' : 'Import'}
        </button>
        {result.startsWith('Imported') && (
          <button className="btn-ghost" onClick={() => {
            closeModal();
            navigate({ type: 'library' });
          }}>Open library</button>
        )}
      </div>
    </div>
  );
}
