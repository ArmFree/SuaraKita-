import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import './NewsCard.css';

export default function NewsCard({ article, onSelect }) {
  const content = (
    <>
      <div className="sk-news-image-wrap">
        <img src={article.image} alt={article.title} loading="lazy" />
      </div>
      <div className="sk-news-body">
        <span className="sk-news-badge">{article.category}</span>
        <h3 className="sk-news-title">{article.title}</h3>
        {article.excerpt && (
          <p className="sk-news-excerpt">{article.excerpt}</p>
        )}
        <div className="sk-news-date">
          <Calendar size={14} />
          <span>{article.date}</span>
        </div>
      </div>
    </>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        className="sk-news-card sk-news-card-btn"
        onClick={() => onSelect(article)}
      >
        {content}
      </button>
    );
  }

  return (
    <Link to={`/berita/${article.id}`} className="sk-news-card">
      {content}
    </Link>
  );
}
