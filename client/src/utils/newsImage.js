import defaultNewsImg from '../assets/news-1.svg';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export function resolveNewsImageUrl(coverImage, fallback = defaultNewsImg) {
  if (!coverImage || typeof coverImage !== 'string') {
    return fallback;
  }
  const trimmed = coverImage.trim();
  if (!trimmed) return fallback;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return `${API_ORIGIN}/${trimmed}`;
}
