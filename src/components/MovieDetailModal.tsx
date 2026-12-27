import { useEffect, useState } from 'react';
import { Clock, ExternalLink, Play, Star, Tv, X } from 'lucide-react';
import type { Movie, WatchProvider } from '../types';
import { fetchMovieDetails } from '../services/tmdbService';
import { formatRuntime } from '../services/matchUtils';
import { getTmdbImageUrl } from '../utils/posterPalette';
import { PosterArt } from './PosterArt';

interface MovieDetailModalProps {
  movie: Movie;
  region: string;
  onClose: () => void;
  onVote?: (movie: Movie, vote: 'yes' | 'super' | 'no') => void;
}

function ProviderBadge({ provider }: { provider: WatchProvider }) {
  const logoUrl = getTmdbImageUrl(provider.logoPath, 'w92');
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 12px',
        borderRadius: 12,
        background: 'rgba(255, 245, 224, 0.05)',
        border: '1px solid var(--border-strong)',
        fontSize: '0.84rem',
        fontWeight: 500,
      }}
    >
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={provider.name}
          style={{ width: 20, height: 20, borderRadius: 5, objectFit: 'cover' }}
        />
      ) : (
        <span className="provider-dot" style={{ background: provider.color, width: 10, height: 10 }} />
      )}
      <span>{provider.name}</span>
    </div>
  );
}

export function MovieDetailModal({ movie, region, onClose, onVote }: MovieDetailModalProps) {
  const [details, setDetails] = useState<Movie>(movie);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setDetails(movie);
    setLoading(true);
    fetchMovieDetails(movie.id, region).then((enriched) => {
      if (active && enriched) setDetails(enriched);
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [movie, region]);

  const providers = details.providers;
  const hasAnyProvider =
    Boolean(providers?.flatrate.length) ||
    Boolean(providers?.rent.length) ||
    Boolean(providers?.buy.length);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          style={{ position: 'absolute', top: 14, right: 14, zIndex: 10, background: 'rgba(11,12,16,0.75)' }}
          aria-label="Close details"
        >
          <X size={18} />
        </button>

        {/* Top Header Banner */}
        <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 20, padding: '24px 24px 18px', alignItems: 'start' }}>
          <div style={{ width: 140, height: 204, borderRadius: 16, overflow: 'hidden', boxShadow: '0 14px 36px rgba(0,0,0,0.45)', flexShrink: 0 }}>
            <PosterArt movie={details} variant="thumb" />
          </div>

          <div style={{ paddingRight: 30 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              <span className="card-badge" style={{ padding: '4px 9px', fontSize: '0.76rem' }}>
                <Star size={12} color="#F5A623" fill="#F5A623" />
                {details.rating.toFixed(1)}
              </span>
              {details.certification && (
                <span className="card-badge" style={{ padding: '4px 9px', fontSize: '0.74rem' }}>
                  {details.certification}
                </span>
              )}
              {details.runtime > 0 && (
                <span className="card-badge" style={{ padding: '4px 9px', fontSize: '0.74rem' }}>
                  <Clock size={12} />
                  {formatRuntime(details.runtime)}
                </span>
              )}
              {details.year > 0 && (
                <span className="card-badge" style={{ padding: '4px 9px', fontSize: '0.74rem' }}>
                  {details.year}
                </span>
              )}
            </div>

            <h2 className="font-display" style={{ fontSize: '1.75rem', margin: '0 0 6px', lineHeight: 1.1 }}>
              {details.title}
            </h2>

            {details.tagline && (
              <p style={{ margin: '0 0 10px', fontStyle: 'italic', color: 'var(--amber-bright)', fontSize: '0.9rem' }}>
                “{details.tagline}”
              </p>
            )}

            <div className="chip-grid" style={{ marginBottom: 12 }}>
              {details.genres.map((g) => (
                <span key={g.id} className="filter-chip" style={{ fontSize: '0.74rem' }}>
                  {g.name}
                </span>
              ))}
            </div>

            {details.director && (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Directed by <strong style={{ color: 'var(--text-primary)' }}>{details.director}</strong>
              </div>
            )}
          </div>
        </div>

        <div style={{ padding: '0 24px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Overview */}
          <div>
            <div className="field-label">Synopsis</div>
            <p style={{ margin: 0, lineHeight: 1.6, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              {details.overview}
            </p>
          </div>

          {/* Where to Stream */}
          <div
            style={{
              padding: 16,
              borderRadius: 18,
              background: 'rgba(11, 12, 16, 0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--mint)' }}>
                <Tv size={14} />
                Where to Watch ({region})
              </span>
              {providers?.link && (
                <a
                  href={providers.link}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.76rem', color: 'var(--amber-bright)', textDecoration: 'none' }}
                >
                  Open on TMDB <ExternalLink size={12} />
                </a>
              )}
            </div>

            {loading && !hasAnyProvider ? (
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Checking streaming availability…</p>
            ) : !hasAnyProvider ? (
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                No streaming listings found for {region} yet. Try checking another region in Settings.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {providers!.flatrate.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6 }}>Stream (Subscription)</div>
                    <div className="chip-grid">
                      {providers!.flatrate.map((p) => (
                        <ProviderBadge key={`f-${p.id}`} provider={p} />
                      ))}
                    </div>
                  </div>
                )}
                {providers!.rent.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6 }}>Rent</div>
                    <div className="chip-grid">
                      {providers!.rent.slice(0, 5).map((p) => (
                        <ProviderBadge key={`r-${p.id}`} provider={p} />
                      ))}
                    </div>
                  </div>
                )}
                {providers!.buy.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6 }}>Buy</div>
                    <div className="chip-grid">
                      {providers!.buy.slice(0, 5).map((p) => (
                        <ProviderBadge key={`b-${p.id}`} provider={p} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: 12, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              Availability data powered by TMDB / JustWatch.
            </div>
          </div>

          {/* Cast */}
          {details.cast && details.cast.length > 0 && (
            <div>
              <div className="field-label">Starring</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 }}>
                {details.cast.map((c) => (
                  <div
                    key={c.name}
                    style={{
                      padding: '8px 11px',
                      borderRadius: 11,
                      background: 'rgba(255, 245, 224, 0.03)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{c.name}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{c.character}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
            {details.trailerKey ? (
              <a
                href={`https://www.youtube.com/watch?v=${details.trailerKey}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
                style={{ textDecoration: 'none' }}
              >
                <Play size={15} fill="currentColor" />
                Watch Trailer
              </a>
            ) : (
              <span />
            )}

            {onVote && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ color: 'var(--coral)', borderColor: 'rgba(242,95,92,0.4)' }}
                  onClick={() => {
                    onVote(details, 'no');
                    onClose();
                  }}
                >
                  Pass
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    onVote(details, 'yes');
                    onClose();
                  }}
                >
                  Watch It
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
