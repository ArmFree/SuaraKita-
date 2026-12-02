import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Archive,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest } from '../../api/client';
import './AdminShared.css';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function InformasiBeritaAdmin() {
  const [articles, setArticles] = useState([]);
  const [stats, setStats] = useState({
    published_count: 0,
    draft_count: 0,
    total_views: 0,
  });
  const [statusTab, setStatusTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    judul: '',
    kategori: 'Pengumuman',
    status: 'Draft',
    ringkasan: '',
    isi: '',
  });

  const loadNews = useCallback(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (statusTab !== 'ALL') params.set('status', statusTab);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());

    apiRequest(`/admin/news?${params.toString()}`)
      .then((res) => {
        setArticles(res.data?.items || []);
        if (res.data?.stats) setStats(res.data.stats);
      })
      .catch((err) => {
        setError(err.message || 'Gagal memuat daftar konten Admin.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [statusTab, searchQuery]);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      judul: '',
      kategori: 'Pengumuman',
      status: 'Draft',
      ringkasan: '',
      isi: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.news_id);
    setForm({
      judul: item.judul,
      kategori: item.kategori,
      status: item.status,
      ringkasan: item.ringkasan || '',
      isi: item.isi || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await apiRequest(`/admin/news/${editingId}`, {
          method: 'PATCH',
          body: form,
        });
      } else {
        await apiRequest('/admin/news', {
          method: 'POST',
          body: form,
        });
      }
      setModalOpen(false);
      loadNews();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan konten berita.');
    }
  };

  const updateStatus = async (id, nextStatus) => {
    try {
      await apiRequest(`/admin/news/${id}`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      loadNews();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui status berita.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/admin/news/${id}`, { method: 'DELETE' });
      loadNews();
    } catch (err) {
      setError(err.message || 'Gagal menghapus berita.');
    }
  };

  return (
    <AdminLayout
      adminOnly
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">MANAJEMEN KONTEN</span>
          <h1 className="sk-adm-title">Informasi &amp; Berita</h1>
          <p className="sk-adm-sub">
            Kelola konten publik resmi yang tampil di halaman SuaraKita.
          </p>
        </div>

        <button
          type="button"
          className="sk-adm-btn-primary"
          onClick={openCreate}
        >
          <Plus size={16} />
          <span>Buat konten</span>
        </button>
      </section>

      <section className="sk-da-kpi-grid" style={{ marginBottom: '20px' }}>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">
              {stats.published_count}
            </strong>
            <span className="sk-da-kpi-label">Dipublikasikan</span>
          </div>
        </article>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">{stats.draft_count}</strong>
            <span className="sk-da-kpi-label">Draft</span>
          </div>
        </article>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">{stats.total_views}</strong>
            <span className="sk-da-kpi-label">Total dibaca</span>
          </div>
        </article>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">4</strong>
            <span className="sk-da-kpi-label">Kategori aktif</span>
          </div>
        </article>
      </section>

      {error && (
        <div className="sk-adm-alert error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="sk-adm-card">
        <div className="sk-adm-toolbar">
          <div className="sk-adm-tabs">
            {[
              { key: 'ALL', label: 'Semua konten' },
              { key: 'Terbit', label: 'Terbit' },
              { key: 'Draft', label: 'Draft' },
              { key: 'Diarsipkan', label: 'Diarsipkan' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`sk-adm-tab ${statusTab === t.key ? 'active' : ''}`}
                onClick={() => setStatusTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="sk-adm-search">
            <Search size={15} className="sk-adm-search-icon" />
            <input
              type="search"
              placeholder="Cari judul konten..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="sk-adm-empty">Memuat konten berita...</div>
        ) : articles.length === 0 ? (
          <div className="sk-adm-empty">Belum ada konten berita.</div>
        ) : (
          <div className="sk-adm-table-wrap">
            <table className="sk-adm-table">
              <thead>
                <tr>
                  <th>KONTEN</th>
                  <th>KATEGORI</th>
                  <th>STATUS</th>
                  <th>PUBLIKASI</th>
                  <th>DIBACA</th>
                  <th className="sk-adm-th-right">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((item) => (
                  <tr key={item.news_id}>
                    <td>
                      <strong
                        style={{
                          display: 'block',
                          color: 'var(--color-navy-900)',
                        }}
                      >
                        {item.judul}
                      </strong>
                      <span style={{ fontSize: '0.75rem' }}>
                        Diperbarui {formatDate(item.updated_at)}
                      </span>
                    </td>
                    <td>{item.kategori}</td>
                    <td>
                      <span
                        className={`sk-status-badge ${
                          item.status === 'Terbit'
                            ? 'green'
                            : item.status === 'Draft'
                              ? 'amber'
                              : 'neutral'
                        }`}
                      >
                        • {item.status}
                      </span>
                    </td>
                    <td>{formatDate(item.published_at)}</td>
                    <td>{item.view_count}</td>
                    <td className="sk-adm-td-right">
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="sk-adm-btn-outline"
                          onClick={() => openEdit(item)}
                        >
                          <Edit3 size={13} />
                          <span>Edit</span>
                        </button>
                        {item.status !== 'Terbit' ? (
                          <button
                            type="button"
                            className="sk-adm-btn-success"
                            onClick={() => updateStatus(item.news_id, 'Terbit')}
                          >
                            <CheckCircle2 size={13} />
                            <span>Terbitkan</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="sk-adm-btn-outline"
                            onClick={() =>
                              updateStatus(item.news_id, 'Diarsipkan')
                            }
                          >
                            <Archive size={13} />
                            <span>Arsip</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="sk-adm-btn-danger"
                          onClick={() => handleDelete(item.news_id)}
                          aria-label="Hapus berita"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="sk-adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div className="sk-adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-adm-modal-head">
              <h2>{editingId ? 'Edit Konten Berita' : 'Buat Konten Baru'}</h2>
              <button
                type="button"
                className="sk-adm-modal-close"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form className="sk-adm-form" onSubmit={handleSave}>
              <div className="sk-adm-field">
                <label>Judul Artikel</label>
                <input
                  type="text"
                  className="sk-adm-input"
                  value={form.judul}
                  onChange={(e) =>
                    setForm({ ...form, judul: e.target.value })
                  }
                  required
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                }}
              >
                <div className="sk-adm-field">
                  <label>Kategori</label>
                  <select
                    className="sk-adm-select"
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value })
                    }
                  >
                    <option value="Pengumuman">Pengumuman</option>
                    <option value="Infrastruktur">Infrastruktur</option>
                    <option value="Lingkungan">Lingkungan</option>
                    <option value="Pelayanan">Pelayanan</option>
                  </select>
                </div>
                <div className="sk-adm-field">
                  <label>Status</label>
                  <select
                    className="sk-adm-select"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    <option value="Draft">Draft</option>
                    <option value="Terbit">Terbit</option>
                    <option value="Diarsipkan">Diarsipkan</option>
                  </select>
                </div>
              </div>
              <div className="sk-adm-field">
                <label>Ringkasan Singkat</label>
                <input
                  type="text"
                  className="sk-adm-input"
                  value={form.ringkasan}
                  onChange={(e) =>
                    setForm({ ...form, ringkasan: e.target.value })
                  }
                />
              </div>
              <div className="sk-adm-field">
                <label>Isi Lengkap Berita</label>
                <textarea
                  rows={5}
                  className="sk-adm-textarea"
                  value={form.isi}
                  onChange={(e) => setForm({ ...form, isi: e.target.value })}
                  required
                />
              </div>
              <div className="sk-adm-modal-actions">
                <button
                  type="button"
                  className="sk-adm-btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="sk-adm-btn-primary">
                  Simpan Konten
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
