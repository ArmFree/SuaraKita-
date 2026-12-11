import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Calendar,
  Eye,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pin,
} from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import NewsCard from '../../components/common/NewsCard';
import { apiRequest } from '../../api/client';
import { resolveNewsImageUrl } from '../../utils/newsImage';
import heroDepok from '../../assets/hero-depok.svg';
import './BeritaPublic.css';

const CATEGORIES = [
  'Semua',
  'Pengumuman',
  'Infrastruktur',
  'Lingkungan',
  'Pelayanan',
];

const PAGE_SIZE = 6;

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function mapArticle(row) {
  return {
    id: row.news_id,
    category: row.kategori,
    title: row.judul,
    excerpt: row.ringkasan || '',
    date: formatDate(row.published_at || row.created_at),
    views: `${row.view_count || 0}x Dilihat`,
    image: resolveNewsImageUrl(row.cover_image),
  };
}

export default function BeritaPublic() {
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(PAGE_SIZE),
    });
    if (selectedCategory !== 'Semua') params.set('category', selectedCategory);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());

    apiRequest(`/news?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setItems((res.data?.items || []).map(mapArticle));
        setTotal(res.data?.total || 0);
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Gagal memuat berita dari server.');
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
  }, [selectedCategory, searchQuery, currentPage]);

  const featured = items[0] || null;
  const sideNews = items.slice(1, 4);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <PublicLayout>
      <section className="sk-bp-hero">
        <img
          src={heroDepok}
          alt=""
          aria-hidden="true"
          className="sk-bp-hero-img"
        />
        <div className="sk-bp-hero-fade" />
        <div className="container sk-bp-hero-content">
          <span className="sk-bp-eyebrow">BERITA &amp; INFORMASI</span>
          <h1 className="sk-bp-hero-title">
            Informasi Terkini
            <br />
            Seputar Kota Depok
          </h1>
          <p className="sk-bp-hero-sub">
            Dapatkan berita, pengumuman, kegiatan, dan informasi penting lainnya
            dari SuaraKita.
          </p>
        </div>
      </section>

      <div className="container sk-bp-main">
        {featured && (
          <section className="sk-bp-featured-grid">
            <article className="sk-bp-featured-card">
              <img
                src={featured.image}
                alt={featured.title}
                className="sk-bp-featured-img"
              />
              <div className="sk-bp-featured-overlay" />
              <div className="sk-bp-featured-body">
                <span className="sk-bp-featured-badge">
                  <Pin size={12} />
                  Berita Utama
                </span>
                <h2>{featured.title}</h2>
                <div className="sk-bp-featured-meta">
                  <span>
                    <Calendar size={13} /> {featured.date}
                  </span>
                  <span>
                    <Eye size={13} /> {featured.views}
                  </span>
                </div>
                <p>{featured.excerpt}</p>
                <Link
                  to={`/berita/${featured.id}`}
                  className="sk-bp-featured-btn"
                >
                  <span>Baca Selengkapnya</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </article>

            <aside className="sk-bp-side-list" aria-label="Berita Populer">
              {sideNews.map((item) => (
                <Link
                  key={item.id}
                  to={`/berita/${item.id}`}
                  className="sk-bp-side-card"
                >
                  <img src={item.image} alt={item.title} />
                  <div className="sk-bp-side-info">
                    <h3>{item.title}</h3>
                    <div className="sk-bp-side-meta">
                      <span>
                        <Calendar size={12} /> {item.date}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </aside>
          </section>
        )}

        <section className="sk-bp-controls">
          <div
            className="sk-bp-pills"
            role="tablist"
            aria-label="Filter kategori berita"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`sk-bp-pill ${
                  selectedCategory === cat ? 'active' : ''
                }`}
                onClick={() => {
                  setSelectedCategory(cat);
                  setCurrentPage(1);
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="sk-bp-search">
            <Search size={16} className="sk-bp-search-icon" />
            <input
              type="search"
              placeholder="Cari Berita..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Cari berita"
            />
          </div>
        </section>

        {error && (
          <div className="sk-bp-empty" role="alert" style={{ color: '#b91c1c' }}>
            {error}
          </div>
        )}

        {!error && loading ? (
          <div className="sk-bp-empty">Memuat berita...</div>
        ) : !error && items.length === 0 ? (
          <div className="sk-bp-empty">
            Belum ada berita yang dipublikasikan atau sesuai dengan pencarian Anda.
          </div>
        ) : !error ? (
          <>
            <section className="sk-bp-grid">
              {items.map((article) => (
                <NewsCard key={article.id} article={article} />
              ))}
            </section>

            {totalPages > 1 && (
              <nav className="sk-bp-pagination" aria-label="Halaman berita">
                <button
                  type="button"
                  className="sk-bp-page-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="sk-bp-page-num active">{currentPage}</span>
                <button
                  type="button"
                  className="sk-bp-page-btn"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  <ChevronRight size={15} />
                </button>
              </nav>
            )}
          </>
        ) : null}
      </div>
    </PublicLayout>
  );
}
