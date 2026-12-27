import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Flame,
  Heart,
  Info,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import type { Movie, MovieMatchInfo, Room, VoteType } from '../types';
import { SwipeCard } from './SwipeCard';
import { PosterArt } from './PosterArt';

interface SwipeDeckProps {
  room: Room;
  movies: Movie[];
  currentUserId: string;
  matches: MovieMatchInfo[];
  isLoadingMore: boolean;
  canLoadMore: boolean;
  onVote: (movie: Movie, vote: VoteType) => void;
  onUndo: (movieId: number) => void;
  onOpenInfo: (movie: Movie) => void;
  onOpenMatches: () => void;
  onLoadMore: () => void;
  onPickWinner: (movie: Movie) => void;
  onAddBotFriend: () => void;
}

export function SwipeDeck({
  room,
  movies,
  currentUserId,
  matches,
  isLoadingMore,
  canLoadMore,
  onVote,
  onUndo,
  onOpenInfo,
  onOpenMatches,
  onLoadMore,
  onPickWinner,
  onAddBotFriend,
}: SwipeDeckProps) {
  const [exiting, setExiting] = useState<{ id: number; vote: VoteType } | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const animatingRef = useRef(false);

  const participants = Object.values(room.participants);

  // Movies the current user hasn't voted on yet
  const remainingMovies = movies.filter((m) => !room.votes[String(m.id)]?.[currentUserId]);
  const totalCount = Math.max(movies.length, 1);
  const votedCount = movies.length - remainingMovies.length;
  const progressPct = Math.min((votedCount / totalCount) * 100, 100);

  const currentMovie = remainingMovies[0] ?? null;
  const visibleStack = remainingMovies.slice(0, 3);

  const triggerSwipe = useCallback(
    (vote: VoteType) => {
      if (!currentMovie || animatingRef.current) return;
      animatingRef.current = true;
      setExiting({ id: currentMovie.id, vote });

      window.setTimeout(() => {
        setHistory((prev) => [...prev, currentMovie.id]);
        onVote(currentMovie, vote);
        setExiting(null);
        animatingRef.current = false;
      }, 280);
    },
    [currentMovie, onVote]
  );

  const triggerUndo = useCallback(() => {
    if (animatingRef.current) return;
    const lastId = history[history.length - 1];
    if (lastId === undefined) return;
    setHistory((prev) => prev.slice(0, -1));
    onUndo(lastId);
  }, [history, onUndo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('.modal-backdrop, .drawer-backdrop')) return;

      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        triggerSwipe('no');
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        triggerSwipe('yes');
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        triggerSwipe('super');
      } else if (e.key.toLowerCase() === 'z' || e.key === 'Backspace') {
        e.preventDefault();
        triggerUndo();
      } else if (e.key.toLowerCase() === 'i' && currentMovie) {
        e.preventDefault();
        onOpenInfo(currentMovie);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerSwipe, triggerUndo, currentMovie, onOpenInfo]);

  const handleRoulette = () => {
    const pool = matches.filter((m) => m.isUnanimous);
    const candidates = pool.length > 0 ? pool : matches.slice(0, 5);
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    onPickWinner(pick.movie);
  };

  // Deck Complete State
  if (!currentMovie) {
    const unanimous = matches.filter((m) => m.isUnanimous);
    const topPick = unanimous[0] ?? matches[0] ?? null;

    return (
      <main className="deck-page" style={{ justifyContent: 'center', paddingTop: 32 }}>
        <div className="ticket-card" style={{ maxWidth: 520, width: '100%', textAlign: 'center' }}>
          <div className="landing-hero-eyebrow" style={{ marginBottom: 14 }}>
            <Trophy size={13} />
            <span>Deck Complete</span>
          </div>

          <h2 className="font-display" style={{ fontSize: '2rem', margin: '0 0 8px' }}>
            {unanimous.length > 0
              ? `You matched on ${unanimous.length} ${unanimous.length === 1 ? 'movie' : 'movies'}!`
              : 'Here are your room’s top picks'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '0 0 22px' }}>
            {topPick
              ? 'Crown tonight’s feature, spin the roulette wheel, or deal another fresh batch of films.'
              : 'No matches yet — load more movies or adjust your room filters!'}
          </p>

          {topPick && (
            <div
              style={{
                display: 'flex',
                gap: 16,
                padding: 14,
                borderRadius: 18,
                background: 'rgba(11, 12, 16, 0.55)',
                border: `1px solid ${topPick.isUnanimous ? 'rgba(52, 211, 153, 0.4)' : 'var(--border-strong)'}`,
                textAlign: 'left',
                marginBottom: 22,
                alignItems: 'center',
              }}
            >
              <div style={{ width: 84, height: 120, borderRadius: 12, overflow: 'hidden', flexShrink: 0 }}>
                <PosterArt movie={topPick.movie} variant="thumb" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: topPick.isUnanimous ? 'var(--mint)' : 'var(--amber-bright)',
                    marginBottom: 4,
                  }}
                >
                  {topPick.isUnanimous ? 'Unanimous Match' : 'Top Contender'}
                </div>
                <div className="font-display" style={{ fontSize: '1.3rem', fontWeight: 600, marginBottom: 4 }}>
                  {topPick.movie.title}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
                  {topPick.yesVoterIds.length}/{topPick.totalParticipants} want to watch • ★ {topPick.movie.rating.toFixed(1)}
                </div>
                <button type="button" className="btn-primary" style={{ padding: '8px 14px', fontSize: '0.84rem' }} onClick={() => onPickWinner(topPick.movie)}>
                  <Sparkles size={14} />
                  Let’s Watch This
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            {matches.length > 1 && (
              <button type="button" className="btn-primary" onClick={handleRoulette}>
                <Shuffle size={16} />
                Surprise Pick
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={onOpenMatches}>
              <Heart size={16} />
              View Shortlist ({matches.length})
            </button>
            {canLoadMore && (
              <button type="button" className="btn-secondary" onClick={onLoadMore} disabled={isLoadingMore}>
                <RefreshCw size={15} />
                {isLoadingMore ? 'Dealing…' : 'Deal More Movies'}
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="deck-page">
      {/* Top status bar */}
      <div className="deck-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="avatar-stack">
            {participants.slice(0, 5).map((p) => {
              const hasVoted = Boolean(room.votes[String(currentMovie.id)]?.[p.id]);
              return (
                <div key={p.id} className="avatar-stack-item" title={`${p.name}${hasVoted ? ' voted!' : ' voting…'}`}>
                  <div
                    className="avatar-circle sm"
                    style={{ background: `${p.color}30`, borderColor: p.color }}
                  >
                    {p.avatarEmoji}
                  </div>
                  {hasVoted && (
                    <span className="voted-indicator">
                      <Check size={8} color="#0b0c10" strokeWidth={4} />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {participants.length === 1 && (
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: '4px 8px', fontSize: '0.76rem', color: 'var(--amber-bright)' }}
              onClick={onAddBotFriend}
            >
              <UserPlus size={13} />
              Add Bot Friend
            </button>
          )}
        </div>

        <div className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
          {Math.min(votedCount + 1, movies.length)} / {movies.length}
        </div>
      </div>

      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Card Stack */}
      <div className="card-stage">
        {[...visibleStack].reverse().map((movie, revIdx) => {
          const stackIndex = visibleStack.length - 1 - revIdx;
          const isTop = stackIndex === 0;
          const exitDir = exiting?.id === movie.id ? exiting.vote : null;
          return (
            <SwipeCard
              key={movie.id}
              movie={movie}
              isTop={isTop}
              stackIndex={stackIndex}
              exitDirection={exitDir}
              onSwipe={triggerSwipe}
              onOpenInfo={onOpenInfo}
            />
          );
        })}
      </div>

      {/* Tactile Action Dock */}
      <div className="action-dock">
        <button
          type="button"
          className="dock-btn sm"
          onClick={triggerUndo}
          disabled={history.length === 0}
          title="Undo last swipe (Z)"
        >
          <RotateCcw size={18} />
        </button>

        <button
          type="button"
          className="dock-btn lg pass"
          onClick={() => triggerSwipe('no')}
          title="Pass (← / A)"
        >
          <X size={30} strokeWidth={2.6} />
        </button>

        <button
          type="button"
          className="dock-btn md super"
          onClick={() => triggerSwipe('super')}
          title="Must Watch Tonight! (↑ / W)"
        >
          <Flame size={24} />
        </button>

        <button
          type="button"
          className="dock-btn lg watch"
          onClick={() => triggerSwipe('yes')}
          title="Watch (→ / D)"
        >
          <Heart size={28} strokeWidth={2.4} />
        </button>

        <button
          type="button"
          className="dock-btn sm"
          onClick={() => onOpenInfo(currentMovie)}
          title="Details & Where to Stream (I)"
        >
          <Info size={18} />
        </button>
      </div>

      <div className="kbd-hint-row">
        <span>
          <span className="kbd">←</span>Pass
        </span>
        <span>
          <span className="kbd">↑</span>Tonight!
        </span>
        <span>
          <span className="kbd">→</span>Watch
        </span>
        <span>
          <span className="kbd">Z</span>Undo
        </span>
        <span>
          <span className="kbd">I</span>Details
        </span>
      </div>
    </main>
  );
}
