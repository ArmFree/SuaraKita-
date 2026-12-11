import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CheckCheck,
  Users,
  BriefcaseBusiness,
  ArrowRight,
} from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import CaraKerjaSection from '../../components/common/CaraKerjaSection';
import NewsCard from '../../components/common/NewsCard';
import { apiRequest } from '../../api/client';
import { resolveNewsImageUrl } from '../../utils/newsImage';
import heroDepok from '../../assets/hero-depok.svg';
import './LandingPage.css';

// Demo data placeholders for frontend preview until backend API integration
const DEMO_STATS = [
  {
    id: 'handled',
    label: 'Laporan Tertangani',
    value: '3.250',
    Icon: BarChart3,
  },
  {
    id: 'rate',
    label: 'Tingkat Penyelesaian',
    value: '89%',
    Icon: CheckCheck,
  },
  {
    id: 'residents',
    label: 'Warga Terdaftar',
    value: '12.135',
    Icon: Users,
  },
  {
    id: 'speed',
    label: 'Rata-Rata Penanganan',
    value: '1 - 3 Hari',
    Icon: BriefcaseBusiness,
  },
];

export default function LandingPage() {
  const { hash } = useLocation();
  const [latestNews, setLatestNews] = useState([]);

  useEffect(() => {
    let active = true;
    apiRequest('/news?limit=3')
      .then((res) => {
        if (!active) return;
        const items = (res.data?.items || []).map((item) => ({
          id: item.news_id,
          category: item.kategori || 'Berita',
          title: item.judul,
          date: item.published_at
            ? new Date(item.published_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : '',
          image: resolveNewsImageUrl(item.cover_image),
        }));
        setLatestNews(items);
      })
      .catch(() => {
        if (active) setLatestNews([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hash) return;
    const targetId = hash.replace('#', '');
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section id="beranda" className="sk-hero">
        <img
          src={heroDepok}
          alt="Pemandangan Kota Depok"
          className="sk-hero-bg"
        />
        <div className="sk-hero-overlay" />
        <div className="container sk-hero-content">
          <p className="sk-hero-tag">[ LAYANAN DIGITAL - Kota Depok ]</p>
          <h1 className="sk-hero-title">
            SuaraKita, satu <em>Suara</em> untuk kemajuan kota <em>Kita.</em>
          </h1>
          <p className="sk-hero-subtitle">
            Layanan dan informasi digital sekitar Depok, untuk kemajuan kota
            Depok.
          </p>
        </div>
      </section>

      {/* Floating Stats Bar */}
      <section className="sk-stats-section" aria-label="Statistik Platform">
        <div className="container">
          <div className="sk-stats-card">
            {DEMO_STATS.map((stat) => {
              const IconComponent = stat.Icon;
              return (
                <div key={stat.id} className="sk-stat-item">
                  <div className="sk-stat-icon">
                    <IconComponent size={28} strokeWidth={2} />
                  </div>
                  <div className="sk-stat-meta">
                    <span className="sk-stat-label">{stat.label}</span>
                    <strong className="sk-stat-value">{stat.value}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Layanan Utama */}
      <section className="sk-services-intro">
        <div className="container sk-services-inner">
          <span className="sk-eyebrow">LAYANAN UTAMA</span>
          <h2 className="sk-section-heading">
            Semua kebutuhan pengaduan dalam satu tempat
          </h2>
          <p className="sk-section-desc">
            SuaraKita dirancang agar warga dapat melapor dengan cepat,
            mendapatkan informasi jelas, dan mengikuti proses penanganan tanpa
            kebingungan.
          </p>
        </div>
      </section>

      {/* Cara Kerja SuaraKita */}
      <CaraKerjaSection id="cara-kerja" showHeader />

      {/* Berita & Informasi Terkini */}
      <section id="berita" className="sk-news-section">
        <div className="container">
          <div className="sk-news-header">
            <div>
              <h2 className="sk-news-heading">Berita &amp; Informasi Terkini</h2>
              <p className="sk-news-sub">
                Dapatkan berita, pengumuman, dan Informasi terbaru seputar Kota
                Depok.
              </p>
            </div>
            <Link to="/berita" className="sk-see-all">
              <span>Lihat Semua</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="sk-news-grid">
            {latestNews.length === 0 ? (
              <p style={{ color: '#64748b' }}>
                Belum ada berita terbaru yang dipublikasikan.
              </p>
            ) : (
              latestNews.map((article) => (
                <NewsCard key={article.id} article={article} />
              ))
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
