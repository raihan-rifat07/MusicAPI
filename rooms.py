"""Listen-together rooms (Sargam feature merge).

Polling-based sync (clients GET state every ~2s, host POSTs control
events). Works on Render/local and, with caveats, Vercel: room state is
in-memory per process, so on serverless multi-instance deploys members
may land on different instances — use Render (single instance) for rooms.
Clock sync: server timestamps let clients compute playback position as
position + (now - updatedAt) while playing.
"""
import secrets
import string
import threading
import time

from flask import Blueprint, jsonify, request

from auth import current_user

bp = Blueprint("rooms", __name__, url_prefix="/api/rooms")

_lock = threading.Lock()
_rooms = {}
ROOM_TTL = 6 * 3600


def _code():
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(6))


def _prune():
    cutoff = time.time() - ROOM_TTL
    for code in [c for c, r in _rooms.items() if r["updatedAt"] < cutoff]:
        _rooms.pop(code, None)


def _public(room):
    return {
        "code": room["code"],
        "hostId": room["hostId"],
        "members": list(room["members"].values()),
        "track": room["track"],
        "queue": room["queue"],
        "playing": room["playing"],
        "position": room["position"],
        "updatedAt": room["updatedAt"],
        "serverNow": time.time(),
    }


def _member_identity(data):
    user = current_user()
    if user:
        return f"u{user.id}", user.name or user.email.split("@")[0]
    guest_id = str(data.get("guestId") or "")[:64]
    name = str(data.get("name") or "Guest")[:40]
    return (f"g{guest_id}" if guest_id else None), name


@bp.route("", methods=["POST"])
def create_room():
    data = request.get_json(silent=True) or {}
    member_id, name = _member_identity(data)
    if not member_id:
        return jsonify({"error": "guestId required for guests"}), 400
    with _lock:
        _prune()
        code = _code()
        while code in _rooms:
            code = _code()
        room = {"code": code, "hostId": member_id,
                "members": {member_id: {"id": member_id, "name": name,
                                        "host": True}},
                "track": None, "queue": [], "playing": False,
                "position": 0, "updatedAt": time.time()}
        _rooms[code] = room
    return jsonify({"room": _public(room), "memberId": member_id}), 201


@bp.route("/<code>/join", methods=["POST"])
def join_room(code):
    data = request.get_json(silent=True) or {}
    member_id, name = _member_identity(data)
    if not member_id:
        return jsonify({"error": "guestId required for guests"}), 400
    with _lock:
        room = _rooms.get(code.upper())
        if not room:
            return jsonify({"error": "Room not found"}), 404
        room["members"][member_id] = {
            "id": member_id, "name": name,
            "host": member_id == room["hostId"]}
        room["updatedAt"] = time.time()
    return jsonify({"room": _public(room), "memberId": member_id})


@bp.route("/<code>/leave", methods=["POST"])
def leave_room(code):
    data = request.get_json(silent=True) or {}
    member_id, _ = _member_identity(data)
    with _lock:
        room = _rooms.get(code.upper())
        if room and member_id in room["members"]:
            del room["members"][member_id]
            if member_id == room["hostId"] and room["members"]:
                new_host = next(iter(room["members"]))
                room["hostId"] = new_host
                room["members"][new_host]["host"] = True
            if not room["members"]:
                _rooms.pop(code.upper(), None)
                return jsonify({"ok": True, "closed": True})
            room["updatedAt"] = time.time()
    return jsonify({"ok": True})


@bp.route("/<code>")
def room_state(code):
    with _lock:
        room = _rooms.get(code.upper())
        if not room:
            return jsonify({"error": "Room not found"}), 404
        return jsonify({"room": _public(room)})


@bp.route("/<code>/control", methods=["POST"])
def room_control(code):
    """Host-only playback control: track / play / pause / seek / queue."""
    data = request.get_json(silent=True) or {}
    member_id, _ = _member_identity(data)
    with _lock:
        room = _rooms.get(code.upper())
        if not room:
            return jsonify({"error": "Room not found"}), 404
        if member_id != room["hostId"]:
            return jsonify({"error": "Only the host controls playback"}), 403
        action = data.get("action")
        if action == "track":
            room["track"] = data.get("track")
            room["position"] = float(data.get("position") or 0)
            room["playing"] = True
        elif action == "play":
            room["playing"] = True
            room["position"] = float(data.get("position") or room["position"])
        elif action == "pause":
            room["playing"] = False
            room["position"] = float(data.get("position") or room["position"])
        elif action == "seek":
            room["position"] = float(data.get("position") or 0)
        elif action == "queue":
            room["queue"] = (data.get("queue") or [])[:100]
        else:
            return jsonify({"error": "Unknown action"}), 400
        room["updatedAt"] = time.time()
        return jsonify({"room": _public(room)})


@bp.route("/<code>/suggest", methods=["POST"])
def room_suggest(code):
    """Any member can add a track to the room up-next queue."""
    data = request.get_json(silent=True) or {}
    member_id, _ = _member_identity(data)
    with _lock:
        room = _rooms.get(code.upper())
        if not room:
            return jsonify({"error": "Room not found"}), 404
        if member_id not in room["members"]:
            return jsonify({"error": "Join the room first"}), 403
        track = data.get("track")
        if track:
            room["queue"] = (room["queue"] + [track])[:100]
            room["updatedAt"] = time.time()
        return jsonify({"room": _public(room)})
