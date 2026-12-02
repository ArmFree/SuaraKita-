import { useState, useEffect, useMemo } from 'react';
import { Bell, CheckCheck, Check } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest } from '../../api/client';
import './AdminShared.css';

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

export default function NotifikasiAdmin() {
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest('/notifications?filter=all')
      .then((res) => {
        if (active) setItems(res.data?.items || []);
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
    () => items.filter((n) => !n.read_at).length,
    [items]
  );

  const filtered = useMemo(() => {
    if (tab === 'UNREAD') return items.filter((n) => !n.read_at);
    if (tab === 'READ') return items.filter((n) => Boolean(n.read_at));
    return items;
  }, [items, tab]);

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((n) => ({ ...n, read_at: n.read_at || now }))
      );
    } catch (err) {
      setError(err.message || 'Gagal menandai semua notifikasi.');
    }
  };

  const markOneRead = async (id) => {
    try {
      const res = await apiRequest(`/notifications/${id}/read`, {
        method: 'PATCH',
      });
      setItems((prev) =>
        prev.map((n) =>
          n.notif_id === id
            ? { ...n, read_at: res.data?.read_at || new Date().toISOString() }
            : n
        )
      );
    } catch (err) {
      setError(err.message || 'Gagal menandai notifikasi.');
    }
  };

  return (
    <AdminLayout>
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">PUSAT AKTIVITAS</span>
          <h1 className="sk-adm-title">Notifikasi</h1>
          <p className="sk-adm-sub">
            Pantau laporan terbaru, pembaruan status, dan pesan chat masuk.
          </p>
        </div>

        <button
          type="button"
          className="sk-adm-btn-outline"
          disabled={unreadCount === 0}
          onClick={markAllRead}
        >
          <CheckCheck size={16} />
          <span>Tandai dibaca</span>
        </button>
      </section>

      <section className="sk-adm-card">
        <div className="sk-adm-toolbar">
          <div className="sk-adm-tabs">
            {[
              { key: 'ALL', label: `Semua (${items.length})` },
              { key: 'UNREAD', label: `Belum dibaca (${unreadCount})` },
              {
                key: 'READ',
                label: `Sudah dibaca (${items.length - unreadCount})`,
              },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`sk-adm-tab ${tab === t.key ? 'active' : ''}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="sk-adm-empty" role="alert" style={{ color: '#b91c1c' }}>
            {error}
          </div>
        )}

        {!error && loading ? (
          <div className="sk-adm-empty">Memuat notifikasi...</div>
        ) : !error && filtered.length === 0 ? (
          <div className="sk-adm-empty">
            <Bell size={24} style={{ margin: '0 auto 8px' }} />
            <p>Tidak ada notifikasi pada kategori ini.</p>
          </div>
        ) : !error ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filtered.map((item) => {
              const isRead = Boolean(item.read_at);
              return (
                <div
                  key={item.notif_id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '14px',
                    flexWrap: 'wrap',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: `1px solid ${
                      isRead ? 'var(--color-border)' : 'var(--color-blue-100)'
                    }`,
                    backgroundColor: isRead
                      ? 'var(--color-white)'
                      : 'var(--color-blue-50)',
                  }}
                >
                  <div>
                    <strong
                      style={{
                        display: 'block',
                        color: 'var(--color-navy-900)',
                        fontSize: '0.9375rem',
                      }}
                    >
                      {item.judul}
                    </strong>
                    <p
                      style={{
                        fontSize: '0.875rem',
                        color: 'var(--color-text-secondary)',
                        margin: '2px 0 4px',
                      }}
                    >
                      {item.pesan}
                    </p>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      {item.tipe} · {formatDateTime(item.created_at)}
                    </span>
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      className="sk-adm-btn-outline"
                      onClick={() => markOneRead(item.notif_id)}
                    >
                      <Check size={14} />
                      <span>Tandai dibaca</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </section>
    </AdminLayout>
  );
}
