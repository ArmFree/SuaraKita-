import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Archive,
  CheckCircle2,
  Trash2,
  X,
  ImagePlus,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest } from '../../api/client';
import { resolveNewsImageUrl } from '../../utils/newsImage';
import './AdminShared.css';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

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
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [removeCoverImage, setRemoveCoverImage] = useState(false);
  const [imageError, setImageError] = useState('');
  const [saving, setSaving] = useState(false);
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

  const revokeObjectPreview = (url) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  const closeModal = () => {
    revokeObjectPreview(coverPreview);
    setModalOpen(false);
    setCoverFile(null);
    setCoverPreview('');
    setRemoveCoverImage(false);
    setImageError('');
  };

  const openCreate = () => {
    revokeObjectPreview(coverPreview);
    setEditingId(null);
    setCoverFile(null);
    setCoverPreview('');
    setRemoveCoverImage(false);
    setImageError('');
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
    revokeObjectPreview(coverPreview);
    setEditingId(item.news_id);
    setCoverFile(null);
    setCoverPreview(item.cover_image ? resolveNewsImageUrl(item.cover_image, '') : '');
    setRemoveCoverImage(false);
    setImageError('');
    setForm({
      judul: item.judul,
      kategori: item.kategori,
      status: item.status,
      ringkasan: item.ringkasan || '',
      isi: item.isi || '',
    });
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setImageError('Format foto harus JPG, JPEG, PNG, atau WEBP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Ukuran foto maksimal 5 MB.');
      return;
    }

    revokeObjectPreview(coverPreview);
    setImageError('');
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setRemoveCoverImage(false);
  };

  const handleRemoveImage = () => {
    revokeObjectPreview(coverPreview);
    setCoverFile(null);
    setCoverPreview('');
    setImageError('');
    if (editingId) {
      setRemoveCoverImage(true);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('judul', form.judul);
      payload.append('kategori', form.kategori);
      payload.append('status', form.status);
      payload.append('ringkasan', form.ringkasan);
      payload.append('isi', form.isi);
      if (coverFile) {
        payload.append('cover_image', coverFile);
      } else if (editingId && removeCoverImage) {
        payload.append('remove_cover_image', 'true');
      }

      if (editingId) {
        await apiRequest(`/admin/news/${editingId}`, {
          method: 'PATCH',
          body: payload,
        });
      } else {
        await apiRequest('/admin/news', {
          method: 'POST',
          body: payload,
        });
      }
      closeModal();
      loadNews();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan konten berita.');
    } finally {
      setSaving(false);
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
          onClick={closeModal}
        >
          <div className="sk-adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-adm-modal-head">
              <h2>{editingId ? 'Edit Konten Berita' : 'Buat Konten Baru'}</h2>
              <button
                type="button"
                className="sk-adm-modal-close"
                onClick={closeModal}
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
                <label>Foto Utama / Thumbnail Berita (Opsional)</label>
                <input
                  id="news-cover-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={handleImageChange}
                  style={{ display: 'none' }}
                />

                {coverPreview ? (
                  <div
                    style={{
                      border: '1px solid var(--color-border)',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      backgroundColor: '#f8fafc',
                    }}
                  >
                    <img
                      src={coverPreview}
                      alt="Preview thumbnail berita"
                      style={{
                        width: '100%',
                        height: '180px',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        padding: '10px 12px',
                        justifyContent: 'flex-end',
                        borderTop: '1px solid var(--color-border)',
                        backgroundColor: '#ffffff',
                      }}
                    >
                      <label
                        htmlFor="news-cover-input"
                        className="sk-adm-btn-outline"
                        style={{ cursor: 'pointer', margin: 0 }}
                      >
                        <ImagePlus size={14} />
                        <span>Ganti Foto</span>
                      </label>
                      <button
                        type="button"
                        className="sk-adm-btn-outline"
                        onClick={handleRemoveImage}
                        style={{ color: '#b91c1c', borderColor: '#fecaca' }}
                      >
                        <Trash2 size={14} />
                        <span>Hapus Foto</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="news-cover-input"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '20px 16px',
                      border: '1.5px dashed #cbd5e1',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      cursor: 'pointer',
                      textAlign: 'center',
                      color: 'var(--color-text-muted)',
                      fontSize: '0.8125rem',
                    }}
                  >
                    <ImagePlus size={22} />
                    <strong style={{ color: 'var(--color-navy-900)' }}>
                      Pilih Foto Berita
                    </strong>
                    <span>JPG, JPEG, PNG, atau WEBP (maks. 5 MB)</span>
                  </label>
                )}

                {imageError && (
                  <span style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: '4px' }}>
                    {imageError}
                  </span>
                )}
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
                  onClick={closeModal}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="sk-adm-btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Menyimpan...' : 'Simpan Konten'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
