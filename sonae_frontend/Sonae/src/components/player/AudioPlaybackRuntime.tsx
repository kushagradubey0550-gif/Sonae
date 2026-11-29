import { useEffect, useRef } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {
  playTrack,
  registerAudioPlayer,
  seekAudio,
  unregisterAudioPlayer,
} from '@/services/audio/audioService';
import { usePlayerStore } from '@/store/usePlayerStore';

/** Client-only owner of the app-wide Expo Audio player. */
export function AudioPlaybackRuntime() {
  const player = useAudioPlayer(null, { updateInterval: 250, preferredForwardBufferDuration: 120 });
  const status = useAudioPlayerStatus(player);
  const completionHandled = useRef(false);

  useEffect(() => {
    registerAudioPlayer(player);

    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch((error: unknown) => {
      console.warn('Could not configure audio mode:', error);
    });

    return () => unregisterAudioPlayer(player);
  }, [player]);

  useEffect(() => {
    usePlayerStore.getState().setPlaybackStatus({
      isPlaying: status.playing,
      isBuffering: status.isBuffering,
      currentTime: status.currentTime,
      duration: status.duration,
    });

    if (!status.didJustFinish) {
      completionHandled.current = false;
      return;
    }
    if (completionHandled.current) return;
    completionHandled.current = true;

    const state = usePlayerStore.getState();
    if (state.repeatMode === 'one' && state.currentTrack) {
      void seekAudio(0)
        .then(() => player.play())
        .catch((error: unknown) => {
          console.warn('Could not repeat current track:', error);
          usePlayerStore.getState().setIsPlaying(false);
        });
      return;
    }

    const nextTrack = state.advanceToNext();
    if (!nextTrack) {
      player.pause();
      usePlayerStore.getState().setIsPlaying(false);
      return;
    }

    void playTrack(nextTrack).catch((error: unknown) => {
      console.warn('Could not start the next track:', error);
      usePlayerStore.getState().setIsPlaying(false);
    });
  }, [
    player,
    status.didJustFinish,
    status.currentTime,
    status.duration,
    status.isBuffering,
    status.playing,
  ]);

  return null;
}
