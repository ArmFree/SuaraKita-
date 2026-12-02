import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, X, CheckCircle2, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest } from '../../api/client';
import './AdminShared.css';

export default function KelolaKategori() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState(null);

  const loadCategories = useCallback(() => {
    setLoading(true);
    apiRequest('/admin/categories')
      .then((res) => {
        setCategories(res.data || []);
      })
      .catch((err) => {
        setFeedback({
          type: 'error',
          message: err.message || 'Gagal memuat daftar kategori.',
        });
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat.kategori_id);
    setName(cat.nama);
    setDescription(cat.deskripsi || '');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setFeedback(null);

    try {
      if (editingId) {
        await apiRequest(`/admin/categories/${editingId}`, {
          method: 'PATCH',
          body: { nama: name.trim(), deskripsi: description.trim() },
        });
        setFeedback({ type: 'success', message: 'Kategori berhasil diperbarui.' });
      } else {
        await apiRequest('/admin/categories', {
          method: 'POST',
          body: { nama: name.trim(), deskripsi: description.trim() },
        });
        setFeedback({
          type: 'success',
          message: 'Kategori baru berhasil ditambahkan.',
        });
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal menyimpan kategori.',
      });
    }
  };

  const toggleActive = async (cat) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/categories/${cat.kategori_id}`, {
        method: 'PATCH',
        body: { is_active: !cat.is_active },
      });
      loadCategories();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal mengubah status kategori.',
      });
    }
  };

  return (
    <AdminLayout adminOnly>
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">KONFIGURASI LAYANAN</span>
          <h1 className="sk-adm-title">Kategori Pengaduan</h1>
          <p className="sk-adm-sub">
            Atur kategori yang dapat dipilih warga ketika membuat laporan.
          </p>
        </div>

        <button
          type="button"
          className="sk-adm-btn-primary"
          onClick={openAdd}
        >
          <Plus size={16} />
          <span>Tambah kategori</span>
        </button>
      </section>

      {feedback && (
        <div className={`sk-adm-alert ${feedback.type}`} role="alert">
          {feedback.type === 'error' ? (
            <AlertCircle size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {loading ? (
        <div className="sk-adm-card">
          <div className="sk-adm-empty">Memuat daftar kategori...</div>
        </div>
      ) : categories.length === 0 ? (
        <div className="sk-adm-card">
          <div className="sk-adm-empty">Belum ada kategori pengaduan.</div>
        </div>
      ) : (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '18px',
          }}
        >
          {categories.map((cat) => (
            <article
              key={cat.kategori_id}
              className="sk-adm-card"
              style={{ marginBottom: 0 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '10px',
                  marginBottom: '8px',
                }}
              >
                <h2
                  style={{
                    fontSize: '1rem',
                    fontWeight: 800,
                    color: 'var(--color-navy-900)',
                  }}
                >
                  {cat.nama}
                </h2>
                <span
                  className={`sk-status-badge ${
                    cat.is_active ? 'green' : 'neutral'
                  }`}
                >
                  {cat.is_active ? '• Aktif' : 'Nonaktif'}
                </span>
              </div>

              <p
                style={{
                  fontSize: '0.8125rem',
                  color: 'var(--color-text-muted)',
                  marginBottom: '16px',
                  minHeight: '40px',
                }}
              >
                {cat.deskripsi || 'Tidak ada deskripsi.'}
              </p>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="sk-adm-btn-outline"
                  onClick={() => openEdit(cat)}
                >
                  <Edit3 size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="sk-adm-btn-outline"
                  onClick={() => toggleActive(cat)}
                >
                  {cat.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {modalOpen && (
        <div
          className="sk-adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div className="sk-adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-adm-modal-head">
              <h2>{editingId ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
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
                <label>Nama Kategori</label>
                <input
                  type="text"
                  className="sk-adm-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="sk-adm-field">
                <label>Deskripsi</label>
                <textarea
                  rows={3}
                  className="sk-adm-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
