import { useState, useEffect, useCallback } from 'react';
import { Check, X, AlertCircle, MapPin, EyeOff, Trash2 } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest } from '../../api/client';
import './AdminShared.css';

const STATUS_BADGE = {
  pending: { label: 'Menunggu Moderasi', cls: 'amber' },
  approved: { label: 'Disetujui', cls: 'green' },
  rejected: { label: 'Ditolak', cls: 'red' },
  hidden: { label: 'Disembunyikan', cls: 'neutral' },
};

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

export default function ModerasiFeed() {
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reasonModal, setReasonModal] = useState(null); // { post, action: 'reject' | 'hide' }
  const [reasonText, setReasonText] = useState('');
  const [modalError, setModalError] = useState('');

  const loadQueue = useCallback(() => {
    setLoading(true);
    setError('');
    apiRequest(`/admin/feed/moderation?status=${encodeURIComponent(tab)}`)
      .then((res) => {
        setPosts(res.data || []);
      })
      .catch((err) => {
        setError(err.message || 'Gagal memuat antrean moderasi feed.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [tab]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleApprove = async (id) => {
    try {
      await apiRequest(`/admin/feed/${id}/moderate`, {
        method: 'PATCH',
        body: { action: 'approve' },
      });
      loadQueue();
    } catch (err) {
      setError(err.message || 'Gagal menyetujui postingan.');
    }
  };

  const handleConfirmReason = async (e) => {
    e.preventDefault();
    if (!reasonText.trim()) {
      setModalError('Alasan wajib diisi.');
      return;
    }
    try {
      await apiRequest(`/admin/feed/${reasonModal.post.post_id}/moderate`, {
        method: 'PATCH',
        body: { action: reasonModal.action, reason: reasonText.trim() },
      });
      setReasonModal(null);
      setReasonText('');
      setModalError('');
      loadQueue();
    } catch (err) {
      setModalError(err.message || 'Gagal memoderasi postingan.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/admin/feed/${id}`, { method: 'DELETE' });
      loadQueue();
    } catch (err) {
      setError(err.message || 'Gagal menghapus postingan.');
    }
  };

  return (
    <AdminLayout adminOnly>
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">MODERASI KONTEN WARGA</span>
          <h1 className="sk-adm-title">Moderasi Feed Warga</h1>
          <p className="sk-adm-sub">
            Tinjau postingan warga sebelum ditampilkan ke feed publik (terpisah
            dari Berita Resmi Admin).
          </p>
        </div>
      </section>

      {error && (
        <div className="sk-adm-alert error" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <section className="sk-adm-card">
        <div className="sk-adm-toolbar">
          <div className="sk-adm-tabs">
            {[
              { key: 'pending', label: 'Menunggu' },
              { key: 'approved', label: 'Disetujui' },
              { key: 'rejected', label: 'Ditolak' },
              { key: 'hidden', label: 'Disembunyikan' },
              { key: 'ALL', label: 'Semua' },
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

        {loading ? (
          <div className="sk-adm-empty">Memuat antrean moderasi...</div>
        ) : posts.length === 0 ? (
          <div className="sk-adm-empty">
            Tidak ada postingan warga pada status ini.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {posts.map((post) => {
              const badge =
                STATUS_BADGE[post.moderation_status] || STATUS_BADGE.pending;
              return (
                <article
                  key={post.post_id}
                  style={{
                    padding: '16px 18px',
                    borderRadius: '12px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-subtle)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px',
                      flexWrap: 'wrap',
                      marginBottom: '8px',
                    }}
                  >
                    <div>
                      <h2
                        style={{
                          fontSize: '1rem',
                          fontWeight: 800,
                          color: 'var(--color-navy-900)',
                        }}
                      >
                        {post.judul}
                      </h2>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.75rem',
                          color: 'var(--color-text-muted)',
                        }}
                      >
                        <MapPin size={13} /> {post.author_name} ·{' '}
                        {post.village_name}, Kec. {post.district_name} ·{' '}
                        {formatDateTime(post.created_at)}
                      </span>
                    </div>
                    <span className={`sk-status-badge ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  <p
                    style={{
                      fontSize: '0.875rem',
                      color: 'var(--color-text-secondary)',
                      marginBottom: '12px',
                    }}
                  >
                    {post.isi}
                  </p>

                  {post.moderation_reason && (
                    <p
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--color-text-muted)',
                        marginBottom: '10px',
                      }}
                    >
                      Catatan moderasi: {post.moderation_reason}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {post.moderation_status !== 'approved' && (
                      <button
                        type="button"
                        className="sk-adm-btn-success"
                        onClick={() => handleApprove(post.post_id)}
                      >
                        <Check size={14} />
                        <span>Setujui</span>
                      </button>
                    )}
                    {post.moderation_status !== 'rejected' && (
                      <button
                        type="button"
                        className="sk-adm-btn-danger"
                        onClick={() => {
                          setReasonModal({ post, action: 'reject' });
                          setReasonText('');
                          setModalError('');
                        }}
                      >
                        <X size={14} />
                        <span>Tolak</span>
                      </button>
                    )}
                    {post.moderation_status !== 'hidden' && (
                      <button
                        type="button"
                        className="sk-adm-btn-outline"
                        onClick={() => {
                          setReasonModal({ post, action: 'hide' });
                          setReasonText('');
                          setModalError('');
                        }}
                      >
                        <EyeOff size={14} />
                        <span>Sembunyikan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="sk-adm-btn-outline"
                      onClick={() => handleDelete(post.post_id)}
                    >
                      <Trash2 size={14} />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {reasonModal && (
        <div
          className="sk-adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setReasonModal(null)}
        >
          <div className="sk-adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-adm-modal-head">
              <h2>
                {reasonModal.action === 'hide'
                  ? 'Sembunyikan Postingan'
                  : 'Tolak Postingan Warga'}
              </h2>
              <button
                type="button"
                className="sk-adm-modal-close"
                onClick={() => setReasonModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            {modalError && (
              <div className="sk-adm-alert error">
                <AlertCircle size={15} />
                <span>{modalError}</span>
              </div>
            )}
            <form className="sk-adm-form" onSubmit={handleConfirmReason}>
              <div className="sk-adm-field">
                <label>Alasan (Wajib)</label>
                <textarea
                  rows={3}
                  className="sk-adm-textarea"
                  placeholder="Jelaskan alasan keputusan moderasi..."
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                />
              </div>
              <div className="sk-adm-modal-actions">
                <button
                  type="button"
                  className="sk-adm-btn-outline"
                  onClick={() => setReasonModal(null)}
                >
                  Batal
                </button>
                <button type="submit" className="sk-adm-btn-danger">
                  Konfirmasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
