import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Lock, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { useAdminRole } from '../../context/AdminRoleContext';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../api/client';
import './AdminShared.css';

export default function ProfilAdmin() {
  const navigate = useNavigate();
  const { setUser, logout } = useAuth();
  const { role, activeUser } = useAdminRole();

  const [form, setForm] = useState({
    name: activeUser.name,
    jabatan: activeUser.jabatan,
    email: activeUser.email,
    phone: activeUser.phone,
  });
  const [prefs, setPrefs] = useState({
    newReportNotif: true,
    dailySummary: true,
  });
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [passFeedback, setPassFeedback] = useState(null);

  useEffect(() => {
    setForm({
      name: activeUser.name,
      jabatan: activeUser.jabatan,
      email: activeUser.email,
      phone: activeUser.phone,
    });
  }, [activeUser]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!form.name.trim() || form.name.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Nama lengkap minimal 2 karakter.' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await apiRequest('/auth/profile', {
        method: 'PATCH',
        body: {
          nama: form.name.trim(),
          no_telepon: form.phone.trim() || undefined,
          notif_status_enabled: prefs.newReportNotif,
          notif_news_enabled: prefs.dailySummary,
        },
      });
      if (res.data?.user) {
        setUser((prev) => ({ ...(prev || {}), ...res.data.user }));
      }
      setFeedback({
        type: 'success',
        message: res.message || 'Profil berhasil diperbarui.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal memperbarui profil.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPassFeedback(null);
    if (!passwords.current || passwords.next.length < 8) {
      setPassFeedback({
        type: 'error',
        message: 'Masukkan kata sandi saat ini dan kata sandi baru minimal 8 karakter.',
      });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPassFeedback({
        type: 'error',
        message: 'Konfirmasi kata sandi baru tidak cocok.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiRequest('/auth/password', {
        method: 'PATCH',
        body: {
          currentPassword: passwords.current,
          newPassword: passwords.next,
        },
      });
      setPasswords({ current: '', next: '', confirm: '' });
      setPassFeedback({
        type: 'success',
        message: res.message || 'Kata sandi berhasil diperbarui.',
      });
    } catch (err) {
      setPassFeedback({
        type: 'error',
        message: err.message || 'Gagal memperbarui kata sandi.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/masuk', { replace: true });
  };

  return (
    <AdminLayout>
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">
            {role === 'admin' ? 'AKUN ADMIN' : 'AKUN PETUGAS'}
          </span>
          <h1 className="sk-adm-title">Profil &amp; Pengaturan</h1>
          <p className="sk-adm-sub">
            Kelola data akun, cakupan wilayah, dan preferensi operasional.
          </p>
        </div>

        <button
          type="button"
          className="sk-adm-btn-danger"
          onClick={handleLogout}
        >
          <LogOut size={15} />
          <span>Keluar</span>
        </button>
      </section>

      <section
        className="sk-adm-card"
        style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}
      >
        <div
          className="sk-admin-avatar"
          style={{ width: '56px', height: '56px', fontSize: '1.125rem' }}
        >
          {activeUser.initials}
        </div>
        <div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--color-navy-900)' }}>
            {form.name}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
            {activeUser.roleLabel} · {activeUser.regionLabel}
          </p>
        </div>
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        <section className="sk-adm-card" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '14px' }}>
            Informasi Petugas / Admin
          </h2>
          {feedback && (
            <div className={`sk-adm-alert ${feedback.type}`}>
              {feedback.type === 'error' ? (
                <AlertCircle size={15} />
              ) : (
                <CheckCircle2 size={15} />
              )}
              <span>{feedback.message}</span>
            </div>
          )}
          <form className="sk-adm-form" onSubmit={handleSaveProfile}>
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
              <label>Jabatan / Unit</label>
              <input
                type="text"
                className="sk-adm-input"
                disabled
                value={form.jabatan}
              />
            </div>
            <div className="sk-adm-field">
              <label>Email</label>
              <input
                type="email"
                className="sk-adm-input"
                disabled
                value={form.email}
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
            <div className="sk-adm-modal-actions">
              <button
                type="submit"
                className="sk-adm-btn-primary"
                disabled={savingProfile}
              >
                <Save size={15} />
                <span>{savingProfile ? 'Menyimpan...' : 'Simpan'}</span>
              </button>
            </div>
          </form>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <section className="sk-adm-card" style={{ marginBottom: 0 }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '14px' }}>
              Preferensi Operasional
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '0.875rem' }}>
                <span>Notifikasi laporan baru</span>
                <input
                  type="checkbox"
                  checked={prefs.newReportNotif}
                  onChange={(e) =>
                    setPrefs({ ...prefs, newReportNotif: e.target.checked })
                  }
                />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '0.875rem' }}>
                <span>Ringkasan harian</span>
                <input
                  type="checkbox"
                  checked={prefs.dailySummary}
                  onChange={(e) =>
                    setPrefs({ ...prefs, dailySummary: e.target.checked })
                  }
                />
              </label>
            </div>
          </section>

          <section className="sk-adm-card" style={{ marginBottom: 0 }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '14px' }}>
              Keamanan Akun
            </h2>
            {passFeedback && (
              <div className={`sk-adm-alert ${passFeedback.type}`}>
                {passFeedback.type === 'error' ? (
                  <AlertCircle size={15} />
                ) : (
                  <CheckCircle2 size={15} />
                )}
                <span>{passFeedback.message}</span>
              </div>
            )}
            <form className="sk-adm-form" onSubmit={handleSavePassword}>
              <div className="sk-adm-field">
                <label>Kata Sandi Saat Ini</label>
                <input
                  type="password"
                  className="sk-adm-input"
                  value={passwords.current}
                  onChange={(e) =>
                    setPasswords({ ...passwords, current: e.target.value })
                  }
                />
              </div>
              <div className="sk-adm-field">
                <label>Kata Sandi Baru</label>
                <input
                  type="password"
                  className="sk-adm-input"
                  value={passwords.next}
                  onChange={(e) =>
                    setPasswords({ ...passwords, next: e.target.value })
                  }
                />
              </div>
              <div className="sk-adm-field">
                <label>Konfirmasi Kata Sandi Baru</label>
                <input
                  type="password"
                  className="sk-adm-input"
                  value={passwords.confirm}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirm: e.target.value })
                  }
                />
              </div>
              <div className="sk-adm-modal-actions">
                <button type="submit" className="sk-adm-btn-outline">
                  <Lock size={14} />
                  <span>Ubah Kata Sandi</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
