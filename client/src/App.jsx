import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/public/LandingPage';
import LacakLaporanPublic from './pages/public/LacakLaporanPublic';
import BeritaPublic from './pages/public/BeritaPublic';
import BeritaDetailPublic from './pages/public/BeritaDetailPublic';
import CaraKerjaPublic from './pages/public/CaraKerjaPublic';
import KontakDaruratPublic from './pages/public/KontakDaruratPublic';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardUser from './pages/citizen/DashboardUser';
import BuatLaporan from './pages/citizen/BuatLaporan';
import LaporanSaya from './pages/citizen/LaporanSaya';
import LacakLaporanUser from './pages/citizen/LacakLaporanUser';
import InformasiBeritaUser from './pages/citizen/InformasiBeritaUser';
import NotifikasiUser from './pages/citizen/NotifikasiUser';
import ProfilUser from './pages/citizen/ProfilUser';
import { AuthProvider } from './context/AuthContext';
import { AdminRoleProvider } from './context/AdminRoleContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardAdmin from './pages/admin/DashboardAdmin';
import KelolaLaporan from './pages/admin/KelolaLaporan';
import VerifikasiLaporan from './pages/admin/VerifikasiLaporan';
import KelolaPetugas from './pages/admin/KelolaPetugas';
import InformasiBeritaAdmin from './pages/admin/InformasiBeritaAdmin';
import ModerasiFeed from './pages/admin/ModerasiFeed';
import StatistikAdmin from './pages/admin/StatistikAdmin';
import KelolaKategori from './pages/admin/KelolaKategori';
import KelolaKontakDarurat from './pages/admin/KelolaKontakDarurat';
import NotifikasiAdmin from './pages/admin/NotifikasiAdmin';
import ProfilAdmin from './pages/admin/ProfilAdmin';

export default function App() {
  return (
    <AuthProvider>
      <AdminRoleProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/lacak-laporan" element={<LacakLaporanPublic />} />
            <Route path="/berita" element={<BeritaPublic />} />
            <Route path="/berita/:id" element={<BeritaDetailPublic />} />
            <Route path="/cara-kerja" element={<CaraKerjaPublic />} />
            <Route path="/kontak-darurat" element={<KontakDaruratPublic />} />
            <Route path="/masuk" element={<LoginPage />} />
            <Route path="/daftar" element={<RegisterPage />} />

            {/* Citizen (Warga) Routes */}
            <Route
              path="/warga/dashboard"
              element={
                <ProtectedRoute allowedRoles={['warga']}>
                  <DashboardUser />
                </ProtectedRoute>
              }
            />
            <Route
              path="/warga/buat-laporan"
              element={
                <ProtectedRoute allowedRoles={['warga']}>
                  <BuatLaporan />
                </ProtectedRoute>
              }
            />
            <Route
              path="/warga/laporan-saya"
              element={
                <ProtectedRoute allowedRoles={['warga']}>
                  <LaporanSaya />
                </ProtectedRoute>
              }
            />
            <Route
              path="/warga/lacak-laporan"
              element={
                <ProtectedRoute allowedRoles={['warga']}>
                  <LacakLaporanUser />
                </ProtectedRoute>
              }
            />
            <Route
              path="/warga/informasi-berita"
              element={
                <ProtectedRoute allowedRoles={['warga']}>
                  <InformasiBeritaUser />
                </ProtectedRoute>
              }
            />
            <Route
              path="/warga/berita"
              element={<Navigate to="/warga/informasi-berita" replace />}
            />
            <Route
              path="/warga/notifikasi"
              element={
                <ProtectedRoute allowedRoles={['warga']}>
                  <NotifikasiUser />
                </ProtectedRoute>
              }
            />
            <Route
              path="/warga/profil"
              element={
                <ProtectedRoute allowedRoles={['warga']}>
                  <ProfilUser />
                </ProtectedRoute>
              }
            />

            {/* Admin / Petugas Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin', 'petugas']}>
                  <DashboardAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/kelola-laporan"
              element={
                <ProtectedRoute allowedRoles={['admin', 'petugas']}>
                  <KelolaLaporan />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/kelola-laporan/:id"
              element={
                <ProtectedRoute allowedRoles={['admin', 'petugas']}>
                  <VerifikasiLaporan />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/kelola-petugas"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <KelolaPetugas />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/informasi-berita"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <InformasiBeritaAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/moderasi-feed"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ModerasiFeed />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/statistik"
              element={
                <ProtectedRoute allowedRoles={['admin', 'petugas']}>
                  <StatistikAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/kategori"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <KelolaKategori />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/kontak-darurat"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <KelolaKontakDarurat />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/notifikasi"
              element={
                <ProtectedRoute allowedRoles={['admin', 'petugas']}>
                  <NotifikasiAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/profil"
              element={
                <ProtectedRoute allowedRoles={['admin', 'petugas']}>
                  <ProfilAdmin />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AdminRoleProvider>
    </AuthProvider>
  );
}
