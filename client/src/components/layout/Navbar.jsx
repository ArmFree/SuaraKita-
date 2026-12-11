import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import './Navbar.css';

const NAV_LINKS = [
  { to: '/', label: 'Beranda', end: true, sectionId: 'beranda' },
  { to: '/#berita', label: 'Informasi & Berita', sectionId: 'berita' },
  { to: '/#cara-kerja', label: 'Cara Kerja', sectionId: 'cara-kerja' },
  { to: '/lacak-laporan', label: 'Lacak Laporan' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleNavClick = (e, item) => {
    setMenuOpen(false);
    if (!item.sectionId) return;

    if (location.pathname === '/') {
      e.preventDefault();
      if (item.sectionId === 'beranda') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.getElementById(item.sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    } else if (item.to !== '/') {
      e.preventDefault();
      navigate(item.to);
    }
  };

  const handleLogoClick = (e) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isLinkActive = (item, routerActive) => {
    if (item.sectionId === 'beranda') {
      return location.pathname === '/' && !location.hash;
    }
    if (item.sectionId) {
      return location.pathname === '/' && location.hash === `#${item.sectionId}`;
    }
    return routerActive;
  };

  return (
    <header className="sk-navbar-wrapper">
      <nav className="sk-navbar container" aria-label="Navigasi Utama">
        <Link to="/" className="sk-brand" onClick={handleLogoClick}>
          SuaraKita
        </Link>

        <ul className="sk-nav-links">
          {NAV_LINKS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={(e) => handleNavClick(e, item)}
                className={({ isActive }) =>
                  isLinkActive(item, isActive)
                    ? 'sk-nav-link active'
                    : 'sk-nav-link'
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="sk-nav-actions">
          <Link to="/masuk" className="sk-btn-outline">
            Masuk
          </Link>
          <Link to="/daftar" className="sk-btn-primary">
            Daftar
          </Link>
        </div>

        <button
          type="button"
          className="sk-mobile-toggle"
          aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {menuOpen && (
        <div className="sk-mobile-menu">
          <ul>
            {NAV_LINKS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isLinkActive(item, isActive)
                      ? 'sk-mobile-link active'
                      : 'sk-mobile-link'
                  }
                  onClick={(e) => handleNavClick(e, item)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="sk-mobile-actions">
            <Link
              to="/masuk"
              className="sk-btn-outline"
              onClick={() => setMenuOpen(false)}
            >
              Masuk
            </Link>
            <Link
              to="/daftar"
              className="sk-btn-primary"
              onClick={() => setMenuOpen(false)}
            >
              Daftar
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
