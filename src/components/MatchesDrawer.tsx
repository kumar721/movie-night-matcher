import { Check, Flame, Heart, Shuffle, Sparkles, X } from 'lucide-react';
import type { Movie, MovieMatchInfo, Participant } from '../types';
import { PosterArt } from './PosterArt';

interface MatchesDrawerProps {
  matches: MovieMatchInfo[];
  participants: Participant[];
  pickedMovieId: number | null;
  onClose: () => void;
  onInspectMovie: (movie: Movie) => void;
  onPickMovie: (movie: Movie) => void;
}

export function MatchesDrawer({
  matches,
  participants,
  pickedMovieId,
  onClose,
  onInspectMovie,
  onPickMovie,
}: MatchesDrawerProps) {
  const unanimous = matches.filter((m) => m.isUnanimous);
  const contenders = matches.filter((m) => !m.isUnanimous && m.yesVoterIds.length > 0);
  const participantMap = new Map(participants.map((p) => [p.id, p]));

  const handleRoulette = () => {
    const pool = unanimous.length > 0 ? unanimous : contenders.slice(0, 5);
    if (pool.length === 0) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    onPickMovie(chosen.movie);
  };

  const renderRow = (info: MovieMatchInfo) => {
    const isPicked = pickedMovieId === info.movie.id;
    const pct = Math.round(info.approvalRate * 100);
    return (
      <div
        key={info.movie.id}
        style={{
          display: 'flex',
          gap: 12,
          padding: 12,
          borderRadius: 16,
          background: isPicked
            ? 'rgba(52, 211, 153, 0.1)'
            : info.isUnanimous
            ? 'rgba(245, 166, 35, 0.08)'
            : 'rgba(255, 245, 224, 0.03)',
          border: `1px solid ${
            isPicked
              ? 'rgba(52, 211, 153, 0.45)'
              : info.isUnanimous
              ? 'rgba(245, 166, 35, 0.38)'
              : 'var(--border-subtle)'
          }`,
        }}
      >
        <button
          type="button"
          onClick={() => onInspectMovie(info.movie)}
          style={{
            width: 60,
            height: 88,
            borderRadius: 10,
            overflow: 'hidden',
            flexShrink: 0,
            border: 'none',
            padding: 0,
            background: 'none',
          }}
        >
          <PosterArt movie={info.movie} variant="thumb" />
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
            <button
              type="button"
              onClick={() => onInspectMovie(info.movie)}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                textAlign: 'left',
                fontWeight: 600,
                fontSize: '0.96rem',
                color: 'var(--text-primary)',
                lineHeight: 1.2,
              }}
            >
              {info.movie.title}
            </button>
            {info.isUnanimous && (
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: 'var(--mint-soft)',
                  color: 'var(--mint)',
                  flexShrink: 0,
                }}
              >
                Match
              </span>
            )}
          </div>

          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: '3px 0 8px' }}>
            {info.movie.year > 0 ? `${info.movie.year} • ` : ''}★ {info.movie.rating.toFixed(1)}
            {info.movie.providers?.flatrate[0] ? ` • ${info.movie.providers.flatrate[0].shortName}` : ''}
          </div>

          {/* Vote bar */}
          <div style={{ height: 4, borderRadius: 999, background: 'rgba(255,245,224,0.08)', overflow: 'hidden', marginBottom: 8 }}>
            <div
              style={{
                height: '100%',
                width: `${pct}%`,
                background: info.isUnanimous ? 'var(--mint)' : 'var(--amber)',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              {info.yesVoterIds.map((uid) => {
                const p = participantMap.get(uid);
                if (!p) return null;
                const isSuper = info.superVoterIds.includes(uid);
                return (
                  <span
                    key={uid}
                    title={`${p.name}${isSuper ? ' (Tonight!)' : ''}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      padding: '2px 6px',
                      borderRadius: 999,
                      background: `${p.color}24`,
                      border: `1px solid ${isSuper ? 'var(--amber-bright)' : `${p.color}66`}`,
                      fontSize: '0.7rem',
                    }}
                  >
                    {p.avatarEmoji}
                    {isSuper && <Flame size={10} color="var(--amber-bright)" />}
                  </span>
                );
              })}
            </div>

            <button
              type="button"
              className="btn-ghost"
              style={{
                padding: '4px 9px',
                fontSize: '0.74rem',
                color: isPicked ? 'var(--mint)' : 'var(--amber-bright)',
                background: isPicked ? 'var(--mint-soft)' : 'var(--amber-soft)',
              }}
              onClick={() => onPickMovie(info.movie)}
            >
              {isPicked ? (
                <>
                  <Check size={12} />
                  Picked
                </>
              ) : (
                'Pick'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 20px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Heart size={18} color="var(--amber-bright)" fill="var(--amber-bright)" />
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.35rem' }}>
              Matches &amp; Shortlist
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close shortlist">
            <X size={16} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {unanimous.length === 0 && contenders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 18px', color: 'var(--text-muted)' }}>
              <Sparkles size={28} style={{ opacity: 0.5, marginBottom: 10 }} />
              <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                No likes yet
              </div>
              <div style={{ fontSize: '0.86rem' }}>
                Start swiping right on movies you’d watch — unanimous matches appear right here.
              </div>
            </div>
          ) : (
            <>
              {unanimous.length > 0 && (
                <div>
                  <div className="field-label" style={{ color: 'var(--mint)' }}>
                    Unanimous Matches ({unanimous.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {unanimous.map(renderRow)}
                  </div>
                </div>
              )}

              {contenders.length > 0 && (
                <div>
                  <div className="field-label">Top Contenders ({contenders.length})</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {contenders.map(renderRow)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {(unanimous.length > 1 || contenders.length > 1) && (
          <div style={{ padding: 16, borderTop: '1px solid var(--border-subtle)' }}>
            <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={handleRoulette}>
              <Shuffle size={16} />
              {unanimous.length > 1 ? 'Pick Random Match' : 'Spin Surprise Pick'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
