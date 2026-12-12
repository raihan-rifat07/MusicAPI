"""Accounts: email + Google sign-in (Sargam feature merge).

Email register/login with hashed passwords, Google OAuth via Authlib when
GOOGLE_CLIENT_ID/SECRET are set (graceful disabled state otherwise),
email-verify / password-reset / OTP token flows. SMTP is optional: without
SMTP_* env the action link/code is logged server-side instead of emailed.

Auth state: Flask session cookie for the web UI plus a signed Bearer token
(itsdangerous) returned to API clients. SECRET_KEY env should be set in
production; a dev fallback is generated per-process otherwise.
"""
import hashlib
import os
import re
import secrets
import smtplib
import time
from email.message import EmailMessage

from flask import Blueprint, jsonify, redirect, request, session
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

import db as dbmod
from db import AuthToken, Notification, User

bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
TOKEN_TTL = 30 * 24 * 3600


def _serializer():
    from flask import current_app
    return URLSafeTimedSerializer(current_app.secret_key, salt="musicapi-auth")


def make_token(user_id):
    return _serializer().dumps({"uid": user_id})


def current_user():
    """User from session cookie or Bearer token, else None."""
    uid = session.get("uid")
    if not uid:
        header = request.headers.get("Authorization", "")
        if header.startswith("Bearer "):
            try:
                uid = _serializer().loads(header[7:], max_age=TOKEN_TTL).get("uid")
            except (BadSignature, SignatureExpired):
                uid = None
    if not uid:
        return None
    return dbmod.db_session().get(User, uid)


def require_user():
    user = current_user()
    if not user:
        return None, (jsonify({"error": "Login required"}), 401)
    return user, None


def google_enabled():
    return bool(os.environ.get("GOOGLE_CLIENT_ID")
                and os.environ.get("GOOGLE_CLIENT_SECRET"))


def _hash_token(raw):
    return hashlib.sha256(raw.encode()).hexdigest()


def _issue_token(user_id, kind, ttl=3600):
    raw = secrets.token_urlsafe(32) if kind != "otp" else f"{secrets.randbelow(1000000):06d}"
    s = dbmod.db_session()
    s.add(AuthToken(user_id=user_id, kind=kind, token_hash=_hash_token(raw),
                    expires_at=int(time.time()) + ttl))
    s.commit()
    return raw


def _consume_token(raw, kind):
    s = dbmod.db_session()
    row = (s.query(AuthToken)
           .filter_by(kind=kind, token_hash=_hash_token(raw or ""), used=0)
           .first())
    if not row or row.expires_at < time.time():
        return None
    row.used = 1
    s.commit()
    return s.get(User, row.user_id)


def send_mail(to, subject, body):
    """SMTP when configured; otherwise log (dev) and report not-sent."""
    host = os.environ.get("SMTP_HOST")
    if not host:
        print(f"[mail:disabled] to={to} subject={subject!r}\n{body}")
        return False
    msg = EmailMessage()
    msg["From"] = os.environ.get("SMTP_FROM", "MusicAPI <no-reply@localhost>")
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    try:
        with smtplib.SMTP(host, int(os.environ.get("SMTP_PORT", "587")),
                          timeout=15) as smtp:
            if os.environ.get("SMTP_TLS", "1") == "1":
                smtp.starttls()
            if os.environ.get("SMTP_USER"):
                smtp.login(os.environ["SMTP_USER"],
                           os.environ.get("SMTP_PASSWORD", ""))
            smtp.send_message(msg)
        return True
    except Exception as e:
        print(f"[mail:error] {e}")
        return False


def _login_response(user, status=200):
    session["uid"] = user.id
    session.permanent = True
    return jsonify({"user": user.public(), "token": make_token(user.id)}), status


def _welcome(user):
    s = dbmod.db_session()
    s.add(Notification(user_id=user.id, title="Welcome to MusicAPI",
                       body="Your library now syncs across devices."))
    s.commit()


@bp.route("/config")
def config():
    return jsonify({"google": google_enabled(),
                    "email": True,
                    "smtp": bool(os.environ.get("SMTP_HOST"))})


@bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    name = (data.get("name") or "").strip()[:120]
    if not EMAIL_RE.match(email):
        return jsonify({"error": "Valid email required"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400
    s = dbmod.db_session()
    if s.query(User).filter_by(email=email).first():
        return jsonify({"error": "Account already exists — log in instead"}), 409
    user = User(email=email, name=name or email.split("@")[0],
                password_hash=generate_password_hash(password))
    s.add(user)
    s.commit()
    raw = _issue_token(user.id, "verify", ttl=24 * 3600)
    base = request.host_url.rstrip("/")
    sent = send_mail(email, "Verify your MusicAPI email",
                     f"Verify: {base}/api/auth/verify?token={raw}")
    _welcome(user)
    resp, status = _login_response(user, 201)
    body = resp.get_json()
    body["verifyEmailSent"] = sent
    return jsonify(body), status


@bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    s = dbmod.db_session()
    user = s.query(User).filter_by(email=email).first()
    if not user or not user.password_hash or \
            not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Wrong email or password"}), 401
    return _login_response(user)


@bp.route("/logout", methods=["POST"])
def logout():
    session.pop("uid", None)
    return jsonify({"ok": True})


@bp.route("/me")
def me():
    user = current_user()
    if not user:
        return jsonify({"user": None, "google": google_enabled()})
    admin = user.email in _admin_emails()
    return jsonify({"user": user.public(), "google": google_enabled(),
                    "admin": admin})


def _admin_emails():
    raw = os.environ.get("ADMIN_EMAILS", "")
    return {e.strip().lower() for e in raw.split(",") if e.strip()}


def is_admin(user):
    return bool(user) and user.email in _admin_emails()


@bp.route("/profile", methods=["PATCH"])
def profile():
    user, err = require_user()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    if "name" in data:
        user.name = str(data["name"]).strip()[:120]
    if "avatar" in data:
        user.avatar = str(data["avatar"]).strip()[:500]
    dbmod.db_session().commit()
    return jsonify({"user": user.public()})


@bp.route("/account", methods=["DELETE"])
def delete_account():
    user, err = require_user()
    if err:
        return err
    s = dbmod.db_session()
    from db import (HistoryEntry, LikedTrack, Playlist, PlaylistTrack,
                    Rating, UserSettings)
    pl_ids = [p.id for p in s.query(Playlist).filter_by(user_id=user.id)]
    if pl_ids:
        s.query(PlaylistTrack).filter(
            PlaylistTrack.playlist_id.in_(pl_ids)).delete(
                synchronize_session=False)
    for model in (LikedTrack, HistoryEntry, Rating, Notification,
                  AuthToken, Playlist):
        s.query(model).filter_by(user_id=user.id).delete(
            synchronize_session=False)
    s.query(UserSettings).filter_by(user_id=user.id).delete(
        synchronize_session=False)
    s.delete(user)
    s.commit()
    session.pop("uid", None)
    return jsonify({"ok": True})


@bp.route("/verify")
def verify():
    user = _consume_token(request.args.get("token", ""), "verify")
    if not user:
        return jsonify({"error": "Invalid or expired link"}), 400
    user.email_verified = 1
    dbmod.db_session().commit()
    return redirect("/?verified=1")


@bp.route("/forgot", methods=["POST"])
def forgot():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    s = dbmod.db_session()
    user = s.query(User).filter_by(email=email).first()
    sent = False
    if user:  # always answer ok to avoid account enumeration
        raw = _issue_token(user.id, "reset", ttl=3600)
        base = request.host_url.rstrip("/")
        sent = send_mail(email, "Reset your MusicAPI password",
                         f"Reset token: {raw}\n"
                         f"Open {base}/?reset={raw} within 1 hour.")
    return jsonify({"ok": True, "emailSent": sent})


@bp.route("/reset", methods=["POST"])
def reset():
    data = request.get_json(silent=True) or {}
    password = data.get("password") or ""
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400
    user = _consume_token(data.get("token", ""), "reset")
    if not user:
        return jsonify({"error": "Invalid or expired token"}), 400
    user.password_hash = generate_password_hash(password)
    dbmod.db_session().commit()
    return _login_response(user)


@bp.route("/otp/request", methods=["POST"])
def otp_request():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    s = dbmod.db_session()
    user = s.query(User).filter_by(email=email).first()
    sent = False
    if user:
        code = _issue_token(user.id, "otp", ttl=600)
        sent = send_mail(email, "Your MusicAPI login code",
                         f"Code: {code} (valid 10 minutes)")
    return jsonify({"ok": True, "emailSent": sent})


@bp.route("/otp/verify", methods=["POST"])
def otp_verify():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    code = str(data.get("code") or "").strip()
    s = dbmod.db_session()
    user = s.query(User).filter_by(email=email).first()
    if not user:
        return jsonify({"error": "Invalid code"}), 401
    row = (s.query(AuthToken)
           .filter_by(user_id=user.id, kind="otp",
                      token_hash=_hash_token(code), used=0).first())
    if not row or row.expires_at < time.time():
        return jsonify({"error": "Invalid or expired code"}), 401
    row.used = 1
    user.email_verified = 1
    s.commit()
    return _login_response(user)


# --- Google OAuth (Authlib) -------------------------------------------------
_oauth = None


def _google_client(app):
    global _oauth
    if _oauth is None:
        from authlib.integrations.flask_client import OAuth
        _oauth = OAuth(app)
        _oauth.register(
            name="google",
            client_id=os.environ["GOOGLE_CLIENT_ID"],
            client_secret=os.environ["GOOGLE_CLIENT_SECRET"],
            server_metadata_url=(
                "https://accounts.google.com/.well-known/openid-configuration"),
            client_kwargs={"scope": "openid email profile"})
    return _oauth.google


@bp.route("/google")
def google_login():
    if not google_enabled():
        return jsonify({"error": "Google sign-in is not configured "
                                 "(set GOOGLE_CLIENT_ID/SECRET)"}), 503
    from flask import current_app, url_for
    client = _google_client(current_app)
    return client.authorize_redirect(
        url_for("auth.google_callback", _external=True))


@bp.route("/google/callback")
def google_callback():
    if not google_enabled():
        return jsonify({"error": "Google sign-in is not configured"}), 503
    from flask import current_app
    client = _google_client(current_app)
    try:
        token = client.authorize_access_token()
        info = token.get("userinfo") or client.userinfo()
    except Exception as e:
        print(f"Google OAuth failed: {e}")
        return redirect("/?auth_error=google")
    email = (info.get("email") or "").strip().lower()
    sub = info.get("sub") or ""
    if not email or not sub:
        return redirect("/?auth_error=google")
    s = dbmod.db_session()
    user = (s.query(User).filter_by(google_sub=sub).first()
            or s.query(User).filter_by(email=email).first())
    if not user:
        user = User(email=email, name=info.get("name") or email.split("@")[0],
                    avatar=info.get("picture") or "", google_sub=sub,
                    email_verified=1)
        s.add(user)
        s.commit()
        _welcome(user)
    else:
        user.google_sub = user.google_sub or sub
        user.avatar = user.avatar or info.get("picture") or ""
        user.email_verified = 1
        s.commit()
    session["uid"] = user.id
    session.permanent = True
    return redirect("/?login=google")
