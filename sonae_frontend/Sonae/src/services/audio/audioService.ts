import type { AudioPlayer } from 'expo-audio';
import type { MusicTrack } from '@/types/music';
import { getPlaybackUrl } from '@/features/music/musicApi';

let audioPlayer: AudioPlayer | null = null;
let activeSource: string | null = null;

export function registerAudioPlayer(player: AudioPlayer): void {
  audioPlayer = player;
}

export function unregisterAudioPlayer(player: AudioPlayer): void {
  if (audioPlayer !== player) return;
  audioPlayer.setActiveForLockScreen(false);
  audioPlayer = null;
  activeSource = null;
}

export async function playAudio(source: string, track?: MusicTrack): Promise<void> {
  if (!source || !/^https?:\/\//i.test(source)) {
    throw new Error('A valid authorised audio URL is required for playback.');
  }
  if (!audioPlayer) {
    throw new Error('Audio engine is still starting. Please try again.');
  }

  if (activeSource !== source) {
    audioPlayer.replace(source);
    activeSource = source;
  }

  if (track) {
    audioPlayer.setActiveForLockScreen(true, {
      title: track.title,
      artist: track.artists.map((artist) => artist.name).join(', '),
      albumTitle: track.album ?? undefined,
      artworkUrl: track.artworkUrl ?? undefined,
    });
  }

  audioPlayer.play();
}

export function pauseAudio(): void {
  audioPlayer?.pause();
}

export function resumeAudio(): void {
  audioPlayer?.play();
}

export async function seekAudio(seconds: number): Promise<void> {
  if (!audioPlayer) return;
  await audioPlayer.seekTo(Math.max(0, seconds));
}

export function clearAudioSession(): void {
  audioPlayer?.pause();
  audioPlayer?.clearLockScreenControls();
  activeSource = null;
}

const streamUrlCache = new Map<string, string>();

export async function playTrack(track: MusicTrack): Promise<void> {
  let source = track.streamUrl || streamUrlCache.get(track.id);
  if (!source) {
    source = await getPlaybackUrl(track.id);
    streamUrlCache.set(track.id, source);
  }
  await playAudio(source, track);
}
