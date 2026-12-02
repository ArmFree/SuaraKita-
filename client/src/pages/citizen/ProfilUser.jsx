import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Save,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import CitizenLayout from '../../components/layout/CitizenLayout';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../api/client';
import './ProfilUser.css';

export default function ProfilUser() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();

  // Profile state
  const [profile, setProfile] = useState({
    fullName: user?.nama || '',
    email: user?.email || '',
    phone: user?.noTelepon || '',
    districtName: user?.districtName || '',
    villageName: user?.villageName || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Notification preferences state
  const [notifPrefs, setNotifPrefs] = useState({
    complaintStatus: true,
    newsUpdates: true,
  });

  // Password change state
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [showPass, setShowPass] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [passErrors, setPassErrors] = useState({});
  const [passFeedback, setPassFeedback] = useState(null);
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({
        fullName: user.nama || '',
        email: user.email || '',
        phone: user.noTelepon || '',
        districtName: user.districtName || '',
        villageName: user.villageName || '',
      });
    }
  }, [user]);

  const handleProfileChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    if (profileErrors[field]) {
      setProfileErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileFeedback(null);

    const nextErr = {};
    if (!profile.fullName.trim() || profile.fullName.trim().length < 2) {
      nextErr.fullName = 'Nama lengkap minimal 2 karakter.';
    }
    if (!profile.phone.trim()) {
      nextErr.phone = 'Nomor telepon wajib diisi.';
    } else if (!/^[0-9+\s-]{9,15}$/.test(profile.phone.trim())) {
      nextErr.phone = 'Nomor telepon tidak valid.';
    }

    setProfileErrors(nextErr);
    if (Object.keys(nextErr).length > 0) {
      setProfileFeedback({
        type: 'error',
        message: 'Periksa kembali kolom profil yang belum valid.',
      });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await apiRequest('/auth/profile', {
        method: 'PATCH',
        body: {
          nama: profile.fullName.trim(),
          no_telepon: profile.phone.trim(),
          notif_status_enabled: notifPrefs.complaintStatus,
          notif_news_enabled: notifPrefs.newsUpdates,
        },
      });
      if (res.data?.user) {
        setUser((prev) => ({ ...(prev || {}), ...res.data.user }));
      }
      setProfileFeedback({
        type: 'success',
        message: res.message || 'Profil berhasil diperbarui.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        message: err.message || 'Gagal menyimpan perubahan profil.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassFeedback(null);

    const nextErr = {};
    if (!passwords.current) {
      nextErr.current = 'Kata sandi saat ini wajib diisi.';
    }
    if (!passwords.next) {
      nextErr.next = 'Kata sandi baru wajib diisi.';
    } else if (passwords.next.length < 8) {
      nextErr.next = 'Kata sandi baru minimal 8 karakter.';
    }
    if (!passwords.confirm) {
      nextErr.confirm = 'Konfirmasi kata sandi baru wajib diisi.';
    } else if (passwords.confirm !== passwords.next) {
      nextErr.confirm = 'Konfirmasi kata sandi tidak cocok.';
    }

    setPassErrors(nextErr);
    if (Object.keys(nextErr).length > 0) {
      setPassFeedback({
        type: 'error',
        message: 'Periksa kembali kolom kata sandi Anda.',
      });
      return;
    }

    setSavingPass(true);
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
      setSavingPass(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/masuk', { replace: true });
  };

  const initials = profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <CitizenLayout>
      {/* Header */}
      <section className="sk-pu-header">
        <div>
          <span className="sk-pu-eyebrow">AKUN PENGGUNA</span>
          <h1 className="sk-pu-title">Profil &amp; Pengaturan</h1>
          <p className="sk-pu-sub">
            Kelola data akun dan preferensi notifikasi.
          </p>
        </div>

        <button
          type="button"
          className="sk-pu-logout-btn"
          onClick={handleLogout}
        >
          <LogOut size={16} />
          <span>Keluar akun</span>
        </button>
      </section>

      {/* Profile Identity Summary Card */}
      <section className="sk-pu-summary-card">
        <div className="sk-pu-avatar-lg" aria-hidden="true">
          {initials || 'WG'}
        </div>
        <div className="sk-pu-summary-info">
          <div className="sk-pu-name-row">
            <h2>{profile.fullName || 'Warga SuaraKita'}</h2>
            <span className="sk-pu-verified-badge">
              <ShieldCheck size={14} />
              <span>Warga Terverifikasi</span>
            </span>
          </div>
          <p>{profile.email}</p>
          <span className="sk-pu-region-text">
            Wilayah: {profile.villageName ? `${profile.villageName}, ` : ''}
            {profile.districtName ? `Kec. ${profile.districtName}, ` : ''}Depok
          </span>
        </div>
      </section>

      <div className="sk-pu-grid">
        {/* Editable Profile Form */}
        <section className="sk-pu-card">
          <h2 className="sk-pu-card-title">Informasi Pribadi</h2>

          {profileFeedback && (
            <div
              className={`sk-pu-alert ${profileFeedback.type}`}
              role="alert"
            >
              {profileFeedback.type === 'error' ? (
                <AlertCircle size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
              <span>{profileFeedback.message}</span>
            </div>
          )}

          <form
            className="sk-pu-form"
            onSubmit={handleSaveProfile}
            noValidate
          >
            <div className="sk-pu-field">
              <label htmlFor="pu-name">Nama Lengkap</label>
              <input
                id="pu-name"
                type="text"
                className={profileErrors.fullName ? 'is-error' : ''}
                value={profile.fullName}
                onChange={(e) =>
                  handleProfileChange('fullName', e.target.value)
                }
              />
              {profileErrors.fullName && (
                <span className="sk-pu-error">{profileErrors.fullName}</span>
              )}
            </div>

            <div className="sk-pu-row-2">
              <div className="sk-pu-field">
                <label htmlFor="pu-email">Email</label>
                <input
                  id="pu-email"
                  type="email"
                  disabled
                  value={profile.email}
                />
              </div>

              <div className="sk-pu-field">
                <label htmlFor="pu-phone">No. Telepon</label>
                <input
                  id="pu-phone"
                  type="tel"
                  className={profileErrors.phone ? 'is-error' : ''}
                  value={profile.phone}
                  onChange={(e) =>
                    handleProfileChange('phone', e.target.value)
                  }
                />
                {profileErrors.phone && (
                  <span className="sk-pu-error">{profileErrors.phone}</span>
                )}
              </div>
            </div>

            <div className="sk-pu-row-2">
              <div className="sk-pu-field">
                <label htmlFor="pu-district">Kecamatan (Depok)</label>
                <input
                  id="pu-district"
                  type="text"
                  disabled
                  value={profile.districtName || '-'}
                />
              </div>

              <div className="sk-pu-field">
                <label htmlFor="pu-village">Kelurahan</label>
                <input
                  id="pu-village"
                  type="text"
                  disabled
                  value={profile.villageName || '-'}
                />
              </div>
            </div>

            <div className="sk-pu-card-actions">
              <button
                type="submit"
                className="sk-pu-primary-btn"
                disabled={savingProfile}
              >
                <Save size={16} />
                <span>{savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Notification Preferences + Password Change */}
        <div className="sk-pu-side-col">
          <section className="sk-pu-card">
            <h2 className="sk-pu-card-title">Preferensi Notifikasi</h2>

            <div className="sk-pu-pref-list">
              <label className="sk-pu-pref-item">
                <div>
                  <strong>Perubahan status laporan</strong>
                  <span>
                    Notifikasi ketika laporan diverifikasi, diproses, atau
                    selesai.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={notifPrefs.complaintStatus}
                  onChange={(e) =>
                    setNotifPrefs((prev) => ({
                      ...prev,
                      complaintStatus: e.target.checked,
                    }))
                  }
                />
              </label>

              <label className="sk-pu-pref-item">
                <div>
                  <strong>Informasi &amp; Berita terbaru</strong>
                  <span>Pengumuman pelayanan yang relevan.</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifPrefs.newsUpdates}
                  onChange={(e) =>
                    setNotifPrefs((prev) => ({
                      ...prev,
                      newsUpdates: e.target.checked,
                    }))
                  }
                />
              </label>
            </div>
          </section>

          <section className="sk-pu-card">
            <h2 className="sk-pu-card-title">Keamanan Akun</h2>
            <p className="sk-pu-card-sub">
              Perbarui kata sandi Anda secara berkala untuk menjaga keamanan
              akun.
            </p>

            {passFeedback && (
              <div
                className={`sk-pu-alert ${passFeedback.type}`}
                role="alert"
              >
                {passFeedback.type === 'error' ? (
                  <AlertCircle size={16} />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                <span>{passFeedback.message}</span>
              </div>
            )}

            <form
              className="sk-pu-form"
              onSubmit={handlePasswordChange}
              noValidate
            >
              {[
                {
                  key: 'current',
                  id: 'pu-pass-current',
                  label: 'Kata Sandi Saat Ini',
                  placeholder: 'Masukkan kata sandi saat ini',
                },
                {
                  key: 'next',
                  id: 'pu-pass-next',
                  label: 'Kata Sandi Baru',
                  placeholder: 'Minimal 8 karakter',
                },
                {
                  key: 'confirm',
                  id: 'pu-pass-confirm',
                  label: 'Konfirmasi Kata Sandi Baru',
                  placeholder: 'Ulangi kata sandi baru',
                },
              ].map((field) => (
                <div key={field.key} className="sk-pu-field">
                  <label htmlFor={field.id}>{field.label}</label>
                  <div className="sk-pu-pass-wrap">
                    <input
                      id={field.id}
                      type={showPass[field.key] ? 'text' : 'password'}
                      className={passErrors[field.key] ? 'is-error' : ''}
                      placeholder={field.placeholder}
                      value={passwords[field.key]}
                      onChange={(e) =>
                        setPasswords((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="sk-pu-eye-btn"
                      aria-label={`Toggle ${field.label}`}
                      onClick={() =>
                        setShowPass((prev) => ({
                          ...prev,
                          [field.key]: !prev[field.key],
                        }))
                      }
                    >
                      {showPass[field.key] ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                  {passErrors[field.key] && (
                    <span className="sk-pu-error">
                      {passErrors[field.key]}
                    </span>
                  )}
                </div>
              ))}

              <div className="sk-pu-card-actions">
                <button type="submit" className="sk-pu-outline-btn">
                  <Lock size={15} />
                  <span>Ubah Kata Sandi</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </CitizenLayout>
  );
}
