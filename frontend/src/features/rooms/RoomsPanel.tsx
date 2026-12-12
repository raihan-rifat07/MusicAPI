// Listen-together rooms: create/join by code, host controls playback,
// members follow with clock-offset sync (polling every 2s).

import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { store } from '../../lib/format';
import { useApp } from '../../lib/store';
import type { Room } from '../../lib/types';
import { api, post } from '../../services/api';

function guestId(): string {
  let id = store.get('guest_id', '');
  if (!id) {
    id = Math.random().toString(36).slice(2, 12);
    store.set('guest_id', id);
  }
  return id;
}

export default function RoomsPanel() {
  const { user, playing, isPlaying, playTrack, audioRef, toast, closeModal } =
    useApp();
  const [room, setRoom] = useState<Room | null>(null);
  const [memberId, setMemberId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState(user?.name || '');
  const lastTrackRef = useRef('');
  const isHost = room && memberId === room.hostId;

  const identity = () => ({ guestId: guestId(), name: name || 'Guest' });

  const create = async () => {
    try {
      const d = await post<{ room: Room; memberId: string }>(
        '/api/rooms', identity());
      setRoom(d.room);
      setMemberId(d.memberId);
      toast(`Room ${d.room.code} created — share the code`, 'success');
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  const join = async () => {
    try {
      const d = await post<{ room: Room; memberId: string }>(
        `/api/rooms/${joinCode.trim().toUpperCase()}/join`, identity());
      setRoom(d.room);
      setMemberId(d.memberId);
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  const leave = async () => {
    if (room) {
      await post(`/api/rooms/${room.code}/leave`, identity()).catch(() => {});
    }
    setRoom(null);
    setMemberId('');
  };

  // Poll room state; members follow host track/position.
  useEffect(() => {
    if (!room) return;
    const id = setInterval(async () => {
      try {
        const d = await api<{ room: Room }>(`/api/rooms/${room.code}`);
        setRoom(d.room);
        if (memberId !== d.room.hostId && d.room.track) {
          const drift = d.room.playing
            ? (Date.now() / 1000 - d.room.updatedAt) : 0;
          const target = d.room.position + Math.max(0, drift);
          if (lastTrackRef.current !== d.room.track.id) {
            lastTrackRef.current = d.room.track.id;
            await playTrack(d.room.track);
            setTimeout(() => {
              if (audioRef.current) audioRef.current.currentTime = target;
            }, 800);
          } else if (audioRef.current &&
              Math.abs(audioRef.current.currentTime - target) > 3) {
            audioRef.current.currentTime = target;
          }
          if (audioRef.current) {
            if (d.room.playing && audioRef.current.paused) {
              audioRef.current.play().catch(() => {});
            }
            if (!d.room.playing && !audioRef.current.paused) {
              audioRef.current.pause();
            }
          }
        }
      } catch { /* room closed */ }
    }, 2000);
    return () => clearInterval(id);
  }, [room?.code, memberId]); // eslint-disable-line

  // Host: push track/play/pause changes to the room.
  useEffect(() => {
    if (!room || !isHost || !playing) return;
    post(`/api/rooms/${room.code}/control`, {
      ...identity(), action: 'track', track: playing,
      position: audioRef.current?.currentTime || 0,
    }).catch(() => {});
  }, [playing?.id]); // eslint-disable-line

  useEffect(() => {
    if (!room || !isHost) return;
    post(`/api/rooms/${room.code}/control`, {
      ...identity(), action: isPlaying ? 'play' : 'pause',
      position: audioRef.current?.currentTime || 0,
    }).catch(() => {});
  }, [isPlaying]); // eslint-disable-line

  return (
    <div>
      <div className="modal-head">
        <h2>Listen together</h2>
        <button className="icon-btn" onClick={closeModal} aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      {!room ? (
        <>
          <p className="modal-note">
            Create a room and share the code, or join a friend's room.
            The host controls playback; everyone stays in sync.
          </p>
          {!user && (
            <div className="form-row">
              <input className="form-input" placeholder="Your name"
                value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}
          <div className="modal-actions">
            <button className="btn-primary" onClick={create}>
              Create room
            </button>
          </div>
          <div className="auth-divider"><span>or join</span></div>
          <div className="form-row room-join">
            <input className="form-input" placeholder="Room code"
              value={joinCode} maxLength={6}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())} />
            <button className="btn-primary" onClick={join}>Join</button>
          </div>
        </>
      ) : (
        <>
          <div className="room-code">
            <span>Room code</span>
            <strong>{room.code}</strong>
            <button className="btn-ghost" onClick={() => {
              navigator.clipboard?.writeText(room.code);
              toast('Code copied', 'success');
            }}>Copy</button>
          </div>
          <div className="queue-head">
            Members ({room.members.length}){isHost ? ' · you host' : ''}
          </div>
          {room.members.map((m) => (
            <div key={m.id} className="q-row">
              <span className="profile-avatar profile-initial">
                {m.name[0]?.toUpperCase()}
              </span>
              <div className="lib-meta">
                <div className="lib-title">{m.name}
                  {m.id === memberId ? ' (you)' : ''}</div>
                <div className="lib-artist">{m.host ? 'Host' : 'Listener'}</div>
              </div>
            </div>
          ))}
          {room.track && (
            <p className="modal-note">
              Now playing: {room.track.name} — {room.track.artist}
            </p>
          )}
          {playing && !isHost && (
            <div className="modal-actions">
              <button className="btn-ghost" onClick={async () => {
                await post(`/api/rooms/${room.code}/suggest`,
                  { ...identity(), track: playing }).catch(() => {});
                toast('Suggested to room queue', 'success');
              }}>Suggest current song</button>
            </div>
          )}
          <div className="modal-actions">
            <button className="btn-danger" onClick={leave}>Leave room</button>
          </div>
          <p className="modal-note">
            Rooms run best on a single-instance server (Render). On
            serverless deploys members may split across instances.
          </p>
        </>
      )}
    </div>
  );
}
