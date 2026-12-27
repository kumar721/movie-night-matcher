import { useState } from 'react';
import type { Movie } from '../types';
import { getPosterMood, getTmdbImageUrl } from '../utils/posterPalette';

interface PosterArtProps {
  movie: Movie;
  variant?: 'card' | 'thumb' | 'hero';
  className?: string;
}

function PosterMotif({ motif, accent }: { motif: NonNullable<Movie['posterMood']>['motif']; accent: string }) {
  switch (motif) {
    case 'rings':
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.34 }}>
          <circle cx="150" cy="175" r="118" fill="none" stroke={accent} strokeWidth="1.2" />
          <circle cx="150" cy="175" r="88" fill="none" stroke={accent} strokeWidth="0.9" strokeDasharray="6 6" />
          <circle cx="150" cy="175" r="56" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.5" />
          <circle cx="150" cy="175" r="18" fill={accent} fillOpacity="0.28" />
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.42 }}>
          <defs>
            <linearGradient id="sunG" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.65" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="150" cy="185" r="78" fill="url(#sunG)" />
          <line x1="20" y1="215" x2="280" y2="215" stroke={accent} strokeWidth="1.2" strokeOpacity="0.7" />
          <line x1="45" y1="230" x2="255" y2="230" stroke={accent} strokeWidth="0.8" strokeOpacity="0.45" />
          <line x1="80" y1="246" x2="220" y2="246" stroke={accent} strokeWidth="0.8" strokeOpacity="0.25" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.34 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={`M -10 ${120 + i * 26} Q 75 ${90 + i * 26}, 150 ${120 + i * 26} T 310 ${120 + i * 26}`}
              fill="none"
              stroke={accent}
              strokeWidth={i === 2 ? 1.8 : 1}
              strokeOpacity={0.85 - i * 0.11}
            />
          ))}
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.36 }}>
          <path d="M 55 340 V 170 A 95 95 0 0 1 245 170 V 340" fill="none" stroke={accent} strokeWidth="1.4" />
          <path d="M 85 340 V 176 A 65 65 0 0 1 215 176 V 340" fill={accent} fillOpacity="0.09" stroke={accent} strokeWidth="1" />
          <circle cx="150" cy="140" r="24" fill={accent} fillOpacity="0.24" />
        </svg>
      );
    case 'diagonal':
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.32 }}>
          <polygon points="-20,260 320,80 320,165 -20,345" fill={accent} fillOpacity="0.16" />
          <line x1="-20" y1="242" x2="320" y2="62" stroke={accent} strokeWidth="1.4" />
          <line x1="-20" y1="362" x2="320" y2="182" stroke={accent} strokeWidth="0.9" strokeDasharray="8 6" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.36 }}>
          <polygon points="150,70 250,245 50,245" fill={accent} fillOpacity="0.09" stroke={accent} strokeWidth="1.4" />
          <polygon points="150,115 215,230 85,230" fill="none" stroke={accent} strokeWidth="0.9" />
          <circle cx="150" cy="188" r="14" fill={accent} fillOpacity="0.32" />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.25 }}>
          {[60, 120, 180, 240].map((x) => (
            <line key={`v${x}`} x1={x} y1="40" x2={x} y2="300" stroke={accent} strokeWidth="0.8" />
          ))}
          {[60, 120, 180, 240, 300].map((y) => (
            <line key={`h${y}`} x1="30" y1={y} x2="270" y2={y} stroke={accent} strokeWidth="0.8" />
          ))}
          <rect x="120" y="120" width="60" height="60" fill={accent} fillOpacity="0.28" />
        </svg>
      );
    case 'spotlight':
    default:
      return (
        <svg viewBox="0 0 300 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.36 }}>
          <defs>
            <radialGradient id="spotG" cx="50%" cy="32%" r="45%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.5" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="420" fill="url(#spotG)" />
          <polygon points="150,20 280,320 20,320" fill={accent} fillOpacity="0.06" stroke={accent} strokeWidth="0.8" />
        </svg>
      );
  }
}

export function PosterArt({ movie, variant = 'card', className = '' }: PosterArtProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const mood = getPosterMood(movie);
  const tmdbUrl = getTmdbImageUrl(variant === 'thumb' ? movie.posterPath : movie.posterPath ?? movie.backdropPath, variant === 'thumb' ? 'w342' : 'w500');
  const showImage = Boolean(tmdbUrl) && !imgFailed;

  if (showImage && tmdbUrl) {
    return (
      <div
        className={className}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background: mood.bg,
          overflow: 'hidden',
        }}
      >
        <img
          src={tmdbUrl}
          alt={movie.title}
          loading="eager"
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center top',
            opacity: imgLoaded ? 1 : 0,
            transition: 'opacity 0.28s ease',
            pointerEvents: 'none',
          }}
        />
      </div>
    );
  }

  // Bespoke editorial cinema poster fallback
  const isThumb = variant === 'thumb';
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: mood.bg,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: isThumb ? 'flex-end' : 'space-between',
        padding: isThumb ? '10px' : variant === 'hero' ? '24px' : '22px',
      }}
    >
      <PosterMotif motif={mood.motif} accent={mood.accent} />

      {/* Subtle cinema frame line */}
      {!isThumb && (
        <div
          style={{
            position: 'absolute',
            inset: 14,
            border: `1px solid ${mood.accent}28`,
            borderRadius: 16,
            pointerEvents: 'none',
          }}
        />
      )}

      {!isThumb && (
        <div style={{ position: 'relative', zIndex: 2, marginTop: 42, textAlign: 'center', padding: '0 10px' }}>
          <div
            style={{
              fontSize: '0.66rem',
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: mood.accent,
              fontWeight: 600,
              marginBottom: 12,
              opacity: 0.92,
            }}
          >
            {movie.director ? `A FILM BY ${movie.director.toUpperCase()}` : `${movie.genres[0]?.name ?? 'FEATURE'} • ${movie.year}`}
          </div>
          <div
            className="font-display"
            style={{
              fontSize: movie.title.length > 26 ? '1.85rem' : movie.title.length > 16 ? '2.25rem' : '2.7rem',
              fontWeight: 700,
              lineHeight: 1.03,
              color: mood.ink,
              textShadow: '0 8px 30px rgba(0,0,0,0.45)',
              letterSpacing: '-0.02em',
            }}
          >
            {movie.title}
          </div>
          {movie.tagline && variant === 'card' && (
            <div
              style={{
                marginTop: 12,
                fontSize: '0.78rem',
                fontStyle: 'italic',
                color: `${mood.ink}b0`,
                maxWidth: 260,
                marginInline: 'auto',
                lineHeight: 1.35,
              }}
            >
              “{movie.tagline}”
            </div>
          )}
        </div>
      )}

      {isThumb && (
        <div
          className="font-display"
          style={{
            position: 'relative',
            zIndex: 2,
            fontSize: '0.78rem',
            fontWeight: 700,
            lineHeight: 1.12,
            color: mood.ink,
            textShadow: '0 2px 8px rgba(0,0,0,0.7)',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {movie.title}
        </div>
      )}

      {!isThumb && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            justifyContent: 'center',
            gap: 10,
            marginBottom: variant === 'card' ? 148 : 10,
            opacity: 0.72,
          }}
        >
          <span
            style={{
              fontSize: '0.66rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: mood.accent,
              fontWeight: 600,
            }}
          >
            {movie.year} • {movie.genres.slice(0, 2).map((g) => g.name).join(' / ')}
          </span>
        </div>
      )}
    </div>
  );
}
