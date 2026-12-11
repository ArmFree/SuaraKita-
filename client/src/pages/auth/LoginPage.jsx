import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import { apiRequest, setAuthToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import './AuthForm.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Format email tidak valid.';
    }
    if (!password) {
      next.password = 'Kata sandi wajib diisi.';
    } else if (password.length < 8) {
      next.password = 'Kata sandi minimal 8 karakter.';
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
        message: 'Periksa kembali kolom yang masih belum sesuai.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      if (res.data?.token) {
        setAuthToken(res.data.token);
      }
      if (res.data?.user) {
        setUser(res.data.user);
      }
      setFeedback({
        type: 'success',
        message: res.message || 'Login berhasil. Mengalihkan ke dashboard...',
      });
      const target = res.data?.redirectTo || '/warga/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Email atau kata sandi salah.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      leftTitle="Satu Suara, Untuk Depok yang Lebih Baik."
      leftUnderlineWord="yang"
      leftSubtitle="Masuk ke akun SuaraKita untuk mengakses layanan sesuai peran Anda."
    >
      <h1 className="sk-auth-heading">Masuk ke SuaraKita</h1>
      <p className="sk-auth-subheading">
        Silahkan masuk menggunakan email dan kata sandi akun Anda.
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
          <label htmlFor="login-email" className="sk-field-label">
            Email
          </label>
          <div className="sk-input-wrap">
            <span className="sk-input-icon">
              <Mail size={16} />
            </span>
            <input
              id="login-email"
              type="email"
              className={`sk-input has-icon ${errors.email ? 'is-error' : ''}`}
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {errors.email && (
            <span className="sk-field-error">{errors.email}</span>
          )}
        </div>

        <div className="sk-field">
          <label htmlFor="login-password" className="sk-field-label">
            Kata Sandi
          </label>
          <div className="sk-input-wrap">
            <span className="sk-input-icon">
              <ShieldCheck size={16} />
            </span>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className={`sk-input has-icon has-toggle ${
                errors.password ? 'is-error' : ''
              }`}
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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

        <div className="sk-auth-options">
          <label className="sk-checkbox-label">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span>Ingat Saya</span>
          </label>
          <button
            type="button"
            className="sk-text-link"
            onClick={() =>
              setFeedback({
                type: 'success',
                message:
                  'Fitur pemulihan kata sandi akan tersedia setelah integrasi backend.',
              })
            }
          >
            Lupa Kata Sandi?
          </button>
        </div>

        <button type="submit" className="sk-submit-btn" disabled={isLoading}>
          {isLoading ? 'Memproses...' : 'Masuk'}
        </button>
      </form>

      <p className="sk-auth-footer-text">
        Belum punya akun Warga?{' '}
        <Link to="/daftar" className="sk-text-link">
          Daftar Sekarang
        </Link>
      </p>
    </AuthLayout>
  );
}
