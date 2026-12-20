import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'forge-fit-wrapped-seen';

/** Remembers which week's story was opened or dismissed, so the banner shows once. */
export async function wrappedSeen(weekKey: string) {
  try {
    return (await AsyncStorage.getItem(KEY)) === weekKey;
  } catch {
    return false;
  }
}

export function markWrappedSeen(weekKey: string) {
  void AsyncStorage.setItem(KEY, weekKey).catch(() => undefined);
}
