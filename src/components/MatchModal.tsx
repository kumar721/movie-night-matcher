import { useEffect, useRef } from 'react';
import { Copy, Flame, Play, Sparkles, Tv, X } from 'lucide-react';
import type { Movie, Participant } from '../types';
import { launchMatchConfetti } from '../utils/confetti';
import { formatRuntime } from '../services/matchUtils';
import { PosterArt } from './PosterArt';

interface MatchModalProps {
  movie: Movie;
  participants: Participant[];
  superVoterIds: string[];
  isPicked?: boolean;
  onKeepSwiping: () => void;
  onPickThis: () => void;
  onCopyPlan: () => void;
}

export function MatchModal({
  movie,
  participants,
  superVoterIds,
  isPicked = false,
  onKeepSwiping,
  onPickThis,
  onCopyPlan,
}: MatchModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    return launchMatchConfetti(canvasRef.current);
  }, [movie.id]);

  const flatrate = movie.providers?.flatrate ?? [];

  return (
    <>
      <canvas ref={canvasRef} className="match-confetti-canvas" />
      <div className="modal-backdrop" style={{ zIndex: 90 }} onClick={onKeepSwiping}>
        <div
          className="modal-panel"
          style={{
            maxWidth: 460,
            textAlign: 'center',
            padding: '28px 24px 24px',
            borderColor: 'rgba(245, 166, 35, 0.45)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="icon-btn"
            style={{ position: 'absolute', top: 14, right: 14 }}
            onClick={onKeepSwiping}
            aria-label="Close"
          >
            <X size={16} />
          </button>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 999,
              background: isPicked ? 'var(--mint-soft)' : 'var(--amber-soft)',
              border: `1px solid ${isPicked ? 'rgba(52,211,153,0.45)' : 'rgba(245,166,35,0.45)'}`,
              color: isPicked ? 'var(--mint)' : 'var(--amber-bright)',
              fontSize: '0.76rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 12,
            }}
          >
            <Sparkles size={13} />
            {isPicked ? 'Tonight’s Feature Locked!' : 'It’s a Match!'}
          </div>

          <h2 className="font-display" style={{ fontSize: '2rem', margin: '0 0 6px', lineHeight: 1.08 }}>
            {movie.title}
          </h2>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 18 }}>
            {movie.year > 0 ? movie.year : ''}
            {movie.runtime > 0 ? ` • ${formatRuntime(movie.runtime)}` : ''}
            {` • ★ ${movie.rating.toFixed(1)}`}
          </div>

          {/* Poster */}
          <div
            style={{
              width: 176,
              height: 256,
              margin: '0 auto 18px',
              borderRadius: 18,
              overflow: 'hidden',
              boxShadow: '0 18px 46px rgba(245, 166, 35, 0.25), 0 8px 24px rgba(0,0,0,0.6)',
              border: '1px solid rgba(255, 245, 224, 0.2)',
            }}
          >
            <PosterArt movie={movie} variant="hero" />
          </div>

          {/* Matched squad */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
            {participants.map((p) => {
              const isSuper = superVoterIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 10px 4px 4px',
                    borderRadius: 999,
                    background: isSuper ? 'rgba(245,166,35,0.16)' : 'rgba(52,211,153,0.12)',
                    border: `1px solid ${isSuper ? 'rgba(245,166,35,0.45)' : 'rgba(52,211,153,0.35)'}`,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                >
                  <span
                    className="avatar-circle sm"
                    style={{ width: 24, height: 24, fontSize: '0.78rem', background: `${p.color}30`, borderColor: p.color }}
                  >
                    {p.avatarEmoji}
                  </span>
                  <span>{p.name}</span>
                  {isSuper && <Flame size={12} color="var(--amber-bright)" />}
                </div>
              );
            })}
          </div>

          {/* Streaming */}
          {flatrate.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: 8,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Tv size={12} />
                Streaming On
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 7, flexWrap: 'wrap' }}>
                {flatrate.map((p) => (
                  <span key={p.id} className="provider-pill">
                    <span className="provider-dot" style={{ background: p.color }} />
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={isPicked ? onCopyPlan : onPickThis}>
              {isPicked ? (
                <>
                  <Copy size={16} />
                  Copy Watch Plan for Group Chat
                </>
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  Let’s Watch This Tonight!
                </>
              )}
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button type="button" className="btn-secondary" style={{ fontSize: '0.84rem', padding: '10px 12px' }} onClick={onCopyPlan}>
                <Copy size={14} />
                Share Plan
              </button>
              <button type="button" className="btn-secondary" style={{ fontSize: '0.84rem', padding: '10px 12px' }} onClick={onKeepSwiping}>
                Keep Swiping
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
