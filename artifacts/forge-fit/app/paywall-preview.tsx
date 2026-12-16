import React from 'react';
import { Platform } from 'react-native';
import { Redirect, router } from 'expo-router';
import { GiftPaywall } from '@/components/GiftPaywall';
import { PremiumSuccessCelebration } from '@/components/FitUI';
import { queueCoachKickoff } from '@/lib/coachKickoffStore';

/**
 * Web-only design preview of the purchase flow. There is no store on the web, so the purchase is
 * simulated to show the welcome sequence. Native builds never reach this route.
 */
export default function PaywallPreview() {
  const [welcome, setWelcome] = React.useState(false);
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  if (welcome) return <PremiumSuccessCelebration visible modal={false} onDone={() => router.replace('/(tabs)/coach')} />;
  return <GiftPaywall previewMode onUnlock={() => router.replace('/')} onPurchaseSuccess={() => { queueCoachKickoff(); setWelcome(true); }} />;
}
