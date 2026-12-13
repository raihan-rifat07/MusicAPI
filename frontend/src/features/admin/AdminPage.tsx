// Admin console: users, featured content, broadcast notification.
// Gated server-side by ADMIN_EMAILS; UI only shows for admins.

import { useEffect, useState } from 'react';
import { Empty, Loading } from '../../components/TrackItems';
import { useApp } from '../../lib/store';
import type { User } from '../../lib/types';
import { api, del, post } from '../../services/api';

interface Featured {
  id: number; title: string; kind: string; refId: string; image: string;
}

export default function AdminPage() {
  const { isAdmin, toast } = useApp();
  const [users, setUsers] = useState<User[] | null>(null);
  const [total, setTotal] = useState(0);
  const [featured, setFeatured] = useState<Featured[]>([]);
  const [form, setForm] = useState({ title: '', kind: 'playlist', refId: '', image: '' });
  const [notice, setNotice] = useState({ title: '', body: '' });

  const load = () => {
    api<{ users: User[]; total: number }>('/api/admin/users')
      .then((d) => { setUsers(d.users); setTotal(d.total); })
      .catch(() => setUsers([]));
    api<{ featured: Featured[] }>('/api/featured')
      .then((d) => setFeatured(Array.isArray(d.featured) ? d.featured : [])).catch(() => {});
  };
  useEffect(load, []);

  if (!isAdmin) {
    return <Empty icon="shield" title="Admin only"
      sub="Sign in with an admin account to continue." />;
  }
  if (!users) return <Loading label="Loading admin…" />;

  return (
    <div className="admin-page">
      <h1 className="page-title">Admin console</h1>
      <section className="shelf">
        <div className="shelf-head">
          <h2 className="shelf-title">Users ({total})</h2>
        </div>
        {users.map((u) => (
          <div key={u.id} className="q-row">
            <span className="profile-avatar profile-initial">
              {(u.name || u.email)[0].toUpperCase()}
            </span>
            <div className="lib-meta">
              <div className="lib-title">{u.name}</div>
              <div className="lib-artist">
                {u.email} · {u.provider}
                {u.emailVerified ? ' · verified' : ''}
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="shelf">
        <div className="shelf-head">
          <h2 className="shelf-title">Featured content</h2>
        </div>
        {featured.map((f) => (
          <div key={f.id} className="q-row">
            <div className="lib-meta">
              <div className="lib-title">{f.title}</div>
              <div className="lib-artist">{f.kind} · {f.refId}</div>
            </div>
            <button className="btn-ghost" onClick={async () => {
              await del('/api/admin/featured', { id: f.id });
              load();
            }}>Remove</button>
          </div>
        ))}
        <div className="form-row">
          <input className="form-input" placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="form-row">
          <input className="form-input" placeholder="Playlist/album/track ID"
            value={form.refId}
            onChange={(e) => setForm({ ...form, refId: e.target.value })} />
        </div>
        <div className="form-row">
          <input className="form-input" placeholder="Image URL (optional)"
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })} />
        </div>
        <div className="modal-actions">
          <button className="btn-primary" onClick={async () => {
            await post('/api/admin/featured', form);
            setForm({ title: '', kind: 'playlist', refId: '', image: '' });
            load();
            toast('Featured added', 'success');
          }}>Add featured</button>
        </div>
      </section>

      <section className="shelf">
        <div className="shelf-head">
          <h2 className="shelf-title">Broadcast notification</h2>
        </div>
        <div className="form-row">
          <input className="form-input" placeholder="Title"
            value={notice.title}
            onChange={(e) => setNotice({ ...notice, title: e.target.value })} />
        </div>
        <div className="form-row">
          <input className="form-input" placeholder="Message"
            value={notice.body}
            onChange={(e) => setNotice({ ...notice, body: e.target.value })} />
        </div>
        <div className="modal-actions">
          <button className="btn-primary" onClick={async () => {
            await post('/api/admin/notify', notice);
            setNotice({ title: '', body: '' });
            toast('Notification sent to all users', 'success');
          }}>Send to all users</button>
        </div>
      </section>
    </div>
  );
}
