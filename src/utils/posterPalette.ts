import type { Movie } from '../types';

const FALLBACK_MOODS: NonNullable<Movie['posterMood']>[] = [
  { bg: 'linear-gradient(155deg, #1a2433 0%, #0d111a 60%, #261621 100%)', accent: '#f5a623', ink: '#fff4de', motif: 'spotlight' },
  { bg: 'linear-gradient(160deg, #2d1810 0%, #140d0e 55%, #0c141d 100%)', accent: '#f25f5c', ink: '#fff2ec', motif: 'horizon' },
  { bg: 'linear-gradient(145deg, #122624 0%, #0c1418 55%, #1d2015 100%)', accent: '#34d399', ink: '#eafff6', motif: 'waves' },
  { bg: 'linear-gradient(160deg, #201a35 0%, #0e0e18 55%, #1a2632 100%)', accent: '#c084fc', ink: '#f5eeff', motif: 'rings' },
  { bg: 'linear-gradient(150deg, #2d2515 0%, #14120d 55%, #201417 100%)', accent: '#fbbf24', ink: '#fff8e7', motif: 'arch' },
  { bg: 'linear-gradient(155deg, #13222e 0%, #0a0e16 55%, #1b2833 100%)', accent: '#60a5fa', ink: '#edf5ff', motif: 'diagonal' },
  { bg: 'linear-gradient(155deg, #28151d 0%, #110d13 55%, #141a24 100%)', accent: '#fb7185', ink: '#fff0f3', motif: 'prism' },
  { bg: 'linear-gradient(160deg, #1f2419 0%, #0e110e 55%, #1f1b13 100%)', accent: '#a3e635', ink: '#f4fde8', motif: 'grid' },
];

export function getPosterMood(movie: Movie): NonNullable<Movie['posterMood']> {
  if (movie.posterMood) return movie.posterMood;
  const idx = Math.abs(movie.id) % FALLBACK_MOODS.length;
  return FALLBACK_MOODS[idx];
}

export function getTmdbImageUrl(path: string | null | undefined, size: 'w342' | 'w500' | 'w780' | 'w92' | 'original' = 'w500'): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}
