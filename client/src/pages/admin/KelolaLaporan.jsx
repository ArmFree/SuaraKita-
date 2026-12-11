import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { useAdminRole } from '../../context/AdminRoleContext';
import { apiRequest, downloadProtectedFile } from '../../api/client';
import './AdminShared.css';

const OFFICIAL_STATUSES = [
  'Diajukan',
  'Diverifikasi',
  'Diproses',
  'Membutuhkan Informasi',
  'Selesai',
  'Ditolak',
];

const PAGE_SIZE = 10;

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function KelolaLaporan() {
  const { role, activeUser } = useAdminRole();
  const [complaints, setComplaints] = useState([]);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(currentPage));
      params.set('limit', String(PAGE_SIZE));
      if (statusFilter !== 'ALL') {
        params.set('status', statusFilter);
      }
      if (searchQuery.trim()) {
        params.set('q', searchQuery.trim());
      }
      const res = await apiRequest(`/complaints?${params.toString()}`);
      setComplaints(res.data?.items || []);
      setTotal(Number(res.data?.total || 0));
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar laporan.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, searchQuery]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleExportCsv = async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') {
      params.set('status', statusFilter);
    }
    try {
      await downloadProtectedFile(
        `/admin/export/csv?${params.toString()}`,
        'laporan-suarakita.csv'
      );
    } catch (err) {
      setError(err.message || 'Gagal mengekspor CSV.');
    }
  };

  return (
    <AdminLayout
      searchQuery={searchQuery}
      onSearchChange={(val) => {
        setSearchQuery(val);
        setCurrentPage(1);
      }}
    >
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">MANAJEMEN PENGADUAN</span>
          <h1 className="sk-adm-title">Kelola Laporan</h1>
          <p className="sk-adm-sub">
            {role === 'petugas'
              ? `Menampilkan laporan yang ditugaskan kepada Anda (${activeUser.regionLabel}).`
              : `Verifikasi, filter, tugaskan petugas, dan perbarui status laporan (${activeUser.regionLabel}).`}
          </p>
        </div>

        <div className="sk-adm-header-actions">
          <button
            type="button"
            className="sk-adm-btn-outline"
            onClick={handleExportCsv}
          >
            <Download size={15} />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </section>

      {error && (
        <div className="sk-adm-alert error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="sk-adm-card">
        <div className="sk-adm-toolbar">
          <div className="sk-adm-tabs" role="tablist" aria-label="Filter status">
            <button
              type="button"
              className={`sk-adm-tab ${statusFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => {
                setStatusFilter('ALL');
                setCurrentPage(1);
              }}
            >
              Semua
            </button>
            {OFFICIAL_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                className={`sk-adm-tab ${statusFilter === st ? 'active' : ''}`}
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="sk-adm-search">
            <Search size={15} className="sk-adm-search-icon" />
            <input
              type="search"
              placeholder="Cari ID, judul, atau lokasi"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        {loading ? (
          <div className="sk-adm-empty">Memuat daftar laporan...</div>
        ) : complaints.length === 0 ? (
          <div className="sk-adm-empty">
            Tidak ada laporan yang cocok dengan filter atau penugasan Anda.
          </div>
        ) : (
          <>
            <div className="sk-adm-table-wrap">
              <table className="sk-adm-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>LAPORAN</th>
                    <th>PELAPOR</th>
                    <th>KATEGORI</th>
                    <th>TANGGAL</th>
                    <th>STATUS</th>
                    <th className="sk-adm-th-right">AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((item) => (
                    <tr key={item.laporan_id}>
                      <td style={{ fontWeight: 700, color: 'var(--color-navy-900)' }}>
                        #{item.ticket_number}
                      </td>
                      <td>
                        <strong style={{ display: 'block', color: 'var(--color-navy-900)' }}>
                          {item.judul}
                        </strong>
                        <span style={{ fontSize: '0.75rem' }}>
                          {item.lokasi} ({item.village_name}, Kec. {item.district_name})
                        </span>
                      </td>
                      <td>{item.reporter_name}</td>
                      <td>{item.category_name}</td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="sk-adm-td-right">
                        <Link
                          to={`/admin/kelola-laporan/${item.laporan_id}`}
                          className="sk-adm-btn-outline"
                        >
                          {item.status === 'Diajukan' ? 'Verifikasi' : 'Detail'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '16px',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                Menampilkan {complaints.length} dari {total} laporan
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="sk-adm-btn-outline"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  className="sk-adm-btn-outline"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  <span>Berikutnya</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </AdminLayout>
  );
}
