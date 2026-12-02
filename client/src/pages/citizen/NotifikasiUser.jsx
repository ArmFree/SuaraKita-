import { useState, useEffect, useMemo } from 'react';
import { Bell, CheckCheck, Check, Clock } from 'lucide-react';
import CitizenLayout from '../../components/layout/CitizenLayout';
import { apiRequest } from '../../api/client';
import './NotifikasiUser.css';

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'unread', label: 'Belum Dibaca' },
  { key: 'read', label: 'Sudah Dibaca' },
];

function formatDateTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function NotifikasiUser() {
  const [notifications, setNotifications] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest('/notifications?filter=all')
      .then((res) => {
        if (active) setNotifications(res.data?.items || []);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message ||
              'Gagal memuat notifikasi. Pastikan Anda sudah login.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read_at).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    if (activeFilter === 'unread') {
      return notifications.filter((n) => !n.read_at);
    }
    if (activeFilter === 'read') {
      return notifications.filter((n) => Boolean(n.read_at));
    }
    return notifications;
  }, [notifications, activeFilter]);

  const markOneRead = async (id) => {
    try {
      const res = await apiRequest(`/notifications/${id}/read`, {
        method: 'PATCH',
      });
      setNotifications((prev) =>
        prev.map((n) =>
          n.notif_id === id ? { ...n, read_at: res.data?.read_at || new Date().toISOString() } : n
        )
      );
    } catch (err) {
      setError(err.message || 'Gagal menandai notifikasi.');
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      const now = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read_at: n.read_at || now }))
      );
    } catch (err) {
      setError(err.message || 'Gagal menandai semua notifikasi.');
    }
  };

  const getCountForFilter = (key) => {
    if (key === 'unread') return unreadCount;
    if (key === 'read') return notifications.length - unreadCount;
    return notifications.length;
  };

  return (
    <CitizenLayout>
      <section className="sk-nu-header">
        <div>
          <span className="sk-nu-eyebrow">PEMBARUAN</span>
          <h1 className="sk-nu-title">Notifikasi</h1>
          <p className="sk-nu-sub">
            Informasi perubahan status laporan dan pengumuman penting.
          </p>
        </div>

        <button
          type="button"
          className="sk-nu-markall-btn"
          onClick={markAllRead}
          disabled={unreadCount === 0}
        >
          <CheckCheck size={16} />
          <span>Tandai semua telah dibaca</span>
        </button>
      </section>

      <section className="sk-nu-card">
        <div
          className="sk-nu-tabs"
          role="tablist"
          aria-label="Filter notifikasi"
        >
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={activeFilter === f.key}
              className={`sk-nu-tab ${activeFilter === f.key ? 'active' : ''}`}
              onClick={() => setActiveFilter(f.key)}
            >
              <span>{f.label}</span>
              <span className="sk-nu-tab-count">
                {getCountForFilter(f.key)}
              </span>
            </button>
          ))}
        </div>

        {error && (
          <div className="sk-nu-empty" role="alert" style={{ color: '#b91c1c' }}>
            <p>{error}</p>
          </div>
        )}

        {!error && loading ? (
          <div className="sk-nu-empty">
            <p>Memuat notifikasi...</p>
          </div>
        ) : !error && filtered.length === 0 ? (
          <div className="sk-nu-empty">
            <Bell size={28} />
            <p>Tidak ada notifikasi pada kategori ini.</p>
          </div>
        ) : !error ? (
          <ul className="sk-nu-list">
            {filtered.map((item) => {
              const isRead = Boolean(item.read_at);
              return (
                <li
                  key={item.notif_id}
                  className={`sk-nu-item ${isRead ? 'is-read' : 'is-unread'}`}
                >
                  <div className="sk-nu-item-left">
                    <span
                      className={`sk-nu-dot ${isRead ? 'read' : 'unread'}`}
                      aria-label={isRead ? 'Sudah dibaca' : 'Belum dibaca'}
                    />
                    <div className="sk-nu-item-body">
                      <div className="sk-nu-item-top">
                        <h2 className="sk-nu-item-title">{item.judul}</h2>
                        {!isRead && (
                          <span className="sk-nu-unread-pill">Baru</span>
                        )}
                      </div>
                      <p className="sk-nu-item-msg">{item.pesan}</p>
                      <span className="sk-nu-item-time">
                        <Clock size={13} />
                        {formatDateTime(item.created_at)}
                      </span>
                    </div>
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      className="sk-nu-markone-btn"
                      onClick={() => markOneRead(item.notif_id)}
                    >
                      <Check size={14} />
                      <span>Tandai dibaca</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </CitizenLayout>
  );
}
