import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { DEPOK_DISTRICTS } from '../../data/depokRegions';
import { apiRequest, setAuthToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import './AuthForm.css';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [usingApiRegions, setUsingApiRegions] = useState(true);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    districtId: '',
    village: '',
    password: '',
    agreeTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest('/regions/districts')
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          setDistricts(
            res.data.map((d) => ({ id: d.district_id, name: d.nama }))
          );
          setUsingApiRegions(true);
        } else if (active) {
          setDistricts(DEPOK_DISTRICTS);
          setUsingApiRegions(false);
        }
      })
      .catch(() => {
        if (active) {
          setDistricts(DEPOK_DISTRICTS);
          setUsingApiRegions(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!form.districtId) {
      setVillages([]);
      return;
    }
    if (!usingApiRegions) {
      const found = DEPOK_DISTRICTS.find((d) => d.id === form.districtId);
      setVillages(
        found ? found.villages.map((name) => ({ id: name, name })) : []
      );
      return;
    }

    let active = true;
    apiRequest(`/regions/villages?district_id=${encodeURIComponent(form.districtId)}`)
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setVillages(
            res.data.map((v) => ({ id: v.village_id, name: v.nama }))
          );
        }
      })
      .catch(() => {
        if (active) setVillages([]);
      });
    return () => {
      active = false;
    };
  }, [form.districtId, usingApiRegions]);

  const villageOptions = useMemo(() => villages, [villages]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => {
      if (field === 'districtId') {
        return { ...prev, districtId: value, village: '' };
      }
      return { ...prev, [field]: value };
    });
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) {
      next.fullName = 'Nama lengkap wajib diisi.';
    }
    if (!form.email.trim()) {
      next.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Format email tidak valid.';
    }
    if (!form.phone.trim()) {
      next.phone = 'Nomor telepon wajib diisi.';
    } else if (!/^[0-9+\s-]{9,15}$/.test(form.phone.trim())) {
      next.phone = 'Nomor telepon tidak valid.';
    }
    if (!form.districtId) {
      next.districtId = 'Pilih kecamatan domisili di Depok.';
    }
    if (!form.village) {
      next.village = 'Pilih kelurahan domisili.';
    }
    if (!form.password) {
      next.password = 'Kata sandi wajib diisi.';
    } else if (form.password.length < 8) {
      next.password = 'Kata sandi minimal 8 karakter.';
    }
    if (!form.agreeTerms) {
      next.agreeTerms =
        'Anda harus menyetujui Syarat & Ketentuan serta Kebijakan Privasi.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!validate()) {
      setFeedback({
        type: 'error',
        message: 'Mohon lengkapi seluruh data pendaftaran dengan benar.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          nama: form.fullName.trim(),
          email: form.email.trim(),
          no_telepon: form.phone.trim(),
          password: form.password,
          village_id: form.village,
        },
      });
      if (res.data?.token) {
        setAuthToken(res.data.token);
      }
      if (res.data?.user) {
        setUser(res.data.user);
      }
      setFeedback({
        type: 'success',
        message: res.message || 'Registrasi berhasil! Mengalihkan...',
      });
      navigate(res.data?.redirectTo || '/warga/dashboard', { replace: true });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err.message ||
          'Gagal mendaftar. Pastikan server backend dan database aktif.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      leftTitle="Bergabung dengan SuaraKita."
      leftSubtitle="Buat akun sekarang dan mulai sampaikan aspirasi Anda untuk Kota Depok yang lebih baik."
    >
      <h1 className="sk-auth-heading">Buat Akun Baru</h1>
      <p className="sk-auth-subheading">
        Lengkapi data berikut untuk mendaftar di SuaraKita
      </p>

      {feedback && (
        <div
          className={`sk-alert ${
            feedback.type === 'error' ? 'sk-alert-error' : 'sk-alert-success'
          }`}
          role="alert"
        >
          {feedback.message}
        </div>
      )}

      <form className="sk-auth-form" onSubmit={handleSubmit} noValidate>
        <div className="sk-field">
          <label htmlFor="reg-name" className="sk-field-label">
            Nama Lengkap
          </label>
          <div className="sk-input-wrap">
            <span className="sk-input-icon">
              <User size={16} />
            </span>
            <input
              id="reg-name"
              type="text"
              className={`sk-input has-icon ${
                errors.fullName ? 'is-error' : ''
              }`}
              placeholder="Masukkan nama lengkap"
              value={form.fullName}
              onChange={(e) => handleFieldChange('fullName', e.target.value)}
            />
          </div>
          {errors.fullName && (
            <span className="sk-field-error">{errors.fullName}</span>
          )}
        </div>

        <div className="sk-form-row-2">
          <div className="sk-field">
            <label htmlFor="reg-email" className="sk-field-label">
              Email
            </label>
            <div className="sk-input-wrap">
              <span className="sk-input-icon">
                <Mail size={16} />
              </span>
              <input
                id="reg-email"
                type="email"
                className={`sk-input has-icon ${
                  errors.email ? 'is-error' : ''
                }`}
                placeholder="nama@email.com"
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
              />
            </div>
            {errors.email && (
              <span className="sk-field-error">{errors.email}</span>
            )}
          </div>

          <div className="sk-field">
            <label htmlFor="reg-phone" className="sk-field-label">
              Nomor Telepon
            </label>
            <div className="sk-input-wrap">
              <span className="sk-input-icon">
                <Phone size={16} />
              </span>
              <input
                id="reg-phone"
                type="tel"
                className={`sk-input has-icon ${
                  errors.phone ? 'is-error' : ''
                }`}
                placeholder="08xxxxxxxxxx"
                value={form.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
              />
            </div>
            {errors.phone && (
              <span className="sk-field-error">{errors.phone}</span>
            )}
          </div>
        </div>

        <div className="sk-form-row-2">
          <div className="sk-field">
            <label htmlFor="reg-district" className="sk-field-label">
              Kecamatan (Depok)
            </label>
            <select
              id="reg-district"
              className={`sk-select ${errors.districtId ? 'is-error' : ''}`}
              value={form.districtId}
              onChange={(e) => handleFieldChange('districtId', e.target.value)}
            >
              <option value="">Pilih Kecamatan</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {errors.districtId && (
              <span className="sk-field-error">{errors.districtId}</span>
            )}
          </div>

          <div className="sk-field">
            <label htmlFor="reg-village" className="sk-field-label">
              Kelurahan
            </label>
            <select
              id="reg-village"
              className={`sk-select ${errors.village ? 'is-error' : ''}`}
              value={form.village}
              disabled={!form.districtId}
              onChange={(e) => handleFieldChange('village', e.target.value)}
            >
              <option value="">
                {form.districtId
                  ? 'Pilih Kelurahan'
                  : 'Pilih Kecamatan dahulu'}
              </option>
              {villageOptions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            {errors.village && (
              <span className="sk-field-error">{errors.village}</span>
            )}
          </div>
        </div>

        <div className="sk-field">
          <label htmlFor="reg-password" className="sk-field-label">
            Kata Sandi
          </label>
          <div className="sk-input-wrap">
            <span className="sk-input-icon">
              <ShieldCheck size={16} />
            </span>
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              className={`sk-input has-icon has-toggle ${
                errors.password ? 'is-error' : ''
              }`}
              placeholder="Minimal 8 karakter"
              value={form.password}
              onChange={(e) => handleFieldChange('password', e.target.value)}
            />
            <button
              type="button"
              className="sk-eye-btn"
              aria-label={
                showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
              }
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <span className="sk-field-error">{errors.password}</span>
          )}
        </div>

        <div className="sk-field">
          <label className="sk-checkbox-label">
            <input
              type="checkbox"
              checked={form.agreeTerms}
              onChange={(e) =>
                handleFieldChange('agreeTerms', e.target.checked)
              }
            />
            <span>
              Saya setuju dengan Syarat &amp; Ketentuan serta Kebijakan Privasi
              SuaraKita.
            </span>
          </label>
          {errors.agreeTerms && (
            <span className="sk-field-error">{errors.agreeTerms}</span>
          )}
        </div>

        <button type="submit" className="sk-submit-btn" disabled={isLoading}>
          {isLoading ? 'Mendaftar...' : 'Daftar'}
        </button>
      </form>

      <p className="sk-auth-footer-text">
        Sudah punya akun?{' '}
        <Link to="/masuk" className="sk-text-link">
          Masuk di sini
        </Link>
      </p>
    </AuthLayout>
  );
}
