// Shared domain types for the MusicAPI frontend.

export interface Track {
  id: string;
  name: string;
  artist: string;
  album: string;
  albumId: string;
  artistId: string;
  image: string;
  duration: number;
  year: string;
  play_url: string;
  preview_url: string;
  source: string;
  audio_source: string;
  downloadUrls: { quality: string; url: string }[];
  explicit?: boolean;
  local?: boolean;
  localUrl?: string;
}

export interface Playlist {
  id: string;
  name: string;
  songs: Track[];
}

export interface LyricWord {
  text: string;
  t0: number;
  t1: number;
}

export interface LyricLine {
  t: number;
  text: string;
  words?: LyricWord[];
}

export interface Lyrics {
  success: boolean;
  synced: LyricLine[];
  plain: string;
  provider: string;
  syncLevel: 'word' | 'line' | 'plain' | string;
  source?: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  avatar: string;
  emailVerified: boolean;
  provider: string;
}

export type Route =
  | { type: 'home' }
  | { type: 'explore' }
  | { type: 'library' }
  | { type: 'search'; q?: string }
  | { type: 'album'; id: string }
  | { type: 'playlist'; id: string }
  | { type: 'artist'; id: string }
  | { type: 'admin' };

export interface RoomMember {
  id: string;
  name: string;
  host: boolean;
}

export interface Room {
  code: string;
  hostId: string;
  members: RoomMember[];
  track: Track | null;
  queue: Track[];
  playing: boolean;
  position: number;
  updatedAt: number;
  serverNow: number;
}
