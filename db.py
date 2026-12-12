"""Database layer (Sargam feature merge).

SQLAlchemy models for accounts + cloud library. Uses DATABASE_URL when set
(Postgres on Neon/Supabase in production), otherwise a local SQLite file so
the app still runs with zero config. On Vercel the filesystem is read-only
except /tmp, so SQLite falls back there — set DATABASE_URL for real
persistence in production.
"""
import json
import os
import time

from sqlalchemy import (Column, Float, ForeignKey, Integer, String, Text,
                        create_engine)
from sqlalchemy.orm import declarative_base, scoped_session, sessionmaker

Base = declarative_base()


def _database_url():
    url = (os.environ.get("DATABASE_URL") or "").strip()
    if url:
        # Heroku/Neon style postgres:// needs the postgresql:// scheme.
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://"):]
        return url
    path = os.environ.get("SQLITE_PATH") or (
        "/tmp/musicapi.db" if os.environ.get("VERCEL") else "musicapi.db")
    return f"sqlite:///{path}"


_engine = None
Session = None


def init_db():
    global _engine, Session
    if _engine is not None:
        return _engine
    url = _database_url()
    kwargs = {"pool_pre_ping": True, "future": True}
    if url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    _engine = create_engine(url, **kwargs)
    Session = scoped_session(sessionmaker(bind=_engine, future=True))
    Base.metadata.create_all(_engine)
    return _engine


def db_session():
    if Session is None:
        init_db()
    return Session()


def now():
    return int(time.time())


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String(320), unique=True, nullable=False, index=True)
    name = Column(String(120), default="")
    avatar = Column(String(500), default="")
    password_hash = Column(String(300), default="")  # empty for Google-only
    google_sub = Column(String(120), unique=True, nullable=True)
    email_verified = Column(Integer, default=0)
    created_at = Column(Integer, default=now)

    def public(self):
        return {"id": self.id, "email": self.email, "name": self.name,
                "avatar": self.avatar,
                "emailVerified": bool(self.email_verified),
                "provider": "google" if self.google_sub else "email",
                "createdAt": self.created_at}


class AuthToken(Base):
    """One-time tokens: email verify, password reset, OTP codes."""
    __tablename__ = "auth_tokens"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    kind = Column(String(20), index=True)  # verify | reset | otp
    token_hash = Column(String(128), index=True)
    expires_at = Column(Integer)
    used = Column(Integer, default=0)


class LikedTrack(Base):
    __tablename__ = "liked_tracks"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    track_id = Column(String(200), index=True)
    track_json = Column(Text, default="{}")
    created_at = Column(Integer, default=now)


class Playlist(Base):
    __tablename__ = "playlists"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    name = Column(String(160), default="Untitled")
    created_at = Column(Integer, default=now)
    updated_at = Column(Integer, default=now)


class PlaylistTrack(Base):
    __tablename__ = "playlist_tracks"
    id = Column(Integer, primary_key=True)
    playlist_id = Column(Integer, ForeignKey("playlists.id"), index=True)
    track_id = Column(String(200))
    track_json = Column(Text, default="{}")
    position = Column(Integer, default=0)


class HistoryEntry(Base):
    __tablename__ = "history"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    track_id = Column(String(200), index=True)
    track_json = Column(Text, default="{}")
    played_at = Column(Integer, default=now)


class Rating(Base):
    __tablename__ = "ratings"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    track_id = Column(String(200), index=True)
    stars = Column(Integer, default=0)  # 1..5


class UserSettings(Base):
    __tablename__ = "user_settings"
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    settings_json = Column(Text, default="{}")  # scrobble keys, prefs


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    title = Column(String(200), default="")
    body = Column(Text, default="")
    read = Column(Integer, default=0)
    created_at = Column(Integer, default=now)


class FeaturedContent(Base):
    __tablename__ = "featured_content"
    id = Column(Integer, primary_key=True)
    title = Column(String(200), default="")
    kind = Column(String(40), default="playlist")  # playlist|album|track|link
    ref_id = Column(String(300), default="")
    image = Column(String(500), default="")
    created_at = Column(Integer, default=now)


def track_dict(row_json):
    try:
        return json.loads(row_json or "{}")
    except Exception:
        return {}
