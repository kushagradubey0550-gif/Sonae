import { useSyncExternalStore } from 'react';
import { AudioPlaybackRuntime } from './AudioPlaybackRuntime';

// Expo Router can render layouts on the server, where the browser Audio API
// does not exist. Mount the Expo Audio hooks only after client hydration.
const subscribeToHydration = (_onStoreChange: () => void) => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function AudioPlaybackBridge() {
  const isClient = useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (!isClient) return null;

  return <AudioPlaybackRuntime />;
}
