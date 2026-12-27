import { DEMO_MOVIES } from '../data/demoMovies';
import type { Movie, MovieMatchInfo, RecentRoomRef, Room, VoteType } from '../types';

const RECENT_ROOMS_KEY = 'mnm_recent_rooms_v1';
const USER_PROFILE_KEY = 'mnm_user_profile_v1';

export interface SavedUserProfile {
  id: string;
  name: string;
  color: string;
  avatarEmoji: string;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getOrCreateUserProfile(): SavedUserProfile {
  try {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (raw) return JSON.parse(raw) as SavedUserProfile;
  } catch {
    // ignore
  }
  const fresh: SavedUserProfile = {
    id: `u_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
    name: '',
    color: '#F5A623',
    avatarEmoji: '🍿',
  };
  saveUserProfile(fresh);
  return fresh;
}

export function saveUserProfile(profile: SavedUserProfile): void {
  try {
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function getRecentRooms(): RecentRoomRef[] {
  try {
    const raw = localStorage.getItem(RECENT_ROOMS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as RecentRoomRef[];
    return list.sort((a, b) => b.lastJoinedAt - a.lastJoinedAt).slice(0, 6);
  } catch {
    return [];
  }
}

export function recordRecentRoom(room: Room): void {
  try {
    const existing = getRecentRooms().filter((r) => r.id !== room.id);
    const updated: RecentRoomRef[] = [
      { id: room.id, name: room.name, lastJoinedAt: Date.now(), backend: room.backend },
      ...existing,
    ].slice(0, 6);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function removeRecentRoom(roomId: string): void {
  try {
    const filtered = getRecentRooms().filter((r) => r.id !== roomId);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

export function computeMatches(room: Room, movies: Movie[]): MovieMatchInfo[] {
  const participants = Object.values(room.participants);
  const totalParticipants = Math.max(participants.length, 1);
  const movieMap = new Map(movies.map((m) => [m.id, m]));
  // Ensure demo movies can always be looked up if not hydrated yet
  DEMO_MOVIES.forEach((m) => {
    if (!movieMap.has(m.id)) movieMap.set(m.id, m);
  });

  const infos: MovieMatchInfo[] = [];

  for (const movieId of room.movieIds) {
    const movie = movieMap.get(movieId);
    if (!movie) continue;

    const movieVotes = room.votes[String(movieId)] ?? {};
    const yesVoterIds: string[] = [];
    const superVoterIds: string[] = [];
    const noVoterIds: string[] = [];

    for (const p of participants) {
      const v: VoteType | undefined = movieVotes[p.id];
      if (v === 'super') {
        superVoterIds.push(p.id);
        yesVoterIds.push(p.id);
      } else if (v === 'yes') {
        yesVoterIds.push(p.id);
      } else if (v === 'no') {
        noVoterIds.push(p.id);
      }
    }

    if (yesVoterIds.length === 0 && noVoterIds.length === 0) continue;

    const isUnanimous = totalParticipants >= 1 && yesVoterIds.length === totalParticipants;
    // Weighted score: unanimous big boost, super votes extra weight, penalties for no votes
    const score =
      (isUnanimous ? 1000 : 0) +
      yesVoterIds.length * 100 +
      superVoterIds.length * 45 -
      noVoterIds.length * 30 +
      movie.rating;

    infos.push({
      movie,
      yesVoterIds,
      superVoterIds,
      noVoterIds,
      totalParticipants,
      isUnanimous,
      score,
      approvalRate: yesVoterIds.length / totalParticipants,
    });
  }

  return infos.sort((a, b) => b.score - a.score);
}

export function formatRuntime(minutes: number): string {
  if (!minutes || minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function buildWatchPlanText(room: Room, movie: Movie): string {
  const names = Object.values(room.participants)
    .map((p) => p.name)
    .join(', ');
  const stream = movie.providers?.flatrate.map((p) => p.name).join(', ');
  const lines = [
    `🍿 Movie Night Pick: ${movie.title} (${movie.year})`,
    `Room: ${room.name} (${room.id})`,
    `Squad: ${names}`,
    movie.runtime ? `Runtime: ${formatRuntime(movie.runtime)} • Rating: ★ ${movie.rating.toFixed(1)}` : `Rating: ★ ${movie.rating.toFixed(1)}`,
    stream ? `Streaming on: ${stream}` : 'Check TMDB / JustWatch for local availability.',
  ];
  return lines.join('\n');
}
