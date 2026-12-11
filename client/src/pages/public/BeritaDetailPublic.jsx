import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, User, Eye, Share2, ArrowLeft, Check } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { apiRequest } from '../../api/client';
import { resolveNewsImageUrl } from '../../utils/newsImage';
import './BeritaDetailPublic.css';

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function BeritaDetailPublic() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      apiRequest(`/news/${id}`),
      apiRequest('/news?limit=4'),
    ])
      .then(([detailRes, listRes]) => {
        if (!active) return;
        setArticle(detailRes.data);
        setRelated(
          (listRes.data?.items || [])
            .filter((item) => item.news_id !== id)
            .slice(0, 3)
        );
      })
      .catch(() => {
        if (active) setArticle(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="container sk-bd-notfound">
          <p>Memuat artikel berita...</p>
        </div>
      </PublicLayout>
    );
  }

  if (!article) {
    return (
      <PublicLayout>
        <div className="container sk-bd-notfound">
          <h1>Artikel tidak ditemukan</h1>
          <p>Berita yang Anda cari tidak tersedia atau telah diarsipkan.</p>
          <Link to="/berita" className="sk-bd-back-btn">
            <ArrowLeft size={16} />
            <span>Kembali ke Berita &amp; Informasi</span>
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const paragraphs = String(article.isi || '')
    .split('\n')
    .filter((p) => p.trim());

  return (
    <PublicLayout>
      <div className="container sk-bd-page">
        <nav className="sk-bd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Beranda</Link>
          <span>&gt;</span>
          <Link to="/berita">Berita &amp; Informasi</Link>
          <span>&gt;</span>
          <span>{article.judul}</span>
        </nav>

        <div className="sk-bd-layout">
          <article className="sk-bd-article">
            <span className="sk-bd-cat-pill">{article.kategori}</span>
            <h1 className="sk-bd-title">{article.judul}</h1>

            <div className="sk-bd-meta-row">
              <div className="sk-bd-meta-items">
                <span>
                  <Calendar size={14} />{' '}
                  {formatDate(article.published_at || article.created_at)}
                </span>
                <span>
                  <User size={14} /> {article.author_name}
                </span>
                <span>
                  <Eye size={14} /> {article.view_count}x Dilihat
                </span>
              </div>

              <button
                type="button"
                className="sk-bd-share-btn"
                onClick={handleShare}
              >
                {copied ? <Check size={14} /> : <Share2 size={14} />}
                <span>{copied ? 'Tautan Disalin' : 'Bagikan'}</span>
              </button>
            </div>

            <img
              src={resolveNewsImageUrl(article.cover_image)}
              alt={article.judul}
              className="sk-bd-hero-img"
            />

            <div className="sk-bd-body">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {article.tags?.length > 0 && (
              <div className="sk-bd-tags">
                <strong>Tagar :</strong>
                {article.tags.map((tag) => (
                  <span key={tag} className="sk-bd-tag">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </article>

          <aside className="sk-bd-sidebar" aria-label="Berita Lainnya">
            <h2>Berita Lainnya</h2>
            <div className="sk-bd-side-list">
              {related.map((item) => (
                <Link
                  key={item.news_id}
                  to={`/berita/${item.news_id}`}
                  className="sk-bd-side-card"
                >
                  <img
                    src={resolveNewsImageUrl(item.cover_image)}
                    alt={item.judul}
                  />
                  <div>
                    <h3>{item.judul}</h3>
                    <span>
                      <Calendar size={12} />{' '}
                      {formatDate(item.published_at || item.created_at)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
