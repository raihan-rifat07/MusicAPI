/* MusicAPI v3.2.2 — Now Playing Comments (local-only, no server, no fake data).
 *
 * Per-track comments stored in localStorage (wf_comments via the app's
 * `store` helper). Every comment/reply is written by the user on this
 * device: name is always "You", likes start at 0, timestamps are real.
 * Nothing is ever seeded — a track with no comments shows the empty state.
 *
 * Loaded after app.js; all functions here run only after app.js is loaded
 * (renderNpComments is called from renderNpPanel). Globals from app.js
 * (esc, $, $$, state, toast) are resolved at call time with local fallbacks.
 * NOTE: app.js declares state/store as top-level const, which does NOT
 * attach to window — resolve them as bare identifiers, not window.state.
 */

(function () {
  'use strict';

  var KEY = 'comments';        // -> localStorage wf_comments
  var SORT_KEY = 'comments_sort';
  var MY_NAME = 'You';

  /* ----- tiny fallbacks so this file works even if loaded standalone ----- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    if (typeof window.esc === 'function') return window.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function loadAll() {
    try {
      if (typeof window.store !== 'undefined' && window.store.get) return window.store.get(KEY, {}) || {};
      return JSON.parse(localStorage.getItem('wf_' + KEY) || '{}') || {};
    } catch (e) { return {}; }
  }
  function saveAll(all) {
    try {
      if (typeof window.store !== 'undefined' && window.store.set) { window.store.set(KEY, all); return; }
      localStorage.setItem('wf_' + KEY, JSON.stringify(all));
    } catch (e) { /* storage full/blocked — comments just don't persist */ }
  }
  function loadSort() {
    try {
      if (typeof window.store !== 'undefined' && window.store.get) return window.store.get(SORT_KEY, 'top') || 'top';
      return localStorage.getItem('wf_' + SORT_KEY) || 'top';
    } catch (e) { return 'top'; }
  }
  function saveSort(v) {
    try {
      if (typeof window.store !== 'undefined' && window.store.set) { window.store.set(SORT_KEY, v); return; }
      localStorage.setItem('wf_' + SORT_KEY, v);
    } catch (e) { /* ignore */ }
  }

  /* ----- data ----- */
  function trackId() {
    /* app.js declares state as top-level const (classic scripts share the
       global lexical scope, but const does NOT attach to window) — so
       window.state is always undefined. Resolve the bare identifier. */
    var st = (typeof state !== 'undefined' ? state : (window.state || {}));
    var t = st.playing;
    return t && t.id ? String(t.id) : null;
  }
  function getComments(tid) {
    var all = loadAll();
    var list = all[tid];
    return Array.isArray(list) ? list : [];
  }
  function setComments(tid, list) {
    var all = loadAll();
    all[tid] = list;
    saveAll(all);
  }
  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function timeAgo(ts) {
    var s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (s < 45) return 'just now';
    var m = Math.floor(s / 60);
    if (m < 60) return m + 'm ago';
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    var d = Math.floor(h / 24);
    if (d < 30) return d + 'd ago';
    var dt = new Date(ts);
    return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function sorted(list, sort) {
    var copy = list.slice();
    if (sort === 'latest') return copy.sort(function (a, b) { return b.ts - a.ts; });
    return copy.sort(function (a, b) { return (b.likes - a.likes) || (b.ts - a.ts); }); // Top
  }

  /* ----- render ----- */
  function commentRowHTML(c, tid, isReply) {
    var likes = c.likes || 0;
    return '<div class="cm-row' + (isReply ? ' cm-reply' : '') + '" data-cid="' + esc(c.id) + '">' +
      '<div class="cm-avatar" aria-hidden="true">' + esc((c.name || MY_NAME).charAt(0).toUpperCase()) + '</div>' +
      '<div class="cm-body">' +
        '<div class="cm-head"><span class="cm-name">' + esc(c.name || MY_NAME) + '</span>' +
        '<span class="cm-time">' + esc(timeAgo(c.ts)) + '</span></div>' +
        '<div class="cm-text">' + esc(c.text) + '</div>' +
        '<div class="cm-actions">' +
          '<button class="cm-like' + (c.liked ? ' liked' : '') + '" data-action="like" title="Like" aria-label="Like">' +
            '<span class="cm-heart">' + (c.liked ? '\u2665' : '\u2661') + '</span>' +
            '<span class="cm-like-count">' + (likes > 0 ? likes : '') + '</span></button>' +
          (isReply ? '' : '<button class="cm-reply-btn" data-action="reply" title="Reply">Reply</button>') +
          '<button class="cm-del" data-action="delete" title="Delete">Delete</button>' +
        '</div>' +
        (isReply ? '' : '<div class="cm-reply-box" hidden></div>') +
      '</div></div>';
  }

  function renderNpComments() {
    var panel = $('#npPanel');
    if (!panel) return;
    var tid = trackId();
    if (!tid) {
      panel.innerHTML = '<div class="cm-wrap"><div class="cm-empty">' +
        '<div class="cm-empty-title">No comments</div>' +
        '<div class="cm-empty-sub">Play a song to see its comments.</div></div></div>';
      return;
    }
    var sort = loadSort();
    var list = sorted(getComments(tid), sort);
    var total = getComments(tid).length;
    var countLabel = total === 0 ? 'No comments yet' : total + (total === 1 ? ' comment' : ' comments');

    var html = '<div class="cm-wrap" data-tid="' + esc(tid) + '">';
    // toolbar: Top / Latest + count + Write Comment (mirrors YPM comments header)
    html += '<div class="cm-toolbar">' +
      '<button class="cm-tab' + (sort === 'top' ? ' active' : '') + '" data-action="sort" data-sort="top">Top</button>' +
      '<button class="cm-tab' + (sort === 'latest' ? ' active' : '') + '" data-action="sort" data-sort="latest">Latest</button>' +
      '<span class="cm-count">' + esc(countLabel) + '</span>' +
      '<button class="cm-write-btn" data-action="toggle-composer">\u270E Write Comment</button>' +
      '</div>';
    // composer (hidden until Write Comment is tapped)
    html += '<div class="cm-composer" hidden>' +
      '<div class="cm-avatar" aria-hidden="true">Y</div>' +
      '<div class="cm-composer-main">' +
        '<textarea class="cm-input" rows="2" maxlength="500" placeholder="Share what this song means to you\u2026" aria-label="Write a comment"></textarea>' +
        '<div class="cm-composer-actions">' +
          '<button class="cm-cancel" data-action="cancel-composer">Cancel</button>' +
          '<button class="cm-post" data-action="post">Post</button>' +
        '</div></div></div>';
    // list / empty state
    if (!total) {
      html += '<div class="cm-empty">' +
        '<div class="cm-empty-title">No comments yet</div>' +
        '<div class="cm-empty-sub">Be the first to share what this song means to you.</div>' +
        '<button class="cm-write-btn cm-empty-cta" data-action="toggle-composer">Write Comment</button>' +
        '</div>';
    } else {
      html += '<div class="cm-list">' + list.map(function (c) {
        var out = commentRowHTML(c, tid, false);
        var replies = Array.isArray(c.replies) ? c.replies : [];
        if (replies.length) {
          out += '<div class="cm-replies">' + replies.map(function (r) {
            return commentRowHTML(r, tid, true);
          }).join('') + '</div>';
        }
        return '<div class="cm-thread">' + out + '</div>';
      }).join('') + '</div>';
    }
    html += '</div>';
    panel.innerHTML = html;
    bindPanel(panel, tid);
  }

  function bindPanel(panel, tid) {
    // one delegated click handler per render (panel innerHTML is replaced each time)
    panel.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn || !panel.contains(btn)) return;
      var action = btn.getAttribute('data-action');
      var wrap = panel.querySelector('.cm-wrap');
      if (!wrap || wrap.getAttribute('data-tid') !== tid) return;

      if (action === 'sort') {
        saveSort(btn.getAttribute('data-sort') || 'top');
        renderNpComments();
        return;
      }
      if (action === 'toggle-composer') {
        var comp = panel.querySelector('.cm-composer');
        if (!comp) return;
        comp.hidden = !comp.hidden;
        if (!comp.hidden) {
          var ta = comp.querySelector('.cm-input');
          if (ta) ta.focus();
        }
        return;
      }
      if (action === 'cancel-composer') {
        var comp2 = panel.querySelector('.cm-composer');
        if (comp2) { comp2.hidden = true; var ta2 = comp2.querySelector('.cm-input'); if (ta2) ta2.value = ''; }
        return;
      }
      if (action === 'post') {
        var ta3 = panel.querySelector('.cm-input');
        var text = ta3 ? ta3.value.trim() : '';
        if (!text) { if (ta3) ta3.focus(); return; }
        var list = getComments(tid);
        list.push({ id: newId(), name: MY_NAME, text: text, likes: 0, liked: false, ts: Date.now(), replies: [] });
        setComments(tid, list);
        renderNpComments();
        return;
      }
      var row = btn.closest('.cm-row');
      if (!row) return;
      var cid = row.getAttribute('data-cid');
      var list2 = getComments(tid);

      if (action === 'like') {
        // top-level comment or a reply? replies live inside their parent's .replies
        var done = false;
        for (var i = 0; i < list2.length && !done; i++) {
          if (list2[i].id === cid) {
            list2[i].liked = !list2[i].liked;
            list2[i].likes = Math.max(0, (list2[i].likes || 0) + (list2[i].liked ? 1 : -1));
            done = true;
          } else if (Array.isArray(list2[i].replies)) {
            for (var j = 0; j < list2[i].replies.length; j++) {
              if (list2[i].replies[j].id === cid) {
                var r = list2[i].replies[j];
                r.liked = !r.liked;
                r.likes = Math.max(0, (r.likes || 0) + (r.liked ? 1 : -1));
                done = true;
                break;
              }
            }
          }
        }
        if (done) { setComments(tid, list2); renderNpComments(); }
        return;
      }
      if (action === 'delete') {
        var kept = [];
        for (var k = 0; k < list2.length; k++) {
          if (list2[k].id === cid) continue; // deleting a comment deletes its replies too
          if (Array.isArray(list2[k].replies)) {
            list2[k].replies = list2[k].replies.filter(function (r) { return r.id !== cid; });
          }
          kept.push(list2[k]);
        }
        setComments(tid, kept);
        renderNpComments();
        return;
      }
      if (action === 'reply') {
        var box = row.querySelector('.cm-reply-box');
        if (!box) return;
        if (!box.innerHTML) {
          box.innerHTML = '<div class="cm-avatar" aria-hidden="true">Y</div>' +
            '<div class="cm-composer-main">' +
            '<textarea class="cm-input cm-reply-input" rows="1" maxlength="500" placeholder="Write a reply\u2026" aria-label="Write a reply"></textarea>' +
            '<div class="cm-composer-actions">' +
            '<button class="cm-cancel" data-action="cancel-reply">Cancel</button>' +
            '<button class="cm-post" data-action="post-reply" data-parent="' + esc(cid) + '">Reply</button>' +
            '</div></div>';
        }
        box.hidden = !box.hidden;
        if (!box.hidden) { var rta = box.querySelector('.cm-reply-input'); if (rta) rta.focus(); }
        return;
      }
      if (action === 'cancel-reply') {
        var box2 = btn.closest('.cm-reply-box');
        if (box2) { box2.hidden = true; var rta2 = box2.querySelector('.cm-reply-input'); if (rta2) rta2.value = ''; }
        return;
      }
      if (action === 'post-reply') {
        var parentId = btn.getAttribute('data-parent');
        var box3 = btn.closest('.cm-reply-box');
        var rta3 = box3 ? box3.querySelector('.cm-reply-input') : null;
        var rtext = rta3 ? rta3.value.trim() : '';
        if (!rtext) { if (rta3) rta3.focus(); return; }
        var list3 = getComments(tid);
        for (var m = 0; m < list3.length; m++) {
          if (list3[m].id === parentId) {
            if (!Array.isArray(list3[m].replies)) list3[m].replies = [];
            list3[m].replies.push({ id: newId(), name: MY_NAME, text: rtext, likes: 0, liked: false, ts: Date.now() });
            break;
          }
        }
        setComments(tid, list3);
        renderNpComments();
        return;
      }
    });
  }

  // exposed for app.js renderNpPanel()
  window.renderNpComments = renderNpComments;
})();
