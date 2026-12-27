import { Bot, Check, Copy, Crown, Link2, Play, Trash2, Users } from 'lucide-react';
import { GENRES, PROVIDER_LIST, REGIONS } from '../data/demoMovies';
import type { Genre, Room } from '../types';

interface LobbyViewProps {
  room: Room;
  currentUserId: string;
  genres: Genre[];
  movieCount: number;
  onCopyCode: () => void;
  onCopyInviteLink: () => void;
  onStartSwiping: () => void;
  onAddBotFriend: () => void;
  onRemoveParticipant: (participantId: string) => void;
}

export function LobbyView({
  room,
  currentUserId,
  genres,
  movieCount,
  onCopyCode,
  onCopyInviteLink,
  onStartSwiping,
  onAddBotFriend,
  onRemoveParticipant,
}: LobbyViewProps) {
  const participants = Object.values(room.participants).sort((a, b) => a.joinedAt - b.joinedAt);
  const isHost = room.hostId === currentUserId;
  const genreMap = new Map([...GENRES, ...genres].map((g) => [g.id, g.name]));
  const providerNames = room.filters.providerIds
    .map((id) => PROVIDER_LIST.find((p) => p.id === id)?.shortName)
    .filter(Boolean);
  const genreNames = room.filters.genreIds.map((id) => genreMap.get(id)).filter(Boolean);
  const regionLabel = REGIONS.find((r) => r.code === room.filters.region)?.label ?? room.filters.region;

  return (
    <main className="lobby-container">
      <div className="ticket-card">
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <div className="landing-hero-eyebrow" style={{ marginBottom: 14 }}>
            <Users size={13} />
            <span>{room.backend === 'firebase' ? 'Live Firebase Room' : 'Instant Multi-Tab Room'}</span>
          </div>

          <h1 className="font-display" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.5rem)', margin: '0 0 8px' }}>
            {room.name}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', margin: '0 0 20px' }}>
            Share this ticket code with your movie crew. Everyone votes privately until you match!
          </p>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="room-code-display" onClick={onCopyCode} title="Click to copy code">
              <span className="tabular-nums">{room.id}</span>
              <Copy size={20} />
            </button>
          </div>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" onClick={onCopyInviteLink}>
              <Link2 size={15} />
              Copy Invite Link
            </button>
            <button type="button" className="btn-secondary" onClick={onAddBotFriend}>
              <Bot size={15} />
              Add Demo Friend
            </button>
          </div>
        </div>

        {/* Divider */}
        <div style={{ borderTop: '1px dashed var(--border-strong)', margin: '22px 0' }} />

        {/* Crew */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <span className="field-label" style={{ marginBottom: 0 }}>
            In the Room ({participants.length})
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {movieCount} movies queued • {regionLabel}
          </span>
        </div>

        <div className="member-grid">
          {participants.map((member) => (
            <div key={member.id} className="member-card">
              <div
                className="avatar-circle"
                style={{ background: `${member.color}28`, borderColor: member.color }}
              >
                {member.avatarEmoji}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, fontSize: '0.92rem' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {member.name}
                    {member.id === currentUserId ? ' (You)' : ''}
                  </span>
                  {member.isHost && <Crown size={13} color="var(--amber-bright)" />}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', color: 'var(--mint)' }}>
                  <Check size={12} />
                  <span>{member.isBot ? 'Bot friend ready' : 'Ready to swipe'}</span>
                </div>
              </div>
              {member.isBot && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: 6 }}
                  onClick={() => onRemoveParticipant(member.id)}
                  title="Remove bot friend"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Active Filters */}
        <div
          style={{
            padding: 14,
            borderRadius: 14,
            background: 'rgba(11, 12, 16, 0.45)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            marginBottom: 24,
          }}
        >
          <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginRight: 4 }}>
            Deck:
          </span>
          <span className="filter-chip selected">★ {room.filters.minRating.toFixed(1)}+</span>
          {room.filters.decade !== 'all' && <span className="filter-chip selected">{room.filters.decade}</span>}
          {providerNames.length > 0 ? (
            providerNames.map((n) => (
              <span key={n} className="filter-chip selected">
                {n}
              </span>
            ))
          ) : (
            <span className="filter-chip">All Services</span>
          )}
          {genreNames.length > 0 ? (
            genreNames.map((n) => (
              <span key={n} className="filter-chip selected">
                {n}
              </span>
            ))
          ) : (
            <span className="filter-chip">All Genres</span>
          )}
        </div>

        <button
          type="button"
          className="btn-primary"
          style={{ width: '100%', padding: '15px 24px', fontSize: '1.02rem' }}
          onClick={onStartSwiping}
        >
          <Play size={18} fill="currentColor" />
          {isHost ? 'Start Swiping' : 'Jump Into Deck'}
        </button>

        {participants.length === 1 && (
          <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 12, marginBottom: 0 }}>
            Tip: Click <strong style={{ color: 'var(--text-secondary)' }}>Add Demo Friend</strong> to test unanimous matches solo, or open a second tab with code <strong className="tabular-nums" style={{ color: 'var(--amber-bright)' }}>{room.id}</strong>!
          </p>
        )}
      </div>
    </main>
  );
}
