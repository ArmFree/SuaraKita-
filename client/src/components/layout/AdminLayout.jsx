import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  UserCheck,
  Newspaper,
  MessageSquareQuote,
  BarChart3,
  Tags,
  PhoneCall,
  Bell,
  UserCog,
  Search,
  Menu,
  X,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { useAdminRole } from '../../context/AdminRoleContext';
import { useAuth } from '../../context/AuthContext';
import './AdminLayout.css';

const OPERASIONAL_MENU = [
  {
    to: '/admin/dashboard',
    label: 'Dashboard',
    Icon: LayoutDashboard,
    roles: ['admin', 'petugas'],
  },
  {
    to: '/admin/kelola-laporan',
    label: 'Kelola Laporan',
    Icon: ClipboardList,
    roles: ['admin', 'petugas'],
  },
  {
    to: '/admin/kelola-petugas',
    label: 'Kelola Petugas',
    Icon: UserCheck,
    roles: ['admin'],
  },
  {
    to: '/admin/informasi-berita',
    label: 'Informasi & Berita',
    Icon: Newspaper,
    roles: ['admin'],
  },
  {
    to: '/admin/moderasi-feed',
    label: 'Moderasi Feed',
    Icon: MessageSquareQuote,
    roles: ['admin'],
  },
  {
    to: '/admin/statistik',
    label: 'Statistik & Laporan',
    Icon: BarChart3,
    roles: ['admin', 'petugas'],
  },
  {
    to: '/admin/kategori',
    label: 'Kelola Kategori',
    Icon: Tags,
    roles: ['admin'],
  },
  {
    to: '/admin/kontak-darurat',
    label: 'Kontak Darurat',
    Icon: PhoneCall,
    roles: ['admin'],
  },
];

const AKUN_MENU = [
  {
    to: '/admin/notifikasi',
    label: 'Notifikasi',
    Icon: Bell,
    roles: ['admin', 'petugas'],
  },
  {
    to: '/admin/profil',
    label: 'Profil & Pengaturan',
    Icon: UserCog,
    roles: ['admin', 'petugas'],
  },
];

export default function AdminLayout({
  children,
  searchQuery = '',
  onSearchChange,
  adminOnly = false,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { role, activeUser } = useAdminRole();

  const handleLogout = async () => {
    await logout();
    navigate('/masuk', { replace: true });
  };

  const visibleOperational = OPERASIONAL_MENU.filter((item) =>
    item.roles.includes(role)
  );
  const visibleAccount = AKUN_MENU.filter((item) => item.roles.includes(role));

  const isRestricted = adminOnly && role !== 'admin';

  return (
    <div className="sk-admin-shell">
      {sidebarOpen && (
        <div
          className="sk-admin-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sk-admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="sk-admin-sidebar-top">
          <Link to="/" className="sk-admin-brand">
            <span>SuaraKita</span>
          </Link>
          <button
            type="button"
            className="sk-admin-close"
            aria-label="Tutup navigasi"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sk-admin-nav" aria-label="Menu Admin & Petugas">
          <div className="sk-admin-group">
            <span className="sk-admin-group-title">OPERASIONAL</span>
            {visibleOperational.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  isActive ? 'sk-admin-link active' : 'sk-admin-link'
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          <div className="sk-admin-group">
            <span className="sk-admin-group-title">AKUN</span>
            {visibleAccount.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  isActive ? 'sk-admin-link active' : 'sk-admin-link'
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          <div className="sk-admin-group sk-admin-group-bottom">
            <button
              type="button"
              className="sk-admin-link"
              onClick={handleLogout}
              style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <LogOut size={18} />
              <span>Keluar</span>
            </button>
          </div>
        </nav>
      </aside>

      <div className="sk-admin-main">
        <header className="sk-admin-topbar">
          <div className="sk-admin-topbar-left">
            <button
              type="button"
              className="sk-admin-menu-btn"
              aria-label="Buka navigasi"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div className="sk-admin-search">
              <Search size={16} className="sk-admin-search-icon" />
              <input
                type="search"
                placeholder="Cari laporan, berita, atau bantuan..."
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                aria-label="Cari laporan, berita, atau bantuan"
              />
            </div>
          </div>

          <div className="sk-admin-topbar-right">
            <Link
              to="/admin/notifikasi"
              className="sk-admin-bell"
              aria-label="Notifikasi"
              title="Notifikasi"
            >
              <Bell size={18} />
              <span className="sk-admin-bell-dot" aria-hidden="true" />
            </Link>

            <div className="sk-admin-user">
              <div className="sk-admin-avatar" aria-hidden="true">
                {activeUser.initials}
              </div>
              <div className="sk-admin-user-meta">
                <span className="sk-admin-user-name">{activeUser.name}</span>
                <span className="sk-admin-user-role">
                  {activeUser.roleLabel}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="sk-admin-content">
          {isRestricted ? (
            <div className="sk-admin-restricted" role="alert">
              <ShieldAlert size={28} />
              <h2>Akses Dibatasi untuk Peran Petugas</h2>
              <p>
                Halaman ini hanya tersedia untuk peran <strong>Admin</strong>.
                Petugas hanya dapat mengakses Dashboard, Kelola Laporan yang
                ditugaskan, Notifikasi, dan Profil.
              </p>
              <Link to="/admin/kelola-laporan" className="sk-admin-restricted-btn">
                Kembali ke Kelola Laporan
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
