export interface WatchProvider {
  id: number;
  name: string;
  logoPath?: string | null;
  color: string;
  shortName: string;
}

export interface StreamingProviders {
  region: string;
  link?: string;
  flatrate: WatchProvider[];
  rent: WatchProvider[];
  buy: WatchProvider[];
}

export interface Genre {
  id: number;
  name: string;
}

export interface MovieCastMember {
  name: string;
  character: string;
}

export interface Movie {
  id: number;
  title: string;
  year: number;
  releaseDate: string;
  overview: string;
  tagline?: string;
  runtime: number; // minutes
  rating: number; // 0-10
  voteCount: number;
  genres: Genre[];
  genreIds: number[];
  posterPath: string | null;
  backdropPath: string | null;
  director?: string;
  cast?: MovieCastMember[];
  trailerKey?: string | null;
  language?: string;
  certification?: string;
  providers?: StreamingProviders;
  posterMood?: {
    bg: string;
    accent: string;
    ink: string;
    motif: 'rings' | 'horizon' | 'diagonal' | 'spotlight' | 'grid' | 'arch' | 'waves' | 'prism';
  };
}

export type VoteType = 'yes' | 'super' | 'no';

export interface Participant {
  id: string;
  name: string;
  color: string;
  avatarEmoji: string;
  isHost: boolean;
  isBot?: boolean;
  ready: boolean;
  joinedAt: number;
  lastActiveAt: number;
}

export interface RoomFilters {
  genreIds: number[];
  providerIds: number[]; // TMDB watch provider IDs
  minRating: number;
  decade: 'all' | '2020s' | '2010s' | '2000s' | '1990s' | 'classic';
  region: string;
  sortBy: 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc';
}

export type RoomStatus = 'lobby' | 'swiping' | 'picked';

export interface Room {
  id: string; // 6-char uppercase room code
  name: string;
  hostId: string;
  status: RoomStatus;
  filters: RoomFilters;
  movieIds: number[];
  tmdbPage: number;
  participants: Record<string, Participant>;
  /** votes[movieId][participantId] = VoteType */
  votes: Record<string, Record<string, VoteType>>;
  pickedMovieId: number | null;
  createdAt: number;
  updatedAt: number;
  backend: 'firebase' | 'local';
}

export interface MovieMatchInfo {
  movie: Movie;
  yesVoterIds: string[];
  superVoterIds: string[];
  noVoterIds: string[];
  totalParticipants: number;
  isUnanimous: boolean;
  score: number;
  approvalRate: number;
}

export interface RecentRoomRef {
  id: string;
  name: string;
  lastJoinedAt: number;
  backend: 'firebase' | 'local';
}

export interface RuntimeConfig {
  tmdbApiKey?: string;
  firebaseApiKey?: string;
  firebaseAuthDomain?: string;
  firebaseProjectId?: string;
  firebaseStorageBucket?: string;
  firebaseMessagingSenderId?: string;
  firebaseAppId?: string;
}

export interface BackendStatus {
  tmdbConfigured: boolean;
  tmdbSource: 'env' | 'runtime' | 'none';
  firebaseConfigured: boolean;
  firebaseSource: 'env' | 'runtime' | 'none';
}
