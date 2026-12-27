import { DEMO_MOVIES, GENRES, PROVIDER_LIST } from '../data/demoMovies';
import { getTmdbApiKey } from '../lib/env';
import type { Genre, Movie, RoomFilters, StreamingProviders, WatchProvider } from '../types';

const TMDB_BASE = 'https://api.themoviedb.org/3';

const movieCache = new Map<string, Movie>();
let genreCache: Genre[] | null = null;

function mapProviderBrand(id: number, name: string): { color: string; shortName: string } {
  const known = PROVIDER_LIST.find((p) => p.id === id);
  if (known) return { color: known.color, shortName: known.shortName };
  const lower = name.toLowerCase();
  if (lower.includes('netflix')) return { color: '#E50914', shortName: 'Netflix' };
  if (lower.includes('max')) return { color: '#2F6BFF', shortName: 'Max' };
  if (lower.includes('prime') || lower.includes('amazon')) return { color: '#00A8E1', shortName: 'Prime' };
  if (lower.includes('disney')) return { color: '#1A73E8', shortName: 'Disney+' };
  if (lower.includes('hulu')) return { color: '#1CE783', shortName: 'Hulu' };
  if (lower.includes('apple')) return { color: '#A3A8B8', shortName: 'Apple TV+' };
  if (lower.includes('paramount')) return { color: '#0064FF', shortName: 'Paramount+' };
  if (lower.includes('peacock')) return { color: '#F5B800', shortName: 'Peacock' };
  if (lower.includes('mubi')) return { color: '#E63946', shortName: 'MUBI' };
  const short = name.replace(/\s*(Channel|with Ads|Plus|Amazon)\s*/gi, ' ').trim();
  return { color: '#F5A623', shortName: short.length > 14 ? `${short.slice(0, 12)}…` : short };
}

function getDecadeBounds(decade: RoomFilters['decade']): { gte?: string; lte?: string } {
  switch (decade) {
    case '2020s':
      return { gte: '2020-01-01', lte: '2029-12-31' };
    case '2010s':
      return { gte: '2010-01-01', lte: '2019-12-31' };
    case '2000s':
      return { gte: '2000-01-01', lte: '2009-12-31' };
    case '1990s':
      return { gte: '1990-01-01', lte: '1999-12-31' };
    case 'classic':
      return { lte: '1989-12-31' };
    default:
      return {};
  }
}

async function tmdbFetch<T>(endpoint: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const { key } = getTmdbApiKey();
  if (!key) throw new Error('TMDB API key not configured');

  const url = new URL(`${TMDB_BASE}${endpoint}`);
  const isBearer = key.length > 50 || key.startsWith('eyJ');
  if (!isBearer) {
    url.searchParams.set('api_key', key);
  }
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });

  const headers: HeadersInit = isBearer ? { Authorization: `Bearer ${key}`, accept: 'application/json' } : { accept: 'application/json' };
  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    throw new Error(`TMDB request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function testTmdbKey(key: string): Promise<{ ok: boolean; message: string }> {
  const trimmed = key.trim();
  if (!trimmed) return { ok: false, message: 'Enter a TMDB v3 API key or Read Access Token.' };
  const isBearer = trimmed.length > 50 || trimmed.startsWith('eyJ');
  const url = new URL(`${TMDB_BASE}/configuration`);
  if (!isBearer) url.searchParams.set('api_key', trimmed);
  const headers: HeadersInit = isBearer ? { Authorization: `Bearer ${trimmed}`, accept: 'application/json' } : { accept: 'application/json' };
  try {
    const res = await fetch(url.toString(), { headers });
    if (res.ok) return { ok: true, message: 'TMDB connected successfully.' };
    return { ok: false, message: `TMDB returned status ${res.status}. Double-check your key.` };
  } catch {
    return { ok: false, message: 'Could not reach api.themoviedb.org (network or CORS issue).' };
  }
}

export async function fetchGenres(): Promise<Genre[]> {
  if (genreCache) return genreCache;
  const { key } = getTmdbApiKey();
  if (!key) return GENRES;
  try {
    const data = await tmdbFetch<{ genres: Genre[] }>('/genre/movie/list', { language: 'en-US' });
    if (Array.isArray(data.genres) && data.genres.length > 0) {
      genreCache = data.genres;
      return data.genres;
    }
  } catch {
    // Fallback to static list
  }
  return GENRES;
}

interface TmdbDiscoverResult {
  id: number;
  title: string;
  release_date?: string;
  overview: string;
  vote_average: number;
  vote_count: number;
  genre_ids: number[];
  poster_path: string | null;
  backdrop_path: string | null;
  original_language?: string;
}

interface TmdbProviderRaw {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
}

interface TmdbWatchProvidersResponse {
  results?: Record<
    string,
    {
      link?: string;
      flatrate?: TmdbProviderRaw[];
      rent?: TmdbProviderRaw[];
      buy?: TmdbProviderRaw[];
    }
  >;
}

function normalizeProviderList(list: TmdbProviderRaw[] | undefined): WatchProvider[] {
  if (!list) return [];
  const seen = new Set<number>();
  return list
    .filter((p) => {
      if (seen.has(p.provider_id)) return false;
      seen.add(p.provider_id);
      return true;
    })
    .slice(0, 8)
    .map((p) => {
      const brand = mapProviderBrand(p.provider_id, p.provider_name);
      return {
        id: p.provider_id,
        name: p.provider_name,
        logoPath: p.logo_path ?? null,
        color: brand.color,
        shortName: brand.shortName,
      };
    });
}

function filterDemoMovies(filters: RoomFilters): Movie[] {
  const results = DEMO_MOVIES.filter((movie) => {
    if (filters.genreIds.length > 0 && !filters.genreIds.some((gid) => movie.genreIds.includes(gid))) {
      return false;
    }
    if (filters.providerIds.length > 0) {
      const flatIds = movie.providers?.flatrate.map((p) => p.id) ?? [];
      if (!filters.providerIds.some((pid) => flatIds.includes(pid))) {
        return false;
      }
    }
    if (movie.rating < filters.minRating) return false;
    if (filters.decade !== 'all') {
      const bounds = getDecadeBounds(filters.decade);
      if (bounds.gte && movie.releaseDate < bounds.gte) return false;
      if (bounds.lte && movie.releaseDate > bounds.lte) return false;
    }
    return true;
  });

  // Sort results
  const sorted = [...results];
  if (filters.sortBy === 'vote_average.desc') {
    sorted.sort((a, b) => b.rating - a.rating);
  } else if (filters.sortBy === 'primary_release_date.desc') {
    sorted.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  } else {
    sorted.sort((a, b) => b.voteCount - a.voteCount);
  }

  // If filters yield fewer than 4 movies, gracefully widen with remaining catalog so demo feels alive
  if (sorted.length === 0) {
    return DEMO_MOVIES.slice().sort((a, b) => b.voteCount - a.voteCount);
  }
  return sorted;
}

export async function discoverMovies(
  filters: RoomFilters,
  page = 1
): Promise<{ movies: Movie[]; usedFallback: boolean; totalPages: number }> {
  const { key } = getTmdbApiKey();
  if (!key) {
    const filtered = filterDemoMovies(filters);
    filtered.forEach((m) => movieCache.set(`${m.id}:${filters.region}`, m));
    return { movies: filtered, usedFallback: true, totalPages: 1 };
  }

  try {
    const genres = await fetchGenres();
    const genreMap = new Map(genres.map((g) => [g.id, g]));
    const bounds = getDecadeBounds(filters.decade);

    const data = await tmdbFetch<{ results: TmdbDiscoverResult[]; total_pages: number }>('/discover/movie', {
      page,
      include_adult: 'false',
      language: 'en-US',
      sort_by: filters.sortBy,
      'vote_count.gte': filters.sortBy === 'vote_average.desc' ? 250 : 80,
      'vote_average.gte': filters.minRating > 0 ? filters.minRating : undefined,
      with_genres: filters.genreIds.length > 0 ? filters.genreIds.join('|') : undefined,
      with_watch_providers: filters.providerIds.length > 0 ? filters.providerIds.join('|') : undefined,
      watch_region: filters.providerIds.length > 0 ? filters.region : undefined,
      'primary_release_date.gte': bounds.gte,
      'primary_release_date.lte': bounds.lte,
    });

    const mapped: Movie[] = data.results
      .filter((r) => Boolean(r.title))
      .map((r) => {
        const year = r.release_date ? Number(r.release_date.slice(0, 4)) : 0;
        const movie: Movie = {
          id: r.id,
          title: r.title,
          year: Number.isFinite(year) ? year : 0,
          releaseDate: r.release_date ?? '',
          overview: r.overview || 'No synopsis available yet.',
          runtime: 0,
          rating: Number(r.vote_average.toFixed(1)),
          voteCount: r.vote_count,
          genreIds: r.genre_ids,
          genres: r.genre_ids.map((id) => genreMap.get(id)).filter((g): g is Genre => Boolean(g)),
          posterPath: r.poster_path,
          backdropPath: r.backdrop_path,
          language: r.original_language,
        };
        movieCache.set(`${movie.id}:${filters.region}`, movie);
        return movie;
      });

    return { movies: mapped, usedFallback: false, totalPages: Math.min(data.total_pages || 1, 20) };
  } catch (err) {
    console.warn('TMDB discover failed, using demo catalog:', err);
    const filtered = filterDemoMovies(filters);
    return { movies: filtered, usedFallback: true, totalPages: 1 };
  }
}

export async function fetchWatchProviders(movieId: number, region = 'US'): Promise<StreamingProviders | undefined> {
  const demoMatch = DEMO_MOVIES.find((m) => m.id === movieId);
  if (demoMatch) {
    return demoMatch.providers ? { ...demoMatch.providers, region } : undefined;
  }

  const { key } = getTmdbApiKey();
  if (!key) return undefined;

  try {
    const data = await tmdbFetch<TmdbWatchProvidersResponse>(`/movie/${movieId}/watch/providers`);
    const regional = data.results?.[region] ?? data.results?.['US'];
    if (!regional) return { region, flatrate: [], rent: [], buy: [] };
    return {
      region,
      link: regional.link,
      flatrate: normalizeProviderList(regional.flatrate),
      rent: normalizeProviderList(regional.rent),
      buy: normalizeProviderList(regional.buy),
    };
  } catch {
    return undefined;
  }
}

interface TmdbMovieDetailResponse {
  id: number;
  title: string;
  tagline?: string;
  overview: string;
  release_date?: string;
  runtime?: number;
  vote_average: number;
  vote_count: number;
  genres: Genre[];
  poster_path: string | null;
  backdrop_path: string | null;
  original_language?: string;
  credits?: {
    cast?: { name: string; character: string }[];
    crew?: { name: string; job: string }[];
  };
  videos?: {
    results?: { key: string; site: string; type: string; official?: boolean }[];
  };
  'watch/providers'?: TmdbWatchProvidersResponse;
  release_dates?: {
    results?: { iso_3166_1: string; release_dates: { certification: string }[] }[];
  };
}

export async function fetchMovieDetails(movieId: number, region = 'US'): Promise<Movie | null> {
  const cacheKey = `${movieId}:${region}`;
  const cached = movieCache.get(cacheKey);
  if (cached && cached.runtime > 0 && cached.providers && cached.cast) {
    return cached;
  }

  const demoMatch = DEMO_MOVIES.find((m) => m.id === movieId);
  if (demoMatch) {
    const enriched: Movie = {
      ...demoMatch,
      providers: demoMatch.providers ? { ...demoMatch.providers, region } : undefined,
    };
    movieCache.set(cacheKey, enriched);
    return enriched;
  }

  const { key } = getTmdbApiKey();
  if (!key) return cached ?? null;

  try {
    const data = await tmdbFetch<TmdbMovieDetailResponse>(`/movie/${movieId}`, {
      append_to_response: 'credits,videos,watch/providers,release_dates',
      language: 'en-US',
    });

    const director = data.credits?.crew?.find((c) => c.job === 'Director')?.name;
    const cast = (data.credits?.cast ?? []).slice(0, 6).map((c) => ({ name: c.name, character: c.character }));
    const trailer =
      data.videos?.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ??
      data.videos?.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer');

    const regionalProviders = data['watch/providers']?.results?.[region] ?? data['watch/providers']?.results?.['US'];
    const providers: StreamingProviders = regionalProviders
      ? {
          region,
          link: regionalProviders.link,
          flatrate: normalizeProviderList(regionalProviders.flatrate),
          rent: normalizeProviderList(regionalProviders.rent),
          buy: normalizeProviderList(regionalProviders.buy),
        }
      : { region, flatrate: [], rent: [], buy: [] };

    const regionalCert = data.release_dates?.results
      ?.find((r) => r.iso_3166_1 === region || r.iso_3166_1 === 'US')
      ?.release_dates.find((d) => d.certification)?.certification;

    const year = data.release_date ? Number(data.release_date.slice(0, 4)) : 0;

    const movie: Movie = {
      id: data.id,
      title: data.title,
      year: Number.isFinite(year) ? year : 0,
      releaseDate: data.release_date ?? '',
      overview: data.overview || 'No synopsis available.',
      tagline: data.tagline,
      runtime: data.runtime ?? 0,
      rating: Number(data.vote_average.toFixed(1)),
      voteCount: data.vote_count,
      genres: data.genres ?? [],
      genreIds: (data.genres ?? []).map((g) => g.id),
      posterPath: data.poster_path,
      backdropPath: data.backdrop_path,
      director,
      cast,
      trailerKey: trailer?.key ?? null,
      language: data.original_language,
      certification: regionalCert,
      providers,
    };

    movieCache.set(cacheKey, movie);
    return movie;
  } catch {
    return cached ?? null;
  }
}

export async function hydrateMoviesByIds(ids: number[], region = 'US'): Promise<Movie[]> {
  const results: Movie[] = [];
  const missing: number[] = [];

  for (const id of ids) {
    const demo = DEMO_MOVIES.find((m) => m.id === id);
    if (demo) {
      results.push({ ...demo, providers: demo.providers ? { ...demo.providers, region } : undefined });
      continue;
    }
    const cached = movieCache.get(`${id}:${region}`);
    if (cached) {
      results.push(cached);
    } else {
      missing.push(id);
    }
  }

  if (missing.length > 0) {
    const fetched = await Promise.all(missing.map((id) => fetchMovieDetails(id, region)));
    fetched.forEach((m) => {
      if (m) results.push(m);
    });
  }

  // Keep order matching ids
  const byId = new Map(results.map((m) => [m.id, m]));
  return ids.map((id) => byId.get(id)).filter((m): m is Movie => Boolean(m));
}
