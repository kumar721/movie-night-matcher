import { useRef, useState } from 'react';
import { Clock, Info, Star, Tv } from 'lucide-react';
import type { Movie, VoteType } from '../types';
import { formatRuntime } from '../services/matchUtils';
import { PosterArt } from './PosterArt';

interface SwipeCardProps {
  movie: Movie;
  isTop: boolean;
  stackIndex: number; // 0 = top, 1 = second, 2 = third
  exitDirection?: VoteType | null;
  onSwipe: (vote: VoteType) => void;
  onOpenInfo: (movie: Movie) => void;
}

const SWIPE_THRESHOLD = 105;
const SUPER_THRESHOLD = -110;

export function SwipeCard({ movie, isTop, stackIndex, exitDirection, onSwipe, onOpenInfo }: SwipeCardProps) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const startRef = useRef<{ x: number; y: number; time: number; pointerId: number } | null>(null);
  const movedRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTop || exitDirection) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY, time: performance.now(), pointerId: e.pointerId };
    movedRef.current = false;
    setDrag({ x: 0, y: 0, active: true });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.active || !startRef.current || e.pointerId !== startRef.current.pointerId) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > 6) movedRef.current = true;
    setDrag({ x: dx, y: dy, active: true });
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.active || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    const dt = Math.max(performance.now() - startRef.current.time, 1);
    const vx = dx / dt;
    const vy = dy / dt;
    startRef.current = null;

    if (dy < SUPER_THRESHOLD || (vy < -0.65 && dy < -50 && Math.abs(dx) < 90)) {
      setDrag({ x: 0, y: 0, active: false });
      onSwipe('super');
      return;
    }
    if (dx > SWIPE_THRESHOLD || (vx > 0.55 && dx > 42)) {
      setDrag({ x: 0, y: 0, active: false });
      onSwipe('yes');
      return;
    }
    if (dx < -SWIPE_THRESHOLD || (vx < -0.55 && dx < -42)) {
      setDrag({ x: 0, y: 0, active: false });
      onSwipe('no');
      return;
    }

    setDrag({ x: 0, y: 0, active: false });
    if (!movedRef.current) {
      onOpenInfo(movie);
    }
  };

  // Compute transform
  let transform = '';
  let opacity = 1;
  let transition = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease';

  if (exitDirection === 'yes') {
    transform = 'translate3d(135%, -30px, 0) rotate(20deg)';
    opacity = 0;
    transition = 'transform 0.36s cubic-bezier(0.4, 0, 1, 1), opacity 0.3s ease';
  } else if (exitDirection === 'no') {
    transform = 'translate3d(-135%, -30px, 0) rotate(-20deg)';
    opacity = 0;
    transition = 'transform 0.36s cubic-bezier(0.4, 0, 1, 1), opacity 0.3s ease';
  } else if (exitDirection === 'super') {
    transform = 'translate3d(0, -135%, 0) scale(1.04)';
    opacity = 0;
    transition = 'transform 0.38s cubic-bezier(0.4, 0, 1, 1), opacity 0.3s ease';
  } else if (isTop) {
    const rotate = drag.x * 0.055;
    transform = `translate3d(${drag.x}px, ${drag.y * 0.85}px, 0) rotate(${rotate}deg)`;
    if (drag.active) transition = 'none';
  } else {
    const scale = 1 - stackIndex * 0.045;
    const translateY = stackIndex * 14;
    transform = `translate3d(0, ${translateY}px, 0) scale(${scale})`;
    opacity = stackIndex === 1 ? 0.9 : 0.65;
  }

  const yesOpacity = Math.min(Math.max(drag.x / 95, 0), 1);
  const noOpacity = Math.min(Math.max(-drag.x / 95, 0), 1);
  const superOpacity = Math.min(Math.max((-drag.y - 30) / 85, 0), 1) * (Math.abs(drag.x) < 110 ? 1 : 0.25);

  const flatrate = movie.providers?.flatrate ?? [];
  const runtimeLabel = formatRuntime(movie.runtime);

  return (
    <div
      className="swipe-card"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      style={{
        transform,
        opacity,
        transition,
        zIndex: 10 - stackIndex,
        pointerEvents: isTop ? 'auto' : 'none',
      }}
    >
      <div className="swipe-card-bg">
        <PosterArt movie={movie} variant="card" />
        <div className="card-scrim" />

        {/* Dynamic Stamps */}
        {isTop && (
          <>
            <div className="swipe-stamp stamp-yes" style={{ opacity: exitDirection === 'yes' ? 1 : yesOpacity }}>
              Watch
            </div>
            <div className="swipe-stamp stamp-no" style={{ opacity: exitDirection === 'no' ? 1 : noOpacity }}>
              Pass
            </div>
            <div className="swipe-stamp stamp-super" style={{ opacity: exitDirection === 'super' ? 1 : superOpacity }}>
              Tonight!
            </div>
          </>
        )}

        {/* Top badges */}
        <div className="card-top-badges">
          <div className="card-badge">
            <Star size={13} color="#F5A623" fill="#F5A623" />
            <span className="tabular-nums">{movie.rating.toFixed(1)}</span>
          </div>

          <button
            type="button"
            className="card-info-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenInfo(movie);
            }}
            title="Movie details & where to stream (I)"
          >
            <Info size={16} />
          </button>
        </div>

        {/* Bottom info */}
        <div className="card-content">
          <h2 className="card-title">{movie.title}</h2>

          <div className="card-meta">
            {movie.year > 0 && <span className="tabular-nums">{movie.year}</span>}
            {runtimeLabel && (
              <>
                <span style={{ opacity: 0.4 }}>•</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12} />
                  {runtimeLabel}
                </span>
              </>
            )}
            {movie.genres.slice(0, 2).map((g) => (
              <span key={g.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ opacity: 0.4 }}>•</span>
                <span>{g.name}</span>
              </span>
            ))}
          </div>

          <p className="card-overview">{movie.overview}</p>

          <div className="card-providers-row">
            {flatrate.length > 0 ? (
              flatrate.slice(0, 4).map((p) => (
                <span key={p.id} className="provider-pill">
                  <span className="provider-dot" style={{ background: p.color }} />
                  {p.shortName}
                </span>
              ))
            ) : (
              <span className="provider-pill" style={{ opacity: 0.78 }}>
                <Tv size={11} />
                Tap info for streaming
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
