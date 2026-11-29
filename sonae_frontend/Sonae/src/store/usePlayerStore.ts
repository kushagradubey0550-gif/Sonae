import { create } from 'zustand';
import type { MusicTrack } from '@/types/music';

export type RepeatMode = 'off' | 'all' | 'one';

type PlayerState = {
  currentTrack: MusicTrack | null;
  queue: MusicTrack[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  setCurrentTrack: (track: MusicTrack | null) => void;
  setQueue: (tracks: MusicTrack[], startIndex?: number) => void;
  selectQueueTrack: (index: number) => MusicTrack | null;
  addToQueue: (track: MusicTrack) => void;
  removeFromQueue: (index: number) => void;
  advanceToNext: () => MusicTrack | null;
  goToPrevious: () => MusicTrack | null;
  setIsPlaying: (isPlaying: boolean) => void;
  setPlaybackStatus: (status: { isPlaying: boolean; isBuffering: boolean; currentTime: number; duration: number }) => void;
  setCurrentTime: (currentTime: number) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  clearQueue: () => void;
  clearPlayer: () => void;
};

function uniqueTracks(tracks: MusicTrack[]): MusicTrack[] {
  const seen = new Set<string>();
  return tracks.filter((track) => {
    const key = track.externalId || track.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  currentIndex: -1,
  isPlaying: false,
  isBuffering: false,
  currentTime: 0,
  duration: 0,
  shuffleEnabled: false,
  repeatMode: 'off',

  setCurrentTrack: (track) => {
    if (!track) {
      set({ currentTrack: null, queue: [], currentIndex: -1, isPlaying: false, isBuffering: false, currentTime: 0, duration: 0 });
      return;
    }
    set({ currentTrack: track, queue: [track], currentIndex: 0, isPlaying: false, isBuffering: false, currentTime: 0, duration: track.duration ?? 0 });
  },

  setQueue: (tracks, startIndex = 0) => {
    const nextQueue = uniqueTracks(tracks);
    if (!nextQueue.length) {
      set({ currentTrack: null, queue: [], currentIndex: -1, isPlaying: false, isBuffering: false, currentTime: 0, duration: 0 });
      return;
    }
    const safeIndex = Math.max(0, Math.min(startIndex, nextQueue.length - 1));
    const currentTrack = nextQueue[safeIndex];
    set({ queue: nextQueue, currentIndex: safeIndex, currentTrack, isPlaying: false, isBuffering: false, currentTime: 0, duration: currentTrack.duration ?? 0 });
  },

  selectQueueTrack: (index) => {
    const state = get();
    const track = state.queue[index];
    if (!track) return null;
    set({ currentIndex: index, currentTrack: track, isPlaying: false, isBuffering: false, currentTime: 0, duration: track.duration ?? 0 });
    return track;
  },

  addToQueue: (track) => {
    const state = get();
    if (state.queue.some((item) => item.externalId === track.externalId)) return;
    set({ queue: [...state.queue, track] });
  },

  removeFromQueue: (index) => {
    const state = get();
    if (index < 0 || index >= state.queue.length) return;
    const nextQueue = state.queue.filter((_, itemIndex) => itemIndex !== index);
    if (!nextQueue.length) {
      set({ queue: [], currentTrack: null, currentIndex: -1, isPlaying: false, isBuffering: false, currentTime: 0, duration: 0 });
      return;
    }

    if (index < state.currentIndex) {
      set({ queue: nextQueue, currentIndex: state.currentIndex - 1 });
      return;
    }

    if (index === state.currentIndex) {
      const nextIndex = Math.min(index, nextQueue.length - 1);
      const nextTrack = nextQueue[nextIndex];
      set({ queue: nextQueue, currentIndex: nextIndex, currentTrack: nextTrack, isPlaying: false, isBuffering: false, currentTime: 0, duration: nextTrack.duration ?? 0 });
      return;
    }

    set({ queue: nextQueue });
  },

  advanceToNext: () => {
    const state = get();
    if (!state.queue.length) return null;

    let nextIndex = state.currentIndex + 1;
    if (state.shuffleEnabled && state.queue.length > 1) {
      const candidates = state.queue.map((_, index) => index).filter((index) => index !== state.currentIndex);
      nextIndex = candidates[Math.floor(Math.random() * candidates.length)];
    } else if (nextIndex >= state.queue.length) {
      if (state.repeatMode !== 'all') {
        set({ isPlaying: false, isBuffering: false, currentTime: 0 });
        return null;
      }
      nextIndex = 0;
    }

    const track = state.queue[nextIndex];
    set({ currentIndex: nextIndex, currentTrack: track, isPlaying: false, isBuffering: false, currentTime: 0, duration: track.duration ?? 0 });
    return track;
  },

  goToPrevious: () => {
    const state = get();
    if (!state.queue.length) return null;
    if (state.currentTime > 3 && state.currentTrack) {
      set({ currentTime: 0 });
      return state.currentTrack;
    }

    let previousIndex = state.currentIndex - 1;
    if (state.shuffleEnabled && state.queue.length > 1) {
      const candidates = state.queue.map((_, index) => index).filter((index) => index !== state.currentIndex);
      previousIndex = candidates[Math.floor(Math.random() * candidates.length)];
    } else if (previousIndex < 0) {
      if (state.repeatMode !== 'all') {
        set({ currentTime: 0 });
        return state.currentTrack;
      }
      previousIndex = state.queue.length - 1;
    }

    const track = state.queue[previousIndex];
    set({ currentIndex: previousIndex, currentTrack: track, isPlaying: false, isBuffering: false, currentTime: 0, duration: track.duration ?? 0 });
    return track;
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackStatus: (status) => set({
    isPlaying: status.isPlaying,
    isBuffering: status.isBuffering,
    currentTime: Number.isFinite(status.currentTime) ? status.currentTime : 0,
    duration: Number.isFinite(status.duration) && status.duration > 0 ? status.duration : get().currentTrack?.duration ?? 0,
  }),
  setCurrentTime: (currentTime) => set({ currentTime: Math.max(0, currentTime) }),
  toggleShuffle: () => set((state) => ({ shuffleEnabled: !state.shuffleEnabled })),
  cycleRepeatMode: () => set((state) => ({ repeatMode: state.repeatMode === 'off' ? 'all' : state.repeatMode === 'all' ? 'one' : 'off' })),
  clearQueue: () => set({ queue: [], currentTrack: null, currentIndex: -1, isPlaying: false, isBuffering: false, currentTime: 0, duration: 0 }),
  clearPlayer: () => set({ queue: [], currentTrack: null, currentIndex: -1, isPlaying: false, isBuffering: false, currentTime: 0, duration: 0 }),
}));
