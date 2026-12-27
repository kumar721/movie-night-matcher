import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { LobbyView } from './components/LobbyView';
import { SwipeDeck } from './components/SwipeDeck';
import { MovieDetailModal } from './components/MovieDetailModal';
import { MatchModal } from './components/MatchModal';
import { MatchesDrawer } from './components/MatchesDrawer';
import { SettingsModal } from './components/SettingsModal';
import { getBackendStatus } from './lib/env';
import {
  buildWatchPlanText,
  computeMatches,
  getOrCreateUserProfile,
  getRecentRooms,
  removeRecentRoom,
  saveUserProfile,
  type SavedUserProfile,
} from './services/matchUtils';
import {
  addDemoFriendBot,
  appendRoomMovies,
  castVote,
  createRoom,
  joinRoom,
  removeParticipant,
  resolveUserId,
  simulateBotVote,
  subscribeToRoom,
  updateRoomStatus,
} from './services/roomService';
import {
  discoverMovies,
  fetchGenres,
  fetchWatchProviders,
  hydrateMoviesByIds,
} from './services/tmdbService';
import type { BackendStatus, Genre, Movie, RecentRoomRef, Room, RoomFilters, VoteType } from './types';

function readUrlRoomCode(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').trim().toUpperCase().slice(0, 6);
  } catch {
    return '';
  }
}

export function App() {
  const [profile, setProfile] = useState<SavedUserProfile>(() => getOrCreateUserProfile());
  const [status, setStatus] = useState<BackendStatus>(() => getBackendStatus());
  const [genres, setGenres] = useState<Genre[]>([]);
  const [recentRooms, setRecentRooms] = useState<RecentRoomRef[]>(() => getRecentRooms());

  const [room, setRoom] = useState<Room | null>(null);
  const [activeUserId, setActiveUserId] = useState<string>(profile.id);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [totalPages, setTotalPages] = useState(1);

  const [isBusy, setIsBusy] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [inspectMovie, setInspectMovie] = useState<Movie | null>(null);
  const [matchesOpen, setMatchesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [celebrationMovie, setCelebrationMovie] = useState<{ movie: Movie; isPicked: boolean } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const seenMatchesRef = useRef<Set<number>>(new Set());
  const enrichedProvidersRef = useRef<Set<number>>(new Set());
  const soloTipShownRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const initialJoinCode = useMemo(() => readUrlRoomCode(), []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Load genres whenever config changes
  useEffect(() => {
    fetchGenres().then(setGenres);
  }, [status]);

  // Persist user profile edits
  const handleUpdateProfile = useCallback((next: SavedUserProfile) => {
    setProfile(next);
    saveUserProfile(next);
  }, []);

  // Subscribe to real-time room updates
  useEffect(() => {
    if (!room?.id) return;
    const unsub = subscribeToRoom(room.id, room.backend, (nextRoom) => {
      if (nextRoom) {
        setRoom(nextRoom);
      }
    });
    return unsub;
  }, [room?.id, room?.backend]);

  // Keep local movies list hydrated with room.movieIds
  useEffect(() => {
    if (!room) return;
    const currentIds = new Set(movies.map((m) => m.id));
    const missing = room.movieIds.filter((id) => !currentIds.has(id));
    if (missing.length === 0) return;

    let active = true;
    hydrateMoviesByIds(room.movieIds, room.filters.region).then((hydrated) => {
      if (active && hydrated.length > 0) setMovies(hydrated);
    });
    return () => {
      active = false;
    };
  }, [room?.id, room?.movieIds, room?.filters.region]);

  // Background-enrich streaming providers for the top upcoming cards when TMDB live is active
  useEffect(() => {
    if (!room || !status.tmdbConfigured || movies.length === 0) return;
    const unvoted = movies.filter((m) => !room.votes[String(m.id)]?.[activeUserId]).slice(0, 5);
    const toFetch = unvoted.filter((m) => !m.providers && !enrichedProvidersRef.current.has(m.id));
    if (toFetch.length === 0) return;

    toFetch.forEach((m) => enrichedProvidersRef.current.add(m.id));
    Promise.all(
      toFetch.map(async (m) => ({
        id: m.id,
        providers: await fetchWatchProviders(m.id, room.filters.region),
      }))
    ).then((results) => {
      const map = new Map(results.filter((r) => r.providers).map((r) => [r.id, r.providers!]));
      if (map.size === 0) return;
      setMovies((prev) => prev.map((m) => (map.has(m.id) ? { ...m, providers: map.get(m.id) } : m)));
    });
  }, [room, movies, activeUserId, status.tmdbConfigured]);

  const matches = useMemo(() => {
    if (!room) return [];
    return computeMatches(room, movies);
  }, [room, movies]);

  const unanimousMatches = useMemo(() => matches.filter((m) => m.isUnanimous), [matches]);

  // Auto-celebrate newly achieved unanimous matches (with 2+ people in the room)
  useEffect(() => {
    if (!room) return;
    const participantCount = Object.keys(room.participants).length;

    // Also reflect pickedMovieId across friends
    if (room.status === 'picked' && room.pickedMovieId) {
      const picked = movies.find((m) => m.id === room.pickedMovieId);
      if (picked && (!celebrationMovie || celebrationMovie.movie.id !== picked.id || !celebrationMovie.isPicked)) {
        setCelebrationMovie({ movie: picked, isPicked: true });
      }
      return;
    }

    if (participantCount < 2) return;
    for (const info of unanimousMatches) {
      if (!seenMatchesRef.current.has(info.movie.id)) {
        seenMatchesRef.current.add(info.movie.id);
        setCelebrationMovie({ movie: info.movie, isPicked: false });
        break;
      }
    }
  }, [room, unanimousMatches, movies, celebrationMovie]);

  const handleCreateRoom = async (roomName: string, filters: RoomFilters) => {
    setIsBusy(true);
    setError(null);
    seenMatchesRef.current.clear();
    enrichedProvidersRef.current.clear();
    soloTipShownRef.current = false;

    try {
      const uid = await resolveUserId(profile.id);
      setActiveUserId(uid);

      const { movies: discovered, totalPages: pages } = await discoverMovies(filters, 1);
      setMovies(discovered);
      setTotalPages(pages);

      const created = await createRoom({
        name: roomName,
        host: {
          id: uid,
          name: profile.name.trim(),
          color: profile.color,
          avatarEmoji: profile.avatarEmoji,
        },
        filters,
        movieIds: discovered.map((m) => m.id),
        tmdbPage: 1,
      });

      setRoom(created);
      setRecentRooms(getRecentRooms());
      window.history.replaceState({}, '', `${window.location.pathname}?room=${created.id}`);
      showToast(`Room ${created.id} is live!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create screening room.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinRoom = async (roomCode: string) => {
    setIsBusy(true);
    setError(null);
    seenMatchesRef.current.clear();
    enrichedProvidersRef.current.clear();

    try {
      const uid = await resolveUserId(profile.id);
      setActiveUserId(uid);

      const joined = await joinRoom(roomCode, {
        id: uid,
        name: profile.name.trim(),
        color: profile.color,
        avatarEmoji: profile.avatarEmoji,
      });

      const hydrated = await hydrateMoviesByIds(joined.movieIds, joined.filters.region);
      setMovies(hydrated);
      setRoom(joined);
      setRecentRooms(getRecentRooms());
      window.history.replaceState({}, '', `${window.location.pathname}?room=${joined.id}`);
      showToast(`Joined ${joined.name}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join that room.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleLeaveRoom = () => {
    setRoom(null);
    setMovies([]);
    setMatchesOpen(false);
    setCelebrationMovie(null);
    setInspectMovie(null);
    seenMatchesRef.current.clear();
    window.history.replaceState({}, '', window.location.pathname);
    setRecentRooms(getRecentRooms());
  };

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.id);
    showToast(`Copied room code ${room.id}`);
  };

  const handleCopyInviteLink = () => {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${room.id}`;
    navigator.clipboard?.writeText(url);
    showToast('Invite link copied to clipboard!');
  };

  const handleStartSwiping = async () => {
    if (!room) return;
    await updateRoomStatus(room, 'swiping', null);
  };

  const handleAddBotFriend = async () => {
    if (!room) return;
    const bot = await addDemoFriendBot(room);
    showToast(`${bot.name} joined the screening room!`);
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (!room) return;
    await removeParticipant(room, participantId);
  };

  const handleVote = useCallback(
    async (movie: Movie, vote: VoteType) => {
      if (!room) return;
      await castVote(room, activeUserId, movie.id, vote);

      const participants = Object.values(room.participants);
      if (participants.some((p) => p.isBot)) {
        simulateBotVote(room, movie.id, vote);
      } else if (participants.length === 1 && vote !== 'no' && !soloTipShownRef.current) {
        soloTipShownRef.current = true;
        showToast('Saved! Add a friend or Demo Friend to unlock matches.');
      }
    },
    [room, activeUserId, showToast]
  );

  const handleUndo = useCallback(
    async (movieId: number) => {
      if (!room) return;
      await castVote(room, activeUserId, movieId, null);
      showToast('Rewound last card');
    },
    [room, activeUserId, showToast]
  );

  const handleLoadMore = async () => {
    if (!room) return;
    setIsLoadingMore(true);
    try {
      const nextPage = room.tmdbPage + 1;
      const { movies: extra, totalPages: pages } = await discoverMovies(room.filters, nextPage);
      setTotalPages(pages);
      const existingIds = new Set(room.movieIds);
      const fresh = extra.filter((m) => !existingIds.has(m.id));
      if (fresh.length === 0) {
        showToast('No more movies match those filters.');
        return;
      }
      setMovies((prev) => [...prev, ...fresh]);
      await appendRoomMovies(room, fresh.map((m) => m.id), nextPage);
      showToast(`Added ${fresh.length} more movies!`);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handlePickWinner = async (movie: Movie) => {
    if (!room) return;
    setMatchesOpen(false);
    await updateRoomStatus(room, 'picked', movie.id);
    setCelebrationMovie({ movie, isPicked: true });
  };

  const handleKeepSwipingFromModal = async () => {
    if (!room) return;
    const wasPicked = celebrationMovie?.isPicked;
    setCelebrationMovie(null);
    if (wasPicked && room.status === 'picked') {
      await updateRoomStatus(room, 'swiping', null);
    }
  };

  const handleCopyPlan = (movie: Movie) => {
    if (!room) return;
    navigator.clipboard?.writeText(buildWatchPlanText(room, movie));
    showToast('Movie night plan copied for group chat!');
  };

  const handleConfigChanged = () => {
    const updated = getBackendStatus();
    setStatus(updated);
    showToast(updated.tmdbConfigured || updated.firebaseConfigured ? 'Integrations updated!' : 'Switched to Demo Mode');
  };

  const activeCelebrationSuperVoters = useMemo(() => {
    if (!room || !celebrationMovie) return [];
    const votes = room.votes[String(celebrationMovie.movie.id)] ?? {};
    return Object.entries(votes)
      .filter(([, v]) => v === 'super')
      .map(([uid]) => uid);
  }, [room, celebrationMovie]);

  const canLoadMore = status.tmdbConfigured && room ? room.tmdbPage < totalPages : false;

  return (
    <div className="app-shell">
      <Header
        room={room}
        status={status}
        matchCount={matches.length}
        unanimousCount={unanimousMatches.length}
        onGoHome={() => {
          if (room && room.status === 'swiping') {
            updateRoomStatus(room, 'lobby', null);
          } else {
            handleLeaveRoom();
          }
        }}
        onCopyCode={handleCopyCode}
        onOpenMatches={() => setMatchesOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onLeaveRoom={handleLeaveRoom}
      />

      {!room ? (
        <LandingView
          profile={profile}
          genres={genres}
          recentRooms={recentRooms}
          initialJoinCode={initialJoinCode}
          isBusy={isBusy}
          error={error}
          onUpdateProfile={handleUpdateProfile}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onRemoveRecent={(id) => {
            removeRecentRoom(id);
            setRecentRooms(getRecentRooms());
          }}
        />
      ) : room.status === 'lobby' ? (
        <LobbyView
          room={room}
          currentUserId={activeUserId}
          genres={genres}
          movieCount={movies.length || room.movieIds.length}
          onCopyCode={handleCopyCode}
          onCopyInviteLink={handleCopyInviteLink}
          onStartSwiping={handleStartSwiping}
          onAddBotFriend={handleAddBotFriend}
          onRemoveParticipant={handleRemoveParticipant}
        />
      ) : (
        <SwipeDeck
          room={room}
          movies={movies}
          currentUserId={activeUserId}
          matches={matches}
          isLoadingMore={isLoadingMore}
          canLoadMore={canLoadMore}
          onVote={handleVote}
          onUndo={handleUndo}
          onOpenInfo={setInspectMovie}
          onOpenMatches={() => setMatchesOpen(true)}
          onLoadMore={handleLoadMore}
          onPickWinner={handlePickWinner}
          onAddBotFriend={handleAddBotFriend}
        />
      )}

      {inspectMovie && room && (
        <MovieDetailModal
          movie={inspectMovie}
          region={room.filters.region}
          onClose={() => setInspectMovie(null)}
          onVote={
            !room.votes[String(inspectMovie.id)]?.[activeUserId] ? handleVote : undefined
          }
        />
      )}

      {matchesOpen && room && (
        <MatchesDrawer
          matches={matches}
          participants={Object.values(room.participants)}
          pickedMovieId={room.pickedMovieId}
          onClose={() => setMatchesOpen(false)}
          onInspectMovie={(m) => {
            setMatchesOpen(false);
            setInspectMovie(m);
          }}
          onPickMovie={handlePickWinner}
        />
      )}

      {celebrationMovie && room && (
        <MatchModal
          movie={celebrationMovie.movie}
          participants={Object.values(room.participants)}
          superVoterIds={activeCelebrationSuperVoters}
          isPicked={celebrationMovie.isPicked}
          onKeepSwiping={handleKeepSwipingFromModal}
          onPickThis={() => handlePickWinner(celebrationMovie.movie)}
          onCopyPlan={() => handleCopyPlan(celebrationMovie.movie)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          onConfigChanged={handleConfigChanged}
        />
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast">
            <CheckCircle2 size={15} color="var(--mint)" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
