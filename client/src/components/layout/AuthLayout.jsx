import { Link } from 'react-router-dom';
import { Megaphone, ArrowLeft } from 'lucide-react';
import authBg from '../../assets/auth-bg.svg';
import './AuthLayout.css';

export default function AuthLayout({
  leftTitle,
  leftUnderlineWord,
  leftSubtitle,
  children,
}) {
  const renderTitle = () => {
    if (!leftUnderlineWord || !leftTitle.includes(leftUnderlineWord)) {
      return leftTitle;
    }
    const parts = leftTitle.split(leftUnderlineWord);
    return (
      <>
        {parts[0]}
        <span className="sk-auth-underline">{leftUnderlineWord}</span>
        {parts.slice(1).join(leftUnderlineWord)}
      </>
    );
  };

  return (
    <div className="sk-auth-page">
      <div className="sk-auth-shell">
        <div className="sk-auth-card">
          <aside className="sk-auth-visual">
            <img
              src={authBg}
              alt=""
              aria-hidden="true"
              className="sk-auth-visual-bg"
            />
            <div className="sk-auth-visual-overlay" />
            <div className="sk-auth-visual-content">
              <div className="sk-auth-brand">
                <span className="sk-auth-brand-icon">
                  <Megaphone size={18} />
                </span>
                <span>SuaraKita</span>
              </div>
              <h2 className="sk-auth-hero-title">{renderTitle()}</h2>
              <p className="sk-auth-hero-sub">{leftSubtitle}</p>
            </div>
          </aside>

          <section className="sk-auth-form-panel">{children}</section>
        </div>

        <div className="sk-auth-back-row">
          <Link to="/" className="sk-auth-back-link">
            <ArrowLeft size={14} />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
