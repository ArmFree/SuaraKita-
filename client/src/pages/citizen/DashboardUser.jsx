import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  FileText,
  Clock,
  LoaderCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import CitizenLayout from '../../components/layout/CitizenLayout';
import StatusBadge from '../../components/common/StatusBadge';
import NewsCard from '../../components/common/NewsCard';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../api/client';
import { resolveNewsImageUrl } from '../../utils/newsImage';
import './DashboardUser.css';

export default function DashboardUser() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      apiRequest('/complaints?limit=100'),
      apiRequest('/news?limit=4'),
    ])
      .then(([compRes, newsRes]) => {
        if (!active) return;
        const items = compRes.data?.items || compRes.data || [];
        setComplaints(Array.isArray(items) ? items : []);

        const newsItems = (newsRes.data?.items || []).map((n) => ({
          id: n.news_id,
          category: n.kategori || 'Berita',
          title: n.judul,
          date: n.published_at
            ? new Date(n.published_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : '',
          image: resolveNewsImageUrl(n.cover_image),
        }));
        setNewsList(newsItems);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat data dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const kpiCards = useMemo(() => {
    const nonDraft = complaints.filter((c) => c.status !== 'Draft');
    const pending = nonDraft.filter((c) => c.status === 'Diajukan').length;
    const progress = nonDraft.filter((c) =>
      ['Diverifikasi', 'Diproses', 'Membutuhkan Informasi'].includes(c.status)
    ).length;
    const done = nonDraft.filter((c) => c.status === 'Selesai').length;

    return [
      {
        id: 'total',
        label: 'Total laporan',
        value: nonDraft.length,
        Icon: FileText,
        tone: 'blue',
      },
      {
        id: 'pending',
        label: 'Menunggu verifikasi',
        value: pending,
        Icon: Clock,
        tone: 'amber',
      },
      {
        id: 'progress',
        label: 'Dalam Proses',
        value: progress,
        Icon: LoaderCircle,
        tone: 'indigo',
      },
      {
        id: 'done',
        label: 'Selesai',
        value: done,
        Icon: CheckCircle2,
        tone: 'green',
      },
    ];
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? complaints.filter(
          (c) =>
            (c.judul || '').toLowerCase().includes(q) ||
            (c.ticket_number || '').toLowerCase().includes(q) ||
            (c.category_name || '').toLowerCase().includes(q)
        )
      : complaints;
    return list.slice(0, 5);
  }, [complaints, searchQuery]);

  return (
    <CitizenLayout searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      {/* Header Row */}
      <section className="sk-dash-header">
        <div>
          <span className="sk-dash-eyebrow">DASHBOARD WARGA</span>
          <h1 className="sk-dash-greeting">
            Halo, {user?.nama || 'Warga'}
          </h1>
          <p className="sk-dash-sub">
            Pantau laporan dan informasi terbaru di dashboard Warga.
          </p>
        </div>

        <Link to="/warga/buat-laporan" className="sk-dash-cta">
          <Plus size={18} />
          <span>Buat laporan baru</span>
        </Link>
      </section>

      {error && (
        <div className="sk-empty-box" role="alert" style={{ color: '#b91c1c' }}>
          {error}
        </div>
      )}

      {/* 4 Statistic Cards */}
      <section className="sk-kpi-grid" aria-label="Ringkasan Laporan">
        {kpiCards.map((card) => {
          const IconComponent = card.Icon;
          return (
            <article key={card.id} className="sk-kpi-card">
              <div className={`sk-kpi-icon ${card.tone}`}>
                <IconComponent size={20} />
              </div>
              <div className="sk-kpi-meta">
                <strong className="sk-kpi-value">{card.value}</strong>
                <span className="sk-kpi-label">{card.label}</span>
              </div>
            </article>
          );
        })}
      </section>

      {/* Recent Complaints */}
      <section className="sk-panel">
        <div className="sk-panel-header">
          <h2 className="sk-panel-title">Laporan terbaru</h2>
          <Link to="/warga/laporan-saya" className="sk-panel-link">
            <span>Lihat Semua</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="sk-empty-box">Memuat laporan Anda...</div>
        ) : filteredComplaints.length === 0 ? (
          <div className="sk-empty-box">
            {searchQuery
              ? 'Tidak ada laporan yang cocok dengan kata kunci pencarian.'
              : 'Belum ada laporan yang Anda kirimkan.'}
          </div>
        ) : (
          <div className="sk-recent-list">
            {filteredComplaints.map((item) => (
              <div key={item.laporan_id} className="sk-recent-item">
                <div className="sk-recent-info">
                  <h3 className="sk-recent-title">{item.judul}</h3>
                  <p className="sk-recent-meta">
                    #{item.ticket_number} - {item.category_name || 'Umum'}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Latest News */}
      <section className="sk-dash-news-section">
        <div className="sk-panel-header">
          <h2 className="sk-dash-news-heading">
            Informasi &amp; Berita Terbaru Bulan ini
          </h2>
          <Link to="/warga/informasi-berita" className="sk-panel-link">
            <span>Lihat Semua</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="sk-dash-news-grid">
          {newsList.length === 0 ? (
            <div className="sk-empty-box">
              Belum ada berita terbaru yang dipublikasikan.
            </div>
          ) : (
            newsList.map((article) => (
              <NewsCard key={article.id} article={article} />
            ))
          )}
        </div>
      </section>
    </CitizenLayout>
  );
}
