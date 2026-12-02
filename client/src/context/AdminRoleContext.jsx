import { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';

const AdminRoleContext = createContext(null);

function getInitials(name) {
  if (!name) return 'SK';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRoleLabel(user) {
  if (!user) return 'Petugas';
  if (user.role === 'admin') {
    if (user.adminScope === 'kelurahan' && user.villageName) {
      return `Admin Kel. ${user.villageName}`;
    }
    if (user.adminScope === 'kecamatan' && user.districtName) {
      return `Admin Kec. ${user.districtName}`;
    }
    return 'Admin Kota Depok';
  }
  return user.jabatan || 'Petugas Lapangan';
}

function formatRegionLabel(user) {
  if (!user) return 'Kota Depok';
  if (user.role === 'admin' && user.adminScope === 'kota') {
    return 'Kota Depok (Seluruh Wilayah)';
  }
  if (user.villageName && user.districtName) {
    return `Kel. ${user.villageName}, Kec. ${user.districtName}`;
  }
  if (user.districtName) {
    return `Kec. ${user.districtName}, Kota Depok`;
  }
  return 'Kota Depok';
}

export function AdminRoleProvider({ children }) {
  const { user } = useAuth();
  const role = user?.role === 'petugas' ? 'petugas' : 'admin';

  const activeUser = user
    ? {
        userId: user.userId,
        role: user.role,
        initials: getInitials(user.nama),
        name: user.nama,
        roleLabel: formatRoleLabel(user),
        adminScope: user.adminScope || null,
        districtId: user.districtId || null,
        villageId: user.villageId || null,
        districtName: user.districtName || '',
        village: user.villageName || '',
        regionLabel: formatRegionLabel(user),
        email: user.email || '',
        phone: user.noTelepon || '',
        jabatan: user.jabatan || (user.role === 'admin' ? 'Administrator' : 'Petugas Lapangan'),
      }
    : {
        userId: null,
        role: 'admin',
        initials: 'SK',
        name: 'Pengguna',
        roleLabel: 'Memuat...',
        adminScope: null,
        districtId: null,
        villageId: null,
        districtName: '',
        village: '',
        regionLabel: 'Kota Depok',
        email: '',
        phone: '',
        jabatan: '',
      };

  return (
    <AdminRoleContext.Provider value={{ role, activeUser }}>
      {children}
    </AdminRoleContext.Provider>
  );
}

export function useAdminRole() {
  const ctx = useContext(AdminRoleContext);
  if (!ctx) {
    throw new Error('useAdminRole must be used within an AdminRoleProvider');
  }
  return ctx;
}
