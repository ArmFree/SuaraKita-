import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  LoaderCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { apiRequest } from '../../api/client';
import './DashboardAdmin.css';

function getStartDateForPeriod(period) {
  const now = new Date();
  if (period === 'minggu') {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  }
  if (period === 'bulan') {
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    return d.toISOString().slice(0, 10);
  }
  return '';
}

function formatTimeAgo(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DashboardAdmin() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('bulan');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const startDate = getStartDateForPeriod(periodFilter);
    const params = new URLSearchParams();
    if (startDate) params.set('start_date', startDate);

    apiRequest(`/admin/dashboard?${params.toString()}`)
      .then((res) => {
        if (active) setDashboardData(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message ||
              'Gagal memuat data dashboard. Pastikan Anda sudah login.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [periodFilter]);

  const summary = dashboardData?.summary || {
    total: 0,
    pending_verification: 0,
    verified: 0,
    in_progress: 0,
    needs_info: 0,
    completed: 0,
    rejected: 0,
  };

  const trend = dashboardData?.trend || [];
  const actionQueue = dashboardData?.actionQueue || [];

  const kpiCards = [
    {
      id: 'total',
      label: 'Total laporan',
      value: summary.total,
      Icon: FileText,
      tone: 'blue',
    },
    {
      id: 'pending',
      label: 'Menunggu verifikasi',
      value: summary.pending_verification,
      Icon: Clock,
      tone: 'amber',
    },
    {
      id: 'progress',
      label: 'Dalam Proses',
      value: summary.in_progress,
      Icon: LoaderCircle,
      tone: 'indigo',
    },
    {
      id: 'done',
      label: 'Selesai',
      value: summary.completed,
      Icon: CheckCircle2,
      tone: 'green',
    },
  ];

  const statusBreakdown = useMemo(
    () => [
      {
        key: 'proses',
        label: 'Dalam Proses',
        count: summary.in_progress,
        color: '#2563eb',
      },
      {
        key: 'selesai',
        label: 'Selesai',
        count: summary.completed,
        color: '#16a34a',
      },
      {
        key: 'menunggu',
        label: 'Menunggu',
        count: summary.pending_verification + summary.verified,
        color: '#d97706',
      },
      {
        key: 'lainnya',
        label: 'Ditolak / Perlu Info',
        count: summary.rejected + summary.needs_info,
        color: '#94a3b8',
      },
    ],
    [summary]
  );

  const totalStatusCount = statusBreakdown.reduce((sum, s) => sum + s.count, 0);

  const donutSegments = useMemo(() => {
    if (totalStatusCount === 0) return [];
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return statusBreakdown.map((item) => {
      const length = (item.count / totalStatusCount) * circumference;
      const seg = {
        ...item,
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [statusBreakdown, totalStatusCount]);

  const maxTrendTotal = Math.max(
    10,
    ...trend.map(
      (r) => r.proses + r.verifikasi + r.selesai + r.lainnya
    )
  );

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return actionQueue.filter((item) => {
      const matchesStatus =
        statusFilter === 'ALL' || item.status === statusFilter;
      const matchesQuery =
        !q ||
        item.ticket_number.toLowerCase().includes(q) ||
        item.judul.toLowerCase().includes(q) ||
        item.village_name.toLowerCase().includes(q) ||
        item.reporter_name.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [actionQueue, searchQuery, statusFilter]);

  return (
    <AdminLayout searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <section className="sk-da-header">
        <div>
          <span className="sk-da-eyebrow">RINGKASAN OPERASIONAL</span>
          <h1 className="sk-da-title">Dashboard Admin</h1>
          <p className="sk-da-sub">
            Monitor volume pengaduan, verifikasi dan progres penanganan.
          </p>
        </div>

        <div className="sk-da-header-actions">
          <select
            className="sk-da-period-select"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            aria-label="Filter periode statistik"
          >
            <option value="minggu">7 Hari Terakhir</option>
            <option value="bulan">Bulan Ini</option>
            <option value="semua">Semua Waktu</option>
          </select>
        </div>
      </section>

      {error && (
        <div className="sk-da-empty" role="alert" style={{ color: '#b91c1c', marginBottom: '20px' }}>
          {error}
        </div>
      )}

      {/* 4 KPI Cards */}
      <section className="sk-da-kpi-grid" aria-label="Statistik Pengaduan">
        {kpiCards.map((card) => {
          const IconComponent = card.Icon;
          return (
            <article key={card.id} className="sk-da-kpi-card">
              <div className={`sk-da-kpi-icon ${card.tone}`}>
                <IconComponent size={19} />
              </div>
              <div className="sk-da-kpi-meta">
                <strong className="sk-da-kpi-value">
                  {loading ? '—' : card.value}
                </strong>
                <span className="sk-da-kpi-label">{card.label}</span>
              </div>
            </article>
          );
        })}
      </section>

      {/* Charts Row */}
      <section className="sk-da-charts-grid">
        <article className="sk-da-card">
          <div className="sk-da-card-head">
            <h2>Tren laporan</h2>
            <div className="sk-da-legend">
              <span>
                <i style={{ backgroundColor: '#2563eb' }} /> Proses
              </span>
              <span>
                <i style={{ backgroundColor: '#d97706' }} /> Verifikasi
              </span>
              <span>
                <i style={{ backgroundColor: '#16a34a' }} /> Selesai
              </span>
              <span>
                <i style={{ backgroundColor: '#94a3b8' }} /> Lainnya
              </span>
            </div>
          </div>

          {trend.length === 0 ? (
            <div className="sk-da-empty">
              Belum ada data tren pada periode ini.
            </div>
          ) : (
            <div className="sk-da-bar-chart">
              <div className="sk-da-y-axis">
                <span>{maxTrendTotal}</span>
                <span>{Math.round(maxTrendTotal / 2)}</span>
                <span>0</span>
              </div>

              <div className="sk-da-bars-wrap">
                {trend.slice(-7).map((row) => {
                  const total =
                    row.proses + row.verifikasi + row.selesai + row.lainnya;
                  const heightPct = Math.min(
                    100,
                    (total / maxTrendTotal) * 100
                  );
                  return (
                    <div key={row.date_key} className="sk-da-bar-col">
                      <div className="sk-da-bar-track">
                        <div
                          className="sk-da-bar-stack"
                          style={{ height: `${heightPct}%` }}
                          title={`${row.date_key}: ${total} laporan`}
                        >
                          <div style={{ flex: row.lainnya, backgroundColor: '#94a3b8' }} />
                          <div style={{ flex: row.verifikasi, backgroundColor: '#d97706' }} />
                          <div style={{ flex: row.proses, backgroundColor: '#2563eb' }} />
                          <div style={{ flex: row.selesai, backgroundColor: '#16a34a' }} />
                        </div>
                      </div>
                      <span className="sk-da-bar-day">
                        {row.date_key.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </article>

        <article className="sk-da-card">
          <div className="sk-da-card-head">
            <h2>Status Laporan</h2>
          </div>

          <div className="sk-da-donut-wrap">
            <svg viewBox="0 0 140 140" className="sk-da-donut-svg">
              <circle
                cx="70"
                cy="70"
                r="54"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="16"
              />
              {donutSegments.map((seg) => (
                <circle
                  key={seg.key}
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={seg.dasharray}
                  strokeDashoffset={seg.dashoffset}
                  transform="rotate(-90 70 70)"
                />
              ))}
              <text
                x="70"
                y="67"
                textAnchor="middle"
                className="sk-da-donut-total"
              >
                {totalStatusCount}
              </text>
              <text
                x="70"
                y="84"
                textAnchor="middle"
                className="sk-da-donut-sub"
              >
                Laporan
              </text>
            </svg>

            <ul className="sk-da-status-list">
              {statusBreakdown.map((item) => (
                <li key={item.key}>
                  <span className="sk-da-status-name">
                    <i style={{ backgroundColor: item.color }} />
                    {item.label}
                  </span>
                  <strong>{item.count}</strong>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </section>

      {/* Perlu Tindakan Queue */}
      <section className="sk-da-card">
        <div className="sk-da-queue-head">
          <div className="sk-da-queue-title-wrap">
            <h2>Perlu Tindakan</h2>
            <select
              className="sk-da-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter status antrean"
            >
              <option value="ALL">Semua Status</option>
              <option value="Diajukan">Menunggu Verifikasi</option>
              <option value="Diproses">Dalam Proses</option>
            </select>
          </div>

          <Link to="/admin/kelola-laporan" className="sk-da-see-all">
            <span>Lihat semua</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="sk-da-empty">Memuat antrean laporan...</div>
        ) : filteredQueue.length === 0 ? (
          <div className="sk-da-empty">
            Tidak ada laporan dalam antrean pada cakupan wilayah Anda.
          </div>
        ) : (
          <div className="sk-da-table-wrap">
            <table className="sk-da-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>LAPORAN</th>
                  <th>KATEGORI</th>
                  <th>PELAPOR</th>
                  <th>MASUK</th>
                  <th>STATUS</th>
                  <th className="sk-da-th-action">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueue.map((item) => (
                  <tr key={item.laporan_id}>
                    <td className="sk-da-id-cell">#{item.ticket_number}</td>
                    <td>
                      <div className="sk-da-report-cell">
                        <strong>{item.judul}</strong>
                        <span>
                          {item.village_name}, Kec. {item.district_name}
                        </span>
                      </div>
                    </td>
                    <td>{item.category_name}</td>
                    <td>{item.reporter_name}</td>
                    <td>{formatTimeAgo(item.created_at)}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="sk-da-td-action">
                      <Link
                        to={`/admin/kelola-laporan/${item.laporan_id}`}
                        className="sk-da-action-btn"
                      >
                        {item.status === 'Diajukan' ? 'Periksa' : 'Detail'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
