import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Flame,
  Plus,
  Trash2,
  Tv,
  Users,
} from 'lucide-react';
import { AVATAR_COLORS, AVATAR_EMOJIS, GENRES, PROVIDER_LIST, REGIONS } from '../data/demoMovies';
import type { Genre, RecentRoomRef, RoomFilters } from '../types';
import type { SavedUserProfile } from '../services/matchUtils';

interface LandingViewProps {
  profile: SavedUserProfile;
  genres: Genre[];
  recentRooms: RecentRoomRef[];
  initialJoinCode?: string;
  isBusy: boolean;
  error: string | null;
  onUpdateProfile: (profile: SavedUserProfile) => void;
  onCreateRoom: (roomName: string, filters: RoomFilters) => Promise<void>;
  onJoinRoom: (roomCode: string) => Promise<void>;
  onRemoveRecent: (roomId: string) => void;
}

const DEFAULT_FILTERS: RoomFilters = {
  genreIds: [],
  providerIds: [],
  minRating: 6.5,
  decade: 'all',
  region: 'US',
  sortBy: 'popularity.desc',
};

export function LandingView({
  profile,
  genres,
  recentRooms,
  initialJoinCode = '',
  isBusy,
  error,
  onUpdateProfile,
  onCreateRoom,
  onJoinRoom,
  onRemoveRecent,
}: LandingViewProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialJoinCode ? 'join' : 'create');
  const [roomName, setRoomName] = useState('Friday Movie Night');
  const [joinCode, setJoinCode] = useState(initialJoinCode.toUpperCase());
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<RoomFilters>(DEFAULT_FILTERS);
  const [localError, setLocalError] = useState<string | null>(null);

  const genreList = genres.length > 0 ? genres.slice(0, 12) : GENRES;

  const toggleGenre = (id: number) => {
    setFilters((prev) => ({
      ...prev,
      genreIds: prev.genreIds.includes(id) ? prev.genreIds.filter((g) => g !== id) : [...prev.genreIds, id],
    }));
  };

  const toggleProvider = (id: number) => {
    setFilters((prev) => ({
      ...prev,
      providerIds: prev.providerIds.includes(id)
        ? prev.providerIds.filter((p) => p !== id)
        : [...prev.providerIds, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!profile.name.trim()) {
      setLocalError('Add your nickname so friends know whose votes match.');
      return;
    }
    if (tab === 'create') {
      await onCreateRoom(roomName, filters);
    } else {
      const clean = joinCode.trim().toUpperCase();
      if (clean.length < 4) {
        setLocalError('Enter the 6-letter room code shared by your host.');
        return;
      }
      await onJoinRoom(clean);
    }
  };

  const activeFilterCount =
    filters.genreIds.length +
    filters.providerIds.length +
    (filters.decade !== 'all' ? 1 : 0) +
    (filters.minRating > 6.5 ? 1 : 0);

  return (
    <main className="landing-container">
      {/* Left: Editorial Hero */}
      <div>
        <div className="landing-hero-eyebrow">
          <Clapperboard size={13} />
          <span>No more 45-minute scrolling debates</span>
        </div>

        <h1 className="landing-title">
          Swipe together until everyone <em>matches.</em>
        </h1>

        <p className="landing-copy">
          Spin up a private screening room, share a 6-letter ticket code, and flick through movies
          tailored to your streaming apps. The moment the whole room says yes, it’s showtime.
        </p>

        <div className="feature-strip">
          <div className="feature-tile">
            <Users size={18} color="var(--amber-bright)" />
            <div className="feature-tile-title">Live Rooms</div>
            <div className="feature-tile-desc">Real-time sync via Firebase Firestore across every phone.</div>
          </div>
          <div className="feature-tile">
            <Flame size={18} color="var(--coral)" />
            <div className="feature-tile-title">Unanimous Match</div>
            <div className="feature-tile-desc">Instant confetti alert plus Must-Watch super votes.</div>
          </div>
          <div className="feature-tile">
            <Tv size={18} color="var(--mint)" />
            <div className="feature-tile-title">Where to Stream</div>
            <div className="feature-tile-desc">See Netflix, Max, Disney+, Prime &amp; rental options via TMDB.</div>
          </div>
        </div>

        {recentRooms.length > 0 && (
          <div>
            <div className="field-label" style={{ marginBottom: 8 }}>
              Recent Rooms
            </div>
            <div className="recent-rooms-list">
              {recentRooms.map((r) => (
                <div key={r.id} className="recent-room-row">
                  <button
                    type="button"
                    onClick={() => {
                      if (!profile.name.trim()) {
                        setTab('join');
                        setJoinCode(r.id);
                        setLocalError('Add your nickname above, then rejoin your room.');
                        return;
                      }
                      onJoinRoom(r.id);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      flex: 1,
                      textAlign: 'left',
                    }}
                  >
                    <span
                      className="tabular-nums"
                      style={{
                        padding: '4px 9px',
                        borderRadius: 8,
                        background: 'var(--amber-soft)',
                        color: 'var(--amber-bright)',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                      }}
                    >
                      {r.id}
                    </span>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.name}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                      {r.backend === 'firebase' ? 'Live' : 'Local'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: 6 }}
                    onClick={() => onRemoveRecent(r.id)}
                    title="Remove from recent"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Interactive Room Panel */}
      <form className="panel-card" onSubmit={handleSubmit}>
        <div className="mode-tabs">
          <button
            type="button"
            className={`mode-tab ${tab === 'create' ? 'active' : ''}`}
            onClick={() => {
              setTab('create');
              setLocalError(null);
            }}
          >
            <Plus size={16} />
            Create Room
          </button>
          <button
            type="button"
            className={`mode-tab ${tab === 'join' ? 'active' : ''}`}
            onClick={() => {
              setTab('join');
              setLocalError(null);
            }}
          >
            <ArrowRight size={16} />
            Join Room
          </button>
        </div>

        {/* User profile */}
        <div style={{ marginBottom: 18 }}>
          <label className="field-label" htmlFor="nickname-input">
            Your Name
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="avatar-circle" style={{ background: `${profile.color}28`, borderColor: profile.color }}>
              {profile.avatarEmoji}
            </div>
            <input
              id="nickname-input"
              className="text-input"
              placeholder="e.g. Jordan"
              maxLength={24}
              value={profile.name}
              onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
            <div className="avatar-row">
              {AVATAR_EMOJIS.slice(0, 6).map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className={`emoji-chip ${profile.avatarEmoji === emoji ? 'active' : ''}`}
                  onClick={() => onUpdateProfile({ ...profile, avatarEmoji: emoji })}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="avatar-row">
              {AVATAR_COLORS.slice(0, 6).map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`color-swatch ${profile.color === color ? 'active' : ''}`}
                  style={{ background: color }}
                  onClick={() => onUpdateProfile({ ...profile, color })}
                  aria-label={`Choose color ${color}`}
                />
              ))}
            </div>
          </div>
        </div>

        {tab === 'create' ? (
          <>
            <div style={{ marginBottom: 16 }}>
              <label className="field-label" htmlFor="room-name-input">
                Room Name
              </label>
              <input
                id="room-name-input"
                className="text-input"
                placeholder="Sunday Sci-Fi Night"
                maxLength={40}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label className="field-label">Streaming Services (Optional)</label>
              <div className="chip-grid">
                {PROVIDER_LIST.slice(0, 7).map((p) => {
                  const selected = filters.providerIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`filter-chip ${selected ? 'selected' : ''}`}
                      onClick={() => toggleProvider(p.id)}
                    >
                      <span className="provider-dot" style={{ background: p.color }} />
                      {p.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowFilters((s) => !s)}
              style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12, paddingInline: 8 }}
            >
              <span>
                Fine-tune Genres, Era &amp; Region
                {activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ''}
              </span>
              {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showFilters && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: 'rgba(11, 12, 16, 0.5)',
                  border: '1px solid var(--border-subtle)',
                  marginBottom: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div>
                  <label className="field-label">Genres</label>
                  <div className="chip-grid">
                    {genreList.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        className={`filter-chip ${filters.genreIds.includes(g.id) ? 'selected' : ''}`}
                        onClick={() => toggleGenre(g.id)}
                      >
                        {g.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="field-label" htmlFor="decade-select">
                      Era
                    </label>
                    <select
                      id="decade-select"
                      className="select-input"
                      style={{ padding: '9px 11px', fontSize: '0.86rem' }}
                      value={filters.decade}
                      onChange={(e) => setFilters({ ...filters, decade: e.target.value as RoomFilters['decade'] })}
                    >
                      <option value="all">Any Era</option>
                      <option value="2020s">2020s</option>
                      <option value="2010s">2010s</option>
                      <option value="2000s">2000s</option>
                      <option value="1990s">1990s</option>
                      <option value="classic">Classics (&lt;1990)</option>
                    </select>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="region-select">
                      Region
                    </label>
                    <select
                      id="region-select"
                      className="select-input"
                      style={{ padding: '9px 11px', fontSize: '0.86rem' }}
                      value={filters.region}
                      onChange={(e) => setFilters({ ...filters, region: e.target.value })}
                    >
                      {REGIONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="field-label" htmlFor="rating-range">
                      Min Rating: {filters.minRating.toFixed(1)}★
                    </label>
                    <input
                      id="rating-range"
                      type="range"
                      min={0}
                      max={8.5}
                      step={0.5}
                      value={filters.minRating}
                      onChange={(e) => setFilters({ ...filters, minRating: Number(e.target.value) })}
                      style={{ width: '100%', accentColor: '#F5A623', marginTop: 8 }}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="sort-select">
                      Sort By
                    </label>
                    <select
                      id="sort-select"
                      className="select-input"
                      style={{ padding: '9px 11px', fontSize: '0.86rem' }}
                      value={filters.sortBy}
                      onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as RoomFilters['sortBy'] })}
                    >
                      <option value="popularity.desc">Most Popular</option>
                      <option value="vote_average.desc">Top Rated</option>
                      <option value="primary_release_date.desc">Newest First</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div style={{ marginBottom: 20 }}>
            <label className="field-label" htmlFor="room-code-input">
              6-Letter Room Code
            </label>
            <input
              id="room-code-input"
              className="text-input room-code-input"
              placeholder="ABC123"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '8px 0 0', textAlign: 'center' }}>
              Tip: In Demo Mode, open this app in a second tab and enter the same code to swipe in real time!
            </p>
          </div>
        )}

        {(localError || error) && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 13px',
              borderRadius: 12,
              background: 'var(--coral-soft)',
              border: '1px solid rgba(242, 95, 92, 0.35)',
              color: '#ff9e9c',
              fontSize: '0.84rem',
            }}
          >
            {localError || error}
          </div>
        )}

        <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isBusy}>
          {isBusy ? (
            'Preparing screening room…'
          ) : tab === 'create' ? (
            <>
              <Clapperboard size={18} />
              Create Screening Room
            </>
          ) : (
            <>
              <ArrowRight size={18} />
              Enter Screening Room
            </>
          )}
        </button>
      </form>
    </main>
  );
}
