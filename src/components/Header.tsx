import { Copy, Film, Heart, LogOut, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { BackendStatus, Room } from '../types';

interface HeaderProps {
  room: Room | null;
  status: BackendStatus;
  matchCount: number;
  unanimousCount: number;
  onGoHome: () => void;
  onCopyCode: () => void;
  onOpenMatches: () => void;
  onOpenSettings: () => void;
  onLeaveRoom: () => void;
}

export function Header({
  room,
  status,
  matchCount,
  unanimousCount,
  onGoHome,
  onCopyCode,
  onOpenMatches,
  onOpenSettings,
  onLeaveRoom,
}: HeaderProps) {
  const isLive = status.tmdbConfigured && status.firebaseConfigured;
  const partialLive = status.tmdbConfigured || status.firebaseConfigured;

  return (
    <header className="app-header">
      <button type="button" className="header-brand" onClick={onGoHome} title="Back to Lobby">
        <span className="brand-mark">
          <Film size={18} strokeWidth={2.4} />
        </span>
        <span>
          <span className="brand-title" style={{ display: 'block' }}>
            Movie Night Matcher
          </span>
          <span className="brand-sub" style={{ display: 'block' }}>
            Swipe • Match • Stream
          </span>
        </span>
      </button>

      <div className="header-actions">
        {room && (
          <>
            <button type="button" className="pill-btn amber" onClick={onCopyCode} title="Copy room code">
              <span className="tabular-nums" style={{ letterSpacing: '0.1em', fontWeight: 700 }}>
                {room.id}
              </span>
              <Copy size={13} />
            </button>

            <button
              type="button"
              className={`pill-btn ${unanimousCount > 0 ? 'mint' : ''}`}
              onClick={onOpenMatches}
              title="Open Matches & Shortlist"
            >
              <Heart size={14} fill={unanimousCount > 0 ? 'currentColor' : 'none'} />
              <span>Matches</span>
              {matchCount > 0 && <span className="badge-count tabular-nums">{matchCount}</span>}
            </button>

            <button type="button" className="icon-btn" onClick={onLeaveRoom} title="Leave room">
              <LogOut size={16} />
            </button>
          </>
        )}

        <button
          type="button"
          className="pill-btn"
          onClick={onOpenSettings}
          title="Configure TMDB API & Firebase"
        >
          <span className={`status-dot ${isLive ? 'live' : ''}`} />
          <span>
            {isLive ? 'TMDB + Firebase' : partialLive ? (status.tmdbConfigured ? 'TMDB Live' : 'Firebase Live') : 'Demo Mode'}
          </span>
          {!isLive ? <Sparkles size={13} color="var(--amber-bright)" /> : <SlidersHorizontal size={13} />}
        </button>
      </div>
    </header>
  );
}
