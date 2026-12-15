export type EntryRoute = 'onboarding' | 'intro' | 'premium' | 'coach' | 'tabs';

export function getEntryRoute({
  onboardingComplete,
  introSeen,
  isPremium,
  subscriptionPurchaseEnabled,
  isExpoGo,
  coachIntroPending,
}: {
  onboardingComplete: boolean;
  introSeen: boolean;
  isPremium: boolean;
  subscriptionPurchaseEnabled: boolean;
  isExpoGo: boolean;
  coachIntroPending: boolean;
}): EntryRoute {
  if (!onboardingComplete) return 'onboarding';
  if (!introSeen) return 'intro';
  if (!isPremium && subscriptionPurchaseEnabled && !isExpoGo) return 'premium';
  return coachIntroPending ? 'coach' : 'tabs';
}