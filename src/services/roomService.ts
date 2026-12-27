import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteField,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseConfig } from '../lib/env';
import { ensureFirebaseUserId, getFirebaseHandles } from '../lib/firebase';
import { AVATAR_COLORS, AVATAR_EMOJIS } from '../data/demoMovies';
import type { Participant, Room, RoomFilters, RoomStatus, VoteType } from '../types';
import { generateRoomCode, recordRecentRoom } from './matchUtils';

const LOCAL_ROOM_PREFIX = 'mnm_room_';
const CHANNEL_NAME = 'movie-night-matcher-sync';

let broadcastChannel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
  }
  return broadcastChannel;
}

const localSubscribers = new Map<string, Set<(room: Room | null) => void>>();

function notifyLocalSubscribers(roomId: string, room: Room | null) {
  const subs = localSubscribers.get(roomId);
  if (!subs) return;
  subs.forEach((cb) => cb(room));
}

function readLocalRoom(roomId: string): Room | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_ROOM_PREFIX}${roomId.toUpperCase()}`);
    if (!raw) return null;
    return JSON.parse(raw) as Room;
  } catch {
    return null;
  }
}

function writeLocalRoom(room: Room): void {
  const updated: Room = { ...room, updatedAt: Date.now() };
  try {
    localStorage.setItem(`${LOCAL_ROOM_PREFIX}${room.id.toUpperCase()}`, JSON.stringify(updated));
    getChannel()?.postMessage({ type: 'room_update', roomId: updated.id, room: updated });
  } catch (err) {
    console.warn('Could not persist local room:', err);
  }
  notifyLocalSubscribers(updated.id, updated);
}

// Listen across browser tabs for instant real-time local syncing
if (typeof window !== 'undefined') {
  getChannel()?.addEventListener('message', (event) => {
    const data = event.data as { type?: string; roomId?: string; room?: Room | null };
    if (data?.type === 'room_update' && data.roomId) {
      notifyLocalSubscribers(data.roomId, data.room ?? null);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith(LOCAL_ROOM_PREFIX)) {
      const roomId = event.key.slice(LOCAL_ROOM_PREFIX.length);
      notifyLocalSubscribers(roomId, event.newValue ? (JSON.parse(event.newValue) as Room) : null);
    }
  });
}

function isFirebaseActive(): boolean {
  return Boolean(getFirebaseConfig().config);
}

export async function resolveUserId(fallbackId: string): Promise<string> {
  if (!isFirebaseActive()) return fallbackId;
  const uid = await ensureFirebaseUserId();
  return uid ?? fallbackId;
}

export async function createRoom(params: {
  name: string;
  host: Omit<Participant, 'isHost' | 'ready' | 'joinedAt' | 'lastActiveAt'>;
  filters: RoomFilters;
  movieIds: number[];
  tmdbPage?: number;
}): Promise<Room> {
  const now = Date.now();
  const roomId = generateRoomCode();
  const participant: Participant = {
    ...params.host,
    isHost: true,
    ready: true,
    joinedAt: now,
    lastActiveAt: now,
  };

  const useFirebase = isFirebaseActive();
  const room: Room = {
    id: roomId,
    name: params.name.trim() || 'Friday Movie Night',
    hostId: participant.id,
    status: 'lobby',
    filters: params.filters,
    movieIds: params.movieIds,
    tmdbPage: params.tmdbPage ?? 1,
    participants: { [participant.id]: participant },
    votes: {},
    pickedMovieId: null,
    createdAt: now,
    updatedAt: now,
    backend: useFirebase ? 'firebase' : 'local',
  };

  if (useFirebase) {
    const handles = getFirebaseHandles();
    if (handles) {
      try {
        await setDoc(doc(handles.db, 'rooms', roomId), room);
        recordRecentRoom(room);
        return room;
      } catch (err) {
        console.warn('Firestore createRoom failed, falling back to local room:', err);
      }
    }
  }

  const localRoom: Room = { ...room, backend: 'local' };
  writeLocalRoom(localRoom);
  recordRecentRoom(localRoom);
  return localRoom;
}

export async function fetchRoom(roomId: string): Promise<Room | null> {
  const code = roomId.trim().toUpperCase();
  if (!code) return null;

  if (isFirebaseActive()) {
    const handles = getFirebaseHandles();
    if (handles) {
      try {
        const snap = await getDoc(doc(handles.db, 'rooms', code));
        if (snap.exists()) {
          return { ...(snap.data() as Room), backend: 'firebase' };
        }
      } catch (err) {
        console.warn('Firestore fetchRoom failed, checking local storage:', err);
      }
    }
  }

  return readLocalRoom(code);
}

export async function joinRoom(
  roomId: string,
  user: Omit<Participant, 'isHost' | 'ready' | 'joinedAt' | 'lastActiveAt'>
): Promise<Room> {
  const code = roomId.trim().toUpperCase();
  const existing = await fetchRoom(code);
  if (!existing) {
    throw new Error(`Room "${code}" wasn’t found. Check the 6-letter code or create a new room.`);
  }

  const now = Date.now();
  const alreadyIn = existing.participants[user.id];
  const participant: Participant = alreadyIn
    ? { ...alreadyIn, name: user.name, color: user.color, avatarEmoji: user.avatarEmoji, lastActiveAt: now }
    : {
        ...user,
        isHost: existing.hostId === user.id,
        ready: true,
        joinedAt: now,
        lastActiveAt: now,
      };

  if (existing.backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      await updateDoc(doc(handles.db, 'rooms', code), {
        [`participants.${user.id}`]: participant,
        updatedAt: now,
      });
      const updated: Room = {
        ...existing,
        participants: { ...existing.participants, [user.id]: participant },
        updatedAt: now,
      };
      recordRecentRoom(updated);
      return updated;
    }
  }

  const updated: Room = {
    ...existing,
    participants: { ...existing.participants, [user.id]: participant },
    updatedAt: now,
  };
  writeLocalRoom(updated);
  recordRecentRoom(updated);
  return updated;
}

export function subscribeToRoom(roomId: string, backend: 'firebase' | 'local', callback: (room: Room | null) => void): () => void {
  const code = roomId.trim().toUpperCase();

  if (backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      const unsub: Unsubscribe = onSnapshot(
        doc(handles.db, 'rooms', code),
        (snap) => {
          if (!snap.exists()) {
            callback(null);
            return;
          }
          callback({ ...(snap.data() as Room), backend: 'firebase' });
        },
        (err) => {
          console.warn('Firestore snapshot error:', err);
        }
      );
      return unsub;
    }
  }

  let subs = localSubscribers.get(code);
  if (!subs) {
    subs = new Set();
    localSubscribers.set(code, subs);
  }
  subs.add(callback);
  callback(readLocalRoom(code));

  return () => {
    const current = localSubscribers.get(code);
    if (current) {
      current.delete(callback);
      if (current.size === 0) localSubscribers.delete(code);
    }
  };
}

export async function castVote(
  room: Room,
  userId: string,
  movieId: number,
  vote: VoteType | null
): Promise<void> {
  const now = Date.now();
  const fieldPath = `votes.${movieId}.${userId}`;

  if (room.backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      await updateDoc(doc(handles.db, 'rooms', room.id), {
        [fieldPath]: vote === null ? deleteField() : vote,
        [`participants.${userId}.lastActiveAt`]: now,
        updatedAt: now,
      });
      return;
    }
  }

  const latest = readLocalRoom(room.id) ?? room;
  const movieVotes = { ...(latest.votes[String(movieId)] ?? {}) };
  if (vote === null) {
    delete movieVotes[userId];
  } else {
    movieVotes[userId] = vote;
  }

  const updated: Room = {
    ...latest,
    votes: { ...latest.votes, [String(movieId)]: movieVotes },
    participants: latest.participants[userId]
      ? { ...latest.participants, [userId]: { ...latest.participants[userId], lastActiveAt: now } }
      : latest.participants,
    updatedAt: now,
  };
  writeLocalRoom(updated);
}

export async function updateRoomStatus(room: Room, status: RoomStatus, pickedMovieId: number | null = null): Promise<void> {
  const now = Date.now();
  if (room.backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      await updateDoc(doc(handles.db, 'rooms', room.id), {
        status,
        pickedMovieId,
        updatedAt: now,
      });
      return;
    }
  }

  const latest = readLocalRoom(room.id) ?? room;
  writeLocalRoom({ ...latest, status, pickedMovieId, updatedAt: now });
}

export async function updateRoomFilters(
  room: Room,
  filters: RoomFilters,
  movieIds: number[],
  tmdbPage = 1
): Promise<void> {
  const now = Date.now();
  if (room.backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      await updateDoc(doc(handles.db, 'rooms', room.id), {
        filters,
        movieIds,
        tmdbPage,
        updatedAt: now,
      });
      return;
    }
  }

  const latest = readLocalRoom(room.id) ?? room;
  writeLocalRoom({ ...latest, filters, movieIds, tmdbPage, updatedAt: now });
}

export async function appendRoomMovies(room: Room, newMovieIds: number[], nextPage: number): Promise<void> {
  const merged = Array.from(new Set([...room.movieIds, ...newMovieIds]));
  const now = Date.now();

  if (room.backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      await updateDoc(doc(handles.db, 'rooms', room.id), {
        movieIds: merged,
        tmdbPage: nextPage,
        updatedAt: now,
      });
      return;
    }
  }

  const latest = readLocalRoom(room.id) ?? room;
  writeLocalRoom({
    ...latest,
    movieIds: Array.from(new Set([...latest.movieIds, ...newMovieIds])),
    tmdbPage: nextPage,
    updatedAt: now,
  });
}

const BOT_NAMES = ['Maya', 'Alex', 'Priya', 'Sam', 'Jules', 'Leo'];

export async function addDemoFriendBot(room: Room): Promise<Participant> {
  const existingNames = new Set(Object.values(room.participants).map((p) => p.name));
  const name = BOT_NAMES.find((n) => !existingNames.has(n)) ?? `Guest ${existingNames.size + 1}`;
  const usedColors = new Set(Object.values(room.participants).map((p) => p.color));
  const color = AVATAR_COLORS.find((c) => !usedColors.has(c)) ?? AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const emoji = AVATAR_EMOJIS[Math.floor(Math.random() * AVATAR_EMOJIS.length)];

  const bot: Participant = {
    id: `bot_${Math.random().toString(36).slice(2, 8)}`,
    name,
    color,
    avatarEmoji: emoji,
    isHost: false,
    isBot: true,
    ready: true,
    joinedAt: Date.now(),
    lastActiveAt: Date.now(),
  };

  if (room.backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      await updateDoc(doc(handles.db, 'rooms', room.id), {
        [`participants.${bot.id}`]: bot,
        updatedAt: Date.now(),
      });
      return bot;
    }
  }

  const latest = readLocalRoom(room.id) ?? room;
  writeLocalRoom({
    ...latest,
    participants: { ...latest.participants, [bot.id]: bot },
    updatedAt: Date.now(),
  });
  return bot;
}

export async function removeParticipant(room: Room, participantId: string): Promise<void> {
  if (room.backend === 'firebase') {
    const handles = getFirebaseHandles();
    if (handles) {
      await updateDoc(doc(handles.db, 'rooms', room.id), {
        [`participants.${participantId}`]: deleteField(),
        updatedAt: Date.now(),
      });
      return;
    }
  }

  const latest = readLocalRoom(room.id) ?? room;
  const nextParticipants = { ...latest.participants };
  delete nextParticipants[participantId];
  writeLocalRoom({ ...latest, participants: nextParticipants, updatedAt: Date.now() });
}

/** Simulates a natural vote from a bot friend when the user swipes so solo testing gets exciting matches! */
export function simulateBotVote(room: Room, movieId: number, userVote: VoteType): void {
  const bots = Object.values(room.participants).filter((p) => p.isBot);
  if (bots.length === 0) return;

  bots.forEach((bot, idx) => {
    const existing = room.votes[String(movieId)]?.[bot.id];
    if (existing) return;

    const delay = 420 + idx * 340 + Math.floor(Math.random() * 480);
    window.setTimeout(async () => {
      const latest = await fetchRoom(room.id);
      if (!latest || !latest.participants[bot.id]) return;
      if (latest.votes[String(movieId)]?.[bot.id]) return;

      // Natural cinema taste: generous enough that matches pop every ~3-4 likes!
      const roll = Math.random();
      let botVote: VoteType = 'no';
      if (userVote === 'super') {
        botVote = roll < 0.72 ? 'yes' : roll < 0.88 ? 'super' : 'no';
      } else if (userVote === 'yes') {
        botVote = roll < 0.48 ? 'yes' : roll < 0.60 ? 'super' : 'no';
      } else {
        botVote = roll < 0.35 ? 'yes' : 'no';
      }
      await castVote(latest, bot.id, movieId, botVote);
    }, delay);
  });
}
