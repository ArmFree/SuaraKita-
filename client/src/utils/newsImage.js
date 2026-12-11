import defaultNewsImg from '../assets/news-1.svg';
import { API_ORIGIN } from '../api/client';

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
