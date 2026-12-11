import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  SearchCheck,
  Newspaper,
  Bell,
  UserCog,
  Search,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './CitizenLayout.css';

const MAIN_MENU = [
  { to: '/warga/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/warga/buat-laporan', label: 'Buat Laporan', Icon: FilePlus2 },
  { to: '/warga/laporan-saya', label: 'Laporan Saya', Icon: ClipboardList },
  { to: '/warga/lacak-laporan', label: 'Lacak Laporan', Icon: SearchCheck },
  { to: '/warga/informasi-berita', label: 'Informasi & Berita', Icon: Newspaper },
];

const ACCOUNT_MENU = [
  { to: '/warga/notifikasi', label: 'Notifikasi', Icon: Bell },
  { to: '/warga/profil', label: 'Profil & Pengaturan', Icon: UserCog },
];

function getInitials(name) {
  if (!name) return 'WG';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CitizenLayout({ children, searchQuery = '', onSearchChange }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    setSidebarOpen(false);
    await logout();
    navigate('/masuk', { replace: true });
  };
  const displayUser = {
    initials: getInitials(user?.nama),
    name: user?.nama || 'Warga Depok',
    roleLabel: 'Warga',
  };

  const renderMenuItem = ({ to, label, Icon }) => (
    <NavLink
      key={to}
      to={to}
      className={({ isActive }) =>
        isActive ? 'sk-side-link active' : 'sk-side-link'
      }
      onClick={() => setSidebarOpen(false)}
    >
      <Icon size={18} />
      <span>{label}</span>
    </NavLink>
  );

  return (
    <div className="sk-dash-shell">
      {sidebarOpen && (
        <div
          className="sk-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sk-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="sk-sidebar-top">
          <Link to="/" className="sk-sidebar-brand">
            <span>SuaraKita</span>
          </Link>
          <button
            type="button"
            className="sk-sidebar-close"
            aria-label="Tutup navigasi"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sk-sidebar-nav" aria-label="Menu Warga">
          <div className="sk-sidebar-group">
            <span className="sk-sidebar-group-title">MENU UTAMA</span>
            {MAIN_MENU.map(renderMenuItem)}
          </div>

          <div className="sk-sidebar-group">
            <span className="sk-sidebar-group-title">AKUN</span>
            {ACCOUNT_MENU.map(renderMenuItem)}
          </div>

          <div className="sk-sidebar-group sk-sidebar-group-bottom">
            <button
              type="button"
              className="sk-side-link"
              onClick={handleLogout}
              style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <LogOut size={18} />
              <span>Keluar</span>
            </button>
          </div>
        </nav>
      </aside>

      <div className="sk-dash-main">
        <header className="sk-topbar">
          <div className="sk-topbar-left">
            <button
              type="button"
              className="sk-topbar-menu-btn"
              aria-label="Buka navigasi"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div className="sk-topbar-search">
              <Search size={16} className="sk-topbar-search-icon" />
              <input
                type="search"
                placeholder="Cari laporan, berita, atau bantuan..."
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                aria-label="Cari laporan, berita, atau bantuan"
              />
            </div>
          </div>

          <div className="sk-topbar-right">
            <Link
              to="/warga/notifikasi"
              className="sk-topbar-bell"
              aria-label="Notifikasi"
              title="Notifikasi"
            >
              <Bell size={18} />
              <span className="sk-topbar-bell-dot" aria-hidden="true" />
            </Link>

            <div className="sk-topbar-user">
              <div className="sk-user-avatar" aria-hidden="true">
                {displayUser.initials}
              </div>
              <div className="sk-user-meta">
                <span className="sk-user-name">{displayUser.name}</span>
                <span className="sk-user-role">{displayUser.roleLabel}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="sk-dash-content">{children}</main>
      </div>
    </div>
  );
}
