import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest } from '../../api/client';
import './AdminShared.css';

export default function KelolaKontakDarurat() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    nama: '',
    nomor_telepon: '',
    kategori: 'Polisi',
    deskripsi: '',
    is_verified: false,
  });

  const loadContacts = useCallback(() => {
    setLoading(true);
    apiRequest('/admin/emergency-contacts')
      .then((res) => {
        setContacts(res.data || []);
      })
      .catch((err) => {
        setFeedback({
          type: 'error',
          message: err.message || 'Gagal memuat daftar kontak darurat.',
        });
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      nama: '',
      nomor_telepon: '',
      kategori: 'Polisi',
      deskripsi: '',
      is_verified: false,
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.kontak_id);
    setForm({
      nama: item.nama,
      nomor_telepon: item.nomor_telepon,
      kategori: item.kategori,
      deskripsi: item.deskripsi || '',
      is_verified: Boolean(item.is_verified),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (editingId) {
        await apiRequest(`/admin/emergency-contacts/${editingId}`, {
          method: 'PATCH',
          body: form,
        });
        setFeedback({
          type: 'success',
          message: 'Kontak darurat berhasil diperbarui.',
        });
      } else {
        await apiRequest('/admin/emergency-contacts', {
          method: 'POST',
          body: { ...form, is_active: false },
        });
        setFeedback({
          type: 'success',
          message: 'Kontak darurat baru berhasil ditambahkan.',
        });
      }
      setModalOpen(false);
      loadContacts();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal menyimpan kontak darurat.',
      });
    }
  };

  const toggleActive = async (item) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/emergency-contacts/${item.kontak_id}`, {
        method: 'PATCH',
        body: { is_active: !item.is_active },
      });
      loadContacts();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal mengubah status kontak darurat.',
      });
    }
  };

  const handleDelete = async (id) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/emergency-contacts/${id}`, {
        method: 'DELETE',
      });
      loadContacts();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal menghapus kontak darurat.',
      });
    }
  };

  return (
    <AdminLayout adminOnly>
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">LAYANAN DARURAT</span>
          <h1 className="sk-adm-title">Kelola Kontak Darurat</h1>
          <p className="sk-adm-sub">
            Kelola dan verifikasi nomor kontak darurat resmi untuk warga Kota
            Depok.
          </p>
        </div>

        <button type="button" className="sk-adm-btn-primary" onClick={openAdd}>
          <Plus size={16} />
          <span>Tambah Kontak</span>
        </button>
      </section>

      <div className="sk-adm-alert warning" role="note">
        <AlertTriangle size={18} />
        <span>
          <strong>Penting (SRS EMG-05):</strong> Nomor kontak darurat wajib
          diverifikasi terlebih dahulu sebelum diaktifkan. Entri placeholder
          tidak aktif secara default dan tidak ditampilkan ke publik.
        </span>
      </div>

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

      <section className="sk-adm-card">
        {loading ? (
          <div className="sk-adm-empty">Memuat kontak darurat...</div>
        ) : contacts.length === 0 ? (
          <div className="sk-adm-empty">Belum ada data kontak darurat.</div>
        ) : (
          <div className="sk-adm-table-wrap">
            <table className="sk-adm-table">
              <thead>
                <tr>
                  <th>LAYANAN</th>
                  <th>NOMOR TELEPON</th>
                  <th>WILAYAH</th>
                  <th>VERIFIKASI</th>
                  <th>STATUS</th>
                  <th className="sk-adm-th-right">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((item) => (
                  <tr key={item.kontak_id}>
                    <td>
                      <strong
                        style={{
                          display: 'block',
                          color: 'var(--color-navy-900)',
                        }}
                      >
                        {item.nama}
                      </strong>
                      <span style={{ fontSize: '0.75rem' }}>
                        {item.kategori}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{item.nomor_telepon}</td>
                    <td>
                      {item.village_name
                        ? `${item.village_name}, Kec. ${item.district_name}`
                        : 'Kota Depok'}
                    </td>
                    <td>
                      <span
                        className={`sk-status-badge ${
                          item.is_verified ? 'green' : 'amber'
                        }`}
                      >
                        {item.is_verified
                          ? 'Terverifikasi'
                          : 'Belum Diverifikasi'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`sk-status-badge ${
                          item.is_active ? 'blue' : 'neutral'
                        }`}
                      >
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="sk-adm-td-right">
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="sk-adm-btn-outline"
                          onClick={() => openEdit(item)}
                        >
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="sk-adm-btn-outline"
                          disabled={!item.is_verified}
                          title={
                            item.is_verified
                              ? 'Ubah status aktif'
                              : 'Verifikasi nomor terlebih dahulu'
                          }
                          onClick={() => toggleActive(item)}
                        >
                          <CheckCircle2 size={14} />
                          <span>
                            {item.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="sk-adm-btn-danger"
                          aria-label="Hapus kontak"
                          onClick={() => handleDelete(item.kontak_id)}
                        >
                          <Trash2 size={14} />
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
              <h2>
                {editingId ? 'Edit Kontak Darurat' : 'Tambah Kontak Darurat'}
              </h2>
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
                <label>Nama Layanan</label>
                <input
                  type="text"
                  className="sk-adm-input"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  required
                />
              </div>
              <div className="sk-adm-field">
                <label>Nomor Telepon Resmi</label>
                <input
                  type="text"
                  className="sk-adm-input"
                  value={form.nomor_telepon}
                  onChange={(e) =>
                    setForm({ ...form, nomor_telepon: e.target.value })
                  }
                  required
                />
              </div>
              <div className="sk-adm-field">
                <label>Kategori</label>
                <select
                  className="sk-adm-select"
                  value={form.kategori}
                  onChange={(e) =>
                    setForm({ ...form, kategori: e.target.value })
                  }
                >
                  <option value="Polisi">Polisi</option>
                  <option value="Ambulans">Ambulans</option>
                  <option value="Pemadam Kebakaran">Pemadam Kebakaran</option>
                  <option value="Lokal">Lokal Kelurahan/Kecamatan</option>
                </select>
              </div>
              <div className="sk-adm-field">
                <label>Deskripsi</label>
                <textarea
                  rows={2}
                  className="sk-adm-textarea"
                  value={form.deskripsi}
                  onChange={(e) =>
                    setForm({ ...form, deskripsi: e.target.value })
                  }
                />
              </div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.8125rem',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.is_verified}
                  onChange={(e) =>
                    setForm({ ...form, is_verified: e.target.checked })
                  }
                />
                <span>
                  Nomor ini sudah diverifikasi kebenarannya oleh pengelola
                </span>
              </label>
              <div className="sk-adm-modal-actions">
                <button
                  type="button"
                  className="sk-adm-btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="sk-adm-btn-primary">
                  Simpan Kontak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
