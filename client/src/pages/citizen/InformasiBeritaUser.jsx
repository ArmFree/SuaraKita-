import { useState, useEffect } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Calendar,
  User,
} from 'lucide-react';
import CitizenLayout from '../../components/layout/CitizenLayout';
import NewsCard from '../../components/common/NewsCard';
import { apiRequest } from '../../api/client';
import { resolveNewsImageUrl } from '../../utils/newsImage';
import './InformasiBeritaUser.css';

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

export default function InformasiBeritaUser() {
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeArticle, setActiveArticle] = useState(null);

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
        const mapped = (res.data?.items || []).map((row) => ({
          id: row.news_id,
          category: row.kategori,
          title: row.judul,
          excerpt: row.ringkasan || '',
          body: row.isi,
          author: row.author_name,
          date: formatDate(row.published_at || row.created_at),
          image: resolveNewsImageUrl(row.cover_image),
        }));
        setItems(mapped);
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

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <CitizenLayout
      searchQuery={searchQuery}
      onSearchChange={(v) => {
        setSearchQuery(v);
        setCurrentPage(1);
      }}
    >
      <section className="sk-ibu-header">
        <span className="sk-ibu-eyebrow">BERITA &amp; INFORMASI</span>
        <h1 className="sk-ibu-title">Informasi &amp; Berita Kota Depok</h1>
        <p className="sk-ibu-sub">
          Dapatkan berita, pengumuman, dan informasi terbaru seputar Kota
          Depok.
        </p>
      </section>

      <section className="sk-ibu-controls">
        <div
          className="sk-ibu-pills"
          role="tablist"
          aria-label="Filter kategori berita"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`sk-ibu-pill ${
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

        <div className="sk-ibu-search">
          <Search size={16} className="sk-ibu-search-icon" />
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
        <section className="sk-ibu-empty" role="alert" style={{ color: '#b91c1c' }}>
          {error}
        </section>
      )}

      {!error && loading ? (
        <section className="sk-ibu-empty">Memuat berita...</section>
      ) : !error && items.length === 0 ? (
        <section className="sk-ibu-empty">
          Tidak ada berita atau informasi yang cocok dengan pencarian Anda.
        </section>
      ) : !error ? (
        <>
          <section className="sk-ibu-grid">
            {items.map((article) => (
              <NewsCard
                key={article.id}
                article={article}
                onSelect={setActiveArticle}
              />
            ))}
          </section>

          {totalPages > 1 && (
            <nav className="sk-ibu-pagination" aria-label="Halaman berita">
              <button
                type="button"
                className="sk-ibu-page-btn"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={15} />
              </button>
              <span className="sk-ibu-page-num active">{currentPage}</span>
              <button
                type="button"
                className="sk-ibu-page-btn"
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

      {activeArticle && (
        <div
          className="sk-ibu-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveArticle(null)}
        >
          <article
            className="sk-ibu-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sk-ibu-modal-top">
              <span className="sk-news-badge">{activeArticle.category}</span>
              <button
                type="button"
                className="sk-ibu-modal-close"
                aria-label="Tutup berita"
                onClick={() => setActiveArticle(null)}
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="sk-ibu-modal-title">{activeArticle.title}</h2>

            <div className="sk-ibu-modal-meta">
              <span>
                <Calendar size={14} />
                {activeArticle.date}
              </span>
              <span>
                <User size={14} />
                {activeArticle.author}
              </span>
            </div>

            <img
              src={activeArticle.image}
              alt={activeArticle.title}
              className="sk-ibu-modal-img"
            />

            <p className="sk-ibu-modal-body">{activeArticle.body}</p>
          </article>
        </div>
      )}
    </CitizenLayout>
  );
}
