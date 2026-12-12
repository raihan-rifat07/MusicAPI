// Library: liked, playlists (create/delete), history, local files,
// downloads entry, import. Cloud-synced when signed in.

import { useRef, useState } from 'react';
import Icon from '../components/Icon';
import {
  Empty, EntityCard, Shelf, TrackCard, TrackRow,
} from '../components/TrackItems';
import ImportPanel from '../features/library/ImportPanel';
import { normTrack } from '../lib/format';
import { useApp } from '../lib/store';
import type { Track } from '../lib/types';
import { del, post } from '../services/api';

const TABS = ['Liked', 'Playlists', 'History', 'Local'] as const;

export default function LibraryPage() {
  const {
    favTracks, playlists, savePlaylists, historyList, openModal, closeModal,
    toast, user, playTrack, navigate,
  } = useApp();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Liked');
  const [localSongs, setLocalSongs] = useState<Track[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const createPlaylist = () => {
    let name = '';
    openModal(
      <div>
        <div className="modal-head">
          <h2>New playlist</h2>
          <button className="icon-btn" onClick={closeModal} aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="form-row">
          <input className="form-input" placeholder="Playlist name"
            maxLength={60} autoFocus
            onChange={(e) => { name = e.target.value; }} />
        </div>
        <div className="modal-actions">
          <button className="btn-ghost" onClick={closeModal}>Cancel</button>
          <button className="btn-primary" onClick={async () => {
            if (!name.trim()) return;
            const pl = { id: 'user:' + Date.now(), name: name.trim(), songs: [] };
            savePlaylists([...playlists, pl]);
            if (user) {
              await post('/api/library/playlists',
                { name: pl.name, songs: [] }).catch(() => {});
            }
            closeModal();
            toast('Playlist created', 'success');
            setTab('Playlists');
          }}>Create</button>
        </div>
      </div>,
    );
  };

  const deletePlaylist = async (id: string) => {
    savePlaylists(playlists.filter((p) => p.id !== id));
    if (user && id.startsWith('cloud:')) {
      await del(`/api/library/playlists/${id.slice(6)}`).catch(() => {});
    }
    toast('Playlist deleted', 'info');
  };

  const onLocalFiles = (files: FileList | null) => {
    if (!files) return;
    const tracks = [...files].map((f, i) => normTrack({
      id: 'local:' + Date.now() + ':' + i,
      name: f.name.replace(/\.[^.]+$/, ''),
      artist: 'Local file',
      local: true,
      localUrl: URL.createObjectURL(f),
    }));
    setLocalSongs((prev) => [...tracks, ...prev]);
    toast(`${tracks.length} local song(s) added`, 'success');
  };

  return (
    <div className="library-page">
      <div className="lib-head">
        <h1 className="page-title">Library</h1>
        <div className="lib-actions">
          <button className="btn-ghost" onClick={createPlaylist}>
            <Icon name="plus" size={15} /> Playlist
          </button>
          <button className="btn-ghost"
            onClick={() => openModal(<ImportPanel />)}>
            <Icon name="upload" size={15} /> Import
          </button>
          <button className="btn-ghost"
            onClick={() => fileRef.current?.click()}>
            <Icon name="library" size={15} /> Local files
          </button>
          <input ref={fileRef} type="file" hidden multiple
            accept="audio/*,.mp3,.m4a,.flac,.ogg,.wav,.aac"
            onChange={(e) => onLocalFiles(e.target.files)} />
        </div>
      </div>
      <div className="filter-pills">
        {TABS.map((t) => (
          <button key={t} className={`chip${tab === t ? ' active' : ''}`}
            onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      <p className="modal-note">
        {user
          ? 'Synced to your account across devices.'
          : 'Guest mode — stored in this browser only. Sign in to sync.'}
      </p>

      {tab === 'Liked' && (favTracks.length ? (
        <>
          <div className="modal-actions lib-play-all">
            <button className="btn-play"
              onClick={() => void playTrack(favTracks[0], favTracks, 0)}>
              <Icon name="play" size={17} /> Play liked
            </button>
          </div>
          <div className="lib-rows">
            {favTracks.map((t, i) => (
              <TrackRow key={t.id + i} track={normTrack(t)}
                context={favTracks.map(normTrack)} index={i} />
            ))}
          </div>
        </>
      ) : (
        <Empty icon="heart" title="No liked songs yet"
          sub="Tap the heart on any song and it will live here." />
      ))}

      {tab === 'Playlists' && (playlists.length ? (
        <Shelf title="Your playlists">
          {playlists.map((p) => (
            <div key={p.id} className="playlist-card-wrap">
              <EntityCard title={p.name}
                sub={`${p.songs.length} songs`}
                image={p.songs[0]?.image}
                onOpen={() => navigate({ type: 'playlist', id: p.id })}
                onPlay={p.songs.length
                  ? () => void playTrack(p.songs[0], p.songs, 0)
                  : undefined} />
              <button className="icon-btn playlist-delete"
                aria-label={`Delete ${p.name}`} title="Delete playlist"
                onClick={() => void deletePlaylist(p.id)}>
                <Icon name="trash" size={15} />
              </button>
            </div>
          ))}
        </Shelf>
      ) : (
        <Empty icon="listMusic" title="No playlists yet"
          sub="Create one, or import from Spotify / YouTube / CSV." />
      ))}

      {tab === 'History' && (historyList.length ? (
        <div className="lib-rows">
          {historyList.map((h, i) => (
            <TrackRow key={h.track.id + i} track={normTrack(h.track)}
              context={historyList.map((x) => normTrack(x.track))} index={i} />
          ))}
        </div>
      ) : (
        <Empty icon="clock" title="Nothing played yet" />
      ))}

      {tab === 'Local' && (localSongs.length ? (
        <div className="lib-rows">
          {localSongs.map((t, i) => (
            <TrackRow key={t.id} track={t} context={localSongs} index={i} />
          ))}
        </div>
      ) : (
        <Empty icon="library" title="No local files"
          sub="Add audio files from your device — they play right here." />
      ))}

      {tab === 'Liked' && favTracks.length > 0 && (
        <Shelf title="Liked covers">
          {favTracks.slice(0, 8).map((t, i) => (
            <TrackCard key={t.id + i} track={normTrack(t)}
              context={favTracks.map(normTrack)} index={i} />
          ))}
        </Shelf>
      )}
    </div>
  );
}
