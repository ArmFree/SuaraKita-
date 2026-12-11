import { useState, useEffect, useCallback } from 'react';
import { Download, FileText, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { apiRequest, downloadProtectedFile } from '../../api/client';
import './AdminShared.css';

export default function StatistikAdmin() {
  const [filters, setFilters] = useState({
    start_date: '',
    end_date: '',
    status: 'ALL',
    kategori_id: '',
    district_id: '',
    village_id: '',
  });
  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiRequest('/categories'), apiRequest('/regions/districts')])
      .then(([catRes, distRes]) => {
        setCategories(catRes.data || []);
        setDistricts(distRes.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!filters.district_id) {
      setVillages([]);
      return;
    }
    apiRequest(
      `/regions/villages?district_id=${encodeURIComponent(filters.district_id)}`
    )
      .then((res) => setVillages(res.data || []))
      .catch(() => setVillages([]));
  }, [filters.district_id]);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.start_date) params.set('start_date', filters.start_date);
    if (filters.end_date) params.set('end_date', filters.end_date);
    if (filters.status !== 'ALL') params.set('status', filters.status);
    if (filters.kategori_id) params.set('kategori_id', filters.kategori_id);
    if (filters.district_id) params.set('district_id', filters.district_id);
    if (filters.village_id) params.set('village_id', filters.village_id);
    return params.toString();
  }, [filters]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    apiRequest(`/admin/statistics?${buildQueryString()}`)
      .then((res) => {
        if (active) setStats(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Gagal memuat statistik pengaduan.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildQueryString]);

  const summary = stats?.summary || {
    total: 0,
    pending_verification: 0,
    in_progress: 0,
    completed: 0,
    rejected: 0,
    avg_resolution_hours: 0,
    completion_rate: 0,
  };
  const categoryBreakdown = stats?.categoryBreakdown || [];

  const handleExport = async (type) => {
    const qs = buildQueryString();
    const path = `/admin/export/${type}${qs ? `?${qs}` : ''}`;
    try {
      await downloadProtectedFile(path, `statistik-suarakita.${type}`);
    } catch (err) {
      setError(err.message || `Gagal mengekspor ${type.toUpperCase()}.`);
    }
  };

  return (
    <AdminLayout>
      <section className="sk-adm-header">
        <div>
          <span className="sk-adm-eyebrow">ANALITIK PELAYANAN</span>
          <h1 className="sk-adm-title">Statistik &amp; Laporan</h1>
          <p className="sk-adm-sub">
            Analisis volume, kategori, status, dan ekspor laporan terfilter.
          </p>
        </div>

        <div className="sk-adm-header-actions">
          <button
            type="button"
            className="sk-adm-btn-outline"
            onClick={() => handleExport('csv')}
          >
            <Download size={15} />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            className="sk-adm-btn-primary"
            onClick={() => handleExport('pdf')}
          >
            <FileText size={15} />
            <span>Ekspor PDF</span>
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="sk-adm-card">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
          }}
        >
          <div className="sk-adm-field">
            <label>Dari Tanggal</label>
            <input
              type="date"
              className="sk-adm-input"
              value={filters.start_date}
              onChange={(e) =>
                setFilters({ ...filters, start_date: e.target.value })
              }
            />
          </div>
          <div className="sk-adm-field">
            <label>Sampai Tanggal</label>
            <input
              type="date"
              className="sk-adm-input"
              value={filters.end_date}
              onChange={(e) =>
                setFilters({ ...filters, end_date: e.target.value })
              }
            />
          </div>
          <div className="sk-adm-field">
            <label>Status</label>
            <select
              className="sk-adm-select"
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="ALL">Semua Status</option>
              <option value="Diajukan">Diajukan</option>
              <option value="Diverifikasi">Diverifikasi</option>
              <option value="Diproses">Diproses</option>
              <option value="Membutuhkan Informasi">Membutuhkan Informasi</option>
              <option value="Selesai">Selesai</option>
              <option value="Ditolak">Ditolak</option>
            </select>
          </div>
          <div className="sk-adm-field">
            <label>Kategori</label>
            <select
              className="sk-adm-select"
              value={filters.kategori_id}
              onChange={(e) =>
                setFilters({ ...filters, kategori_id: e.target.value })
              }
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.kategori_id} value={c.kategori_id}>
                  {c.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="sk-adm-field">
            <label>Kecamatan</label>
            <select
              className="sk-adm-select"
              value={filters.district_id}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  district_id: e.target.value,
                  village_id: '',
                })
              }
            >
              <option value="">Semua Kecamatan</option>
              {districts.map((d) => (
                <option key={d.district_id} value={d.district_id}>
                  {d.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="sk-adm-field">
            <label>Kelurahan</label>
            <select
              className="sk-adm-select"
              value={filters.village_id}
              disabled={!filters.district_id}
              onChange={(e) =>
                setFilters({ ...filters, village_id: e.target.value })
              }
            >
              <option value="">Semua Kelurahan</option>
              {villages.map((v) => (
                <option key={v.village_id} value={v.village_id}>
                  {v.nama}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div className="sk-adm-alert error" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <section className="sk-da-kpi-grid" style={{ marginBottom: '20px' }}>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">
              {loading ? '—' : summary.total}
            </strong>
            <span className="sk-da-kpi-label">Total laporan</span>
          </div>
        </article>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">
              {loading ? '—' : summary.pending_verification}
            </strong>
            <span className="sk-da-kpi-label">Menunggu verifikasi</span>
          </div>
        </article>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">
              {loading ? '—' : `${summary.avg_resolution_hours} Jam`}
            </strong>
            <span className="sk-da-kpi-label">Rata-rata penyelesaian</span>
          </div>
        </article>
        <article className="sk-da-kpi-card">
          <div className="sk-da-kpi-meta">
            <strong className="sk-da-kpi-value">
              {loading ? '—' : `${summary.completion_rate}%`}
            </strong>
            <span className="sk-da-kpi-label">Tingkat penyelesaian</span>
          </div>
        </article>
      </section>

      <section className="sk-adm-card">
        <h2
          style={{
            fontSize: '1rem',
            fontWeight: 800,
            color: 'var(--color-navy-900)',
            marginBottom: '16px',
          }}
        >
          Distribusi per Kategori
        </h2>

        {loading ? (
          <div className="sk-adm-empty">Memuat statistik kategori...</div>
        ) : categoryBreakdown.length === 0 ? (
          <div className="sk-adm-empty">
            Belum ada data pengaduan pada filter yang dipilih.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {categoryBreakdown.map((cat) => {
              const pct =
                summary.total > 0
                  ? Math.round((cat.total / summary.total) * 100)
                  : 0;
              return (
                <div key={cat.category_name}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.875rem',
                      marginBottom: '6px',
                    }}
                  >
                    <strong style={{ color: 'var(--color-navy-900)' }}>
                      {cat.category_name}
                    </strong>
                    <span style={{ color: 'var(--color-text-muted)' }}>
                      {cat.total} laporan ({pct}%)
                    </span>
                  </div>
                  <div
                    style={{
                      height: '10px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--color-bg-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        backgroundColor: 'var(--color-blue-600)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
