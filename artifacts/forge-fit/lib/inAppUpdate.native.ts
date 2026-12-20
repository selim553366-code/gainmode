import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Android: asks Google Play whether a newer version is published and, if so, shows Play's own
 * "update available" prompt. The download runs in the background and installs as soon as it finishes.
 * The module is loaded on demand so a build without it, the web preview and iOS simply do nothing.
 */
export async function checkForStoreUpdate() {
  if (Platform.OS !== 'android') return;
  try {
    const { default: SpInAppUpdates, IAUUpdateKind, AndroidInstallStatus } = require('sp-react-native-in-app-updates') as typeof import('sp-react-native-in-app-updates');
    const updates = new SpInAppUpdates(false);
    const result = await updates.checkNeedsUpdate({ curVersion: Constants.expoConfig?.version ?? '0.0.0' });
    if (!result.shouldUpdate) return;
    updates.addStatusUpdateListener((event) => {
      if (event.status === AndroidInstallStatus.DOWNLOADED) updates.installUpdate();
    });
    await updates.startUpdate({ updateType: IAUUpdateKind.FLEXIBLE });
  } catch {
    // Not installed through Google Play (sideload, debug build) or Play is unavailable: nothing to offer.
  }
}
