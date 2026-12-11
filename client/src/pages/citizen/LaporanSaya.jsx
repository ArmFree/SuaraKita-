import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  MapPin,
  Calendar,
  Paperclip,
} from 'lucide-react';
import CitizenLayout from '../../components/layout/CitizenLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ComplaintChatPanel from '../../components/complaints/ComplaintChatPanel';
import { apiRequest, downloadProtectedFile } from '../../api/client';
import './LaporanSaya.css';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Semua status' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Diajukan', label: 'Menunggu Verifikasi' },
  { value: 'Diverifikasi', label: 'Diverifikasi' },
  { value: 'Diproses', label: 'Dalam Proses' },
  { value: 'Membutuhkan Informasi', label: 'Membutuhkan Informasi' },
  { value: 'Selesai', label: 'Selesai' },
  { value: 'Ditolak', label: 'Ditolak' },
];

const PAGE_SIZE = 5;

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function LaporanSaya() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(PAGE_SIZE),
    });
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());

    apiRequest(`/complaints?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setItems(res.data?.items || []);
        setTotal(res.data?.total || 0);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message ||
              'Gagal memuat daftar laporan. Pastikan Anda sudah login.'
          );
          setItems([]);
          setTotal(0);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentPage, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await apiRequest(`/complaints/${id}`);
      setSelectedComplaint(res.data);
    } catch (err) {
      setError(err.message || 'Gagal memuat detail laporan.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <CitizenLayout
      searchQuery={searchQuery}
      onSearchChange={(v) => {
        setSearchQuery(v);
        setCurrentPage(1);
      }}
    >
      <section className="sk-ls-header">
        <div>
          <span className="sk-ls-eyebrow">RIWAYAT LAPORAN</span>
          <h1 className="sk-ls-title">Laporan Saya</h1>
          <p className="sk-ls-sub">
            Semua laporan Anda akan tersimpan disini.
          </p>
        </div>

        <Link to="/warga/buat-laporan" className="sk-ls-cta">
          <Plus size={18} />
          <span>Buat laporan</span>
        </Link>
      </section>

      <section className="sk-ls-card">
        <div className="sk-ls-toolbar">
          <div className="sk-ls-search">
            <Search size={16} className="sk-ls-search-icon" />
            <input
              type="search"
              placeholder="Cari berdasarkan judul atau ID laporan"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Cari berdasarkan judul atau ID laporan"
            />
          </div>

          <select
            className="sk-ls-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter status laporan"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="sk-ls-empty" role="alert" style={{ color: '#b91c1c' }}>
            {error}
          </div>
        )}

        {!error && loading ? (
          <div className="sk-ls-empty">Memuat daftar laporan...</div>
        ) : !error && items.length === 0 ? (
          <div className="sk-ls-empty">
            Belum ada laporan yang sesuai dengan filter Anda.
          </div>
        ) : !error ? (
          <>
            <div className="sk-ls-table-wrap">
              <table className="sk-ls-table">
                <thead>
                  <tr>
                    <th>LAPORAN</th>
                    <th>KATEGORI</th>
                    <th>TANGGAL</th>
                    <th>STATUS</th>
                    <th>UPDATE TERAKHIR</th>
                    <th className="sk-th-action">AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.laporan_id}>
                      <td>
                        <div className="sk-ls-report-cell">
                          <span className="sk-ls-report-title">
                            {item.judul}
                          </span>
                          <span className="sk-ls-report-id">
                            #{item.ticket_number}
                          </span>
                        </div>
                      </td>
                      <td>{item.category_name}</td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td>{formatDate(item.updated_at)}</td>
                      <td className="sk-td-action">
                        <button
                          type="button"
                          className="sk-ls-detail-btn"
                          disabled={detailLoading}
                          onClick={() => openDetail(item.laporan_id)}
                        >
                          <Eye size={14} />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sk-ls-pagination">
              <span className="sk-ls-page-info">
                Menampilkan {items.length} dari {total} laporan
              </span>
              <div className="sk-ls-page-controls">
                <button
                  type="button"
                  className="sk-ls-page-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} />
                  <span>Sebelumnya</span>
                </button>
                <span className="sk-ls-page-num active">{currentPage}</span>
                <button
                  type="button"
                  className="sk-ls-page-btn"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  <span>Berikutnya</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </section>

      {selectedComplaint && (
        <div
          className="sk-ls-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedComplaint(null)}
        >
          <div className="sk-ls-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-ls-modal-head">
              <div>
                <span className="sk-ls-modal-ticket">
                  #{selectedComplaint.ticket_number}
                </span>
                <h2 className="sk-ls-modal-title">{selectedComplaint.judul}</h2>
              </div>
              <button
                type="button"
                className="sk-ls-modal-close"
                aria-label="Tutup detail"
                onClick={() => setSelectedComplaint(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="sk-ls-modal-badges">
              <StatusBadge status={selectedComplaint.status} />
              <span className="sk-ls-cat-pill">
                {selectedComplaint.category_name}
              </span>
            </div>

            <div className="sk-ls-modal-meta">
              <span>
                <MapPin size={15} />
                {selectedComplaint.village_name}, Kec.{' '}
                {selectedComplaint.district_name}
                {selectedComplaint.lokasi ? ` (${selectedComplaint.lokasi})` : ''}
              </span>
              <span>
                <Calendar size={15} />
                Diajukan: {formatDate(selectedComplaint.created_at)}
              </span>
            </div>

            <div className="sk-ls-modal-desc">
              <h3>Uraian Pengaduan</h3>
              <p>{selectedComplaint.deskripsi}</p>
            </div>

            {selectedComplaint.attachments?.length > 0 && (
              <div style={{ marginBottom: '14px' }}>
                <strong style={{ fontSize: '0.8125rem' }}>Lampiran:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                  {selectedComplaint.attachments.map((att) => (
                    <button
                      key={att.lampiran_id}
                      type="button"
                      onClick={() =>
                        downloadProtectedFile(
                          `/attachments/${att.lampiran_id}`,
                          att.file_name
                        )
                      }
                      className="sk-ls-cat-pill"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        cursor: 'pointer',
                      }}
                    >
                      <Paperclip size={13} />
                      <span>{att.file_name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedComplaint.status !== 'Draft' && (
              <div style={{ marginBottom: '16px' }}>
                <ComplaintChatPanel
                  laporanId={selectedComplaint.laporan_id}
                  currentUserId={selectedComplaint.user_id}
                  currentUserRole="warga"
                />
              </div>
            )}

            <div className="sk-ls-modal-foot">
              <span className="sk-ls-updated">
                Update terakhir: {formatDate(selectedComplaint.updated_at)}
              </span>
              <Link
                to={`/warga/lacak-laporan?ticket=${selectedComplaint.ticket_number}`}
                className="sk-ls-track-link"
              >
                Lacak Progres
              </Link>
            </div>
          </div>
        </div>
      )}
    </CitizenLayout>
  );
}
