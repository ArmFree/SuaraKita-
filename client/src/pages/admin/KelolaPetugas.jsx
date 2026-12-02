import { useState, useMemo, useEffect, useCallback } from 'react';
import { UserPlus, Search, X, CheckCircle2, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest } from '../../api/client';
import './AdminShared.css';

export default function KelolaPetugas() {
  const [officers, setOfficers] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    jabatan: '',
    districtId: '',
    villageId: '',
    password: '',
  });
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [offRes, distRes] = await Promise.all([
        apiRequest('/admin/officers'),
        apiRequest('/regions/districts'),
      ]);
      setOfficers(offRes.data?.items || []);
      setDistricts(distRes.data?.items || distRes.data || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal memuat daftar petugas.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!form.districtId) {
      setVillages([]);
      return;
    }
    let active = true;
    apiRequest(`/regions/villages?district_id=${encodeURIComponent(form.districtId)}`)
      .then((res) => {
        if (active) setVillages(res.data?.items || res.data || []);
      })
      .catch(() => {
        if (active) setVillages([]);
      });
    return () => {
      active = false;
    };
  }, [form.districtId]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return officers;
    return officers.filter(
      (o) =>
        (o.nama || '').toLowerCase().includes(q) ||
        (o.email || '').toLowerCase().includes(q) ||
        (o.district_name || '').toLowerCase().includes(q) ||
        (o.village_name || '').toLowerCase().includes(q)
    );
  }, [officers, searchQuery]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.districtId ||
      !form.villageId ||
      form.password.length < 8
    ) {
      setFormError(
        'Lengkapi nama, email, wilayah Depok, dan kata sandi minimal 8 karakter.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/admin/officers', {
        method: 'POST',
        body: {
          nama: form.name.trim(),
          email: form.email.trim(),
          no_telepon: form.phone.trim() || undefined,
          jabatan: form.jabatan.trim() || 'Petugas Lapangan',
          village_id: form.villageId,
          password: form.password,
        },
      });
      setForm({
        name: '',
        email: '',
        phone: '',
        jabatan: '',
        districtId: '',
        villageId: '',
        password: '',
      });
      setModalOpen(false);
      setFeedback({
        type: 'success',
        message: res.message || 'Akun petugas berhasil dibuat.',
      });
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Gagal membuat akun petugas.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (officer) => {
    try {
      const res = await apiRequest(`/admin/officers/${officer.user_id}/status`, {
        method: 'PATCH',
        body: { is_active: !officer.is_active },
      });
      setFeedback({
        type: 'success',
        message: res.message || 'Status petugas diperbarui.',
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal mengubah status petugas.',
      });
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
          <span className="sk-adm-eyebrow">MANAJEMEN PETUGAS</span>
          <h1 className="sk-adm-title">Kelola Petugas</h1>
          <p className="sk-adm-sub">
            Buat akun petugas dan atur penugasan wilayah Kecamatan/Kelurahan di
            Kota Depok.
          </p>
        </div>

        <button
          type="button"
          className="sk-adm-btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <UserPlus size={16} />
          <span>Tambah Petugas</span>
        </button>
      </section>

      {feedback && (
        <div
          className={`sk-adm-alert ${feedback.type || 'success'}`}
          role="status"
        >
          {feedback.type === 'error' ? (
            <AlertCircle size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <section className="sk-adm-card">
        <div className="sk-adm-toolbar">
          <div className="sk-adm-search">
            <Search size={15} className="sk-adm-search-icon" />
            <input
              type="search"
              placeholder="Cari nama, email, atau wilayah petugas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="sk-adm-empty">Memuat daftar petugas...</div>
        ) : filtered.length === 0 ? (
          <div className="sk-adm-empty">Tidak ada data petugas yang sesuai.</div>
        ) : (
          <div className="sk-adm-table-wrap">
            <table className="sk-adm-table">
              <thead>
                <tr>
                  <th>NAMA PETUGAS</th>
                  <th>JABATAN</th>
                  <th>WILAYAH TUGAS</th>
                  <th>TUGAS AKTIF</th>
                  <th>STATUS</th>
                  <th className="sk-adm-th-right">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.user_id}>
                    <td>
                      <strong style={{ display: 'block', color: 'var(--color-navy-900)' }}>
                        {item.nama}
                      </strong>
                      <span style={{ fontSize: '0.75rem' }}>{item.email}</span>
                    </td>
                    <td>{item.jabatan || 'Petugas Lapangan'}</td>
                    <td>
                      {item.village_name || '-'}, Kec. {item.district_name || '-'}
                    </td>
                    <td>{item.active_cases || 0} laporan</td>
                    <td>
                      <span
                        className={`sk-status-badge ${
                          item.is_active ? 'green' : 'neutral'
                        }`}
                      >
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="sk-adm-td-right">
                      <button
                        type="button"
                        className="sk-adm-btn-outline"
                        onClick={() => toggleStatus(item)}
                      >
                        {item.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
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
              <h2>Tambah Akun Petugas</h2>
              <button
                type="button"
                className="sk-adm-modal-close"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="sk-adm-alert error">{formError}</div>
            )}

            <form className="sk-adm-form" onSubmit={handleCreate}>
              <div className="sk-adm-field">
                <label>Nama Lengkap</label>
                <input
                  type="text"
                  className="sk-adm-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="sk-adm-field">
                <label>Email</label>
                <input
                  type="email"
                  className="sk-adm-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="sk-adm-field">
                <label>No. Telepon</label>
                <input
                  type="tel"
                  className="sk-adm-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="sk-adm-field">
                <label>Jabatan / Unit</label>
                <input
                  type="text"
                  className="sk-adm-input"
                  placeholder="Contoh: Petugas Lapangan"
                  value={form.jabatan}
                  onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                />
              </div>
              <div className="sk-adm-field">
                <label>Kecamatan Tugas (Depok)</label>
                <select
                  className="sk-adm-select"
                  value={form.districtId}
                  onChange={(e) =>
                    setForm({ ...form, districtId: e.target.value, villageId: '' })
                  }
                >
                  <option value="">Pilih Kecamatan</option>
                  {districts.map((d) => (
                    <option key={d.district_id} value={d.district_id}>
                      {d.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sk-adm-field">
                <label>Kelurahan Tugas</label>
                <select
                  className="sk-adm-select"
                  value={form.villageId}
                  disabled={!form.districtId}
                  onChange={(e) => setForm({ ...form, villageId: e.target.value })}
                >
                  <option value="">Pilih Kelurahan</option>
                  {villages.map((v) => (
                    <option key={v.village_id} value={v.village_id}>
                      {v.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sk-adm-field">
                <label>Kata Sandi Awal</label>
                <input
                  type="password"
                  className="sk-adm-input"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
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
                <button
                  type="submit"
                  className="sk-adm-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Petugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
