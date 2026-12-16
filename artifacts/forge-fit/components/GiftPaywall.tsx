'use no memo';
import React from 'react';
import { Platform, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Paywall } from '@/components/Paywall';
import { SantaGift } from '@/components/SantaGift';
import { useFit } from '@/context/FitContext';
import { getPremiumPreviewProduct } from '@/lib/i18n';
import { useSubscription } from '@/lib/revenuecat';
import { isWinterSeason } from '@/lib/season';
import { GIFT_ANNUAL, GIFT_MONTHLY, GIFT_STORAGE_KEY, REGULAR_ANNUAL, REGULAR_MONTHLY, percentOff, type GiftState } from '@/lib/santaGift';

type PaywallProps = React.ComponentProps<typeof Paywall>;

/**
 * The purchase screen, with Santa's gift in front of it during the winter season: the sleigh scene
 * and scratch ticket play once, and a claimed gift lowers the prices until the season ends. In the
 * store builds the gift only appears when a "santa" offering exists, so the ticket never promises a
 * price the store would not charge.
 */
export function GiftPaywall(props: PaywallProps) {
  const { language } = useFit();
  const { giftMonthlyPackage, giftAnnualPackage, monthlyPackage, annualPackage, isLoading } = useSubscription();
  const season = isWinterSeason();
  const [state, setState] = React.useState<GiftState | undefined>(undefined);
  React.useEffect(() => {
    let live = true;
    AsyncStorage.getItem(GIFT_STORAGE_KEY).then((value) => { if (live) setState(value === 'claimed' || value === 'skipped' ? value : null); }).catch(() => { if (live) setState(null); });
    return () => { live = false; };
  }, []);
  const save = (value: Exclude<GiftState, null>) => { setState(value); AsyncStorage.setItem(GIFT_STORAGE_KEY, value).catch(() => undefined); };

  if (!season) return <Paywall {...props} />;
  const preview = props.previewMode || Platform.OS === 'web';
  if (state === undefined || (!preview && isLoading)) return <View style={{ flex: 1, backgroundColor: '#0A1F5C' }} />;
  const hasGiftPrices = preview || Boolean(giftMonthlyPackage || giftAnnualPackage);
  if (state !== null || !hasGiftPrices) return <Paywall {...props} gift={state === 'claimed' && hasGiftPrices} />;

  const money = (pkg: { product: { priceString: string } } | undefined, amount: number) => pkg?.product.priceString ?? getPremiumPreviewProduct(language, amount).priceString;
  const giftMonthlyPrice = giftMonthlyPackage?.product.price ?? GIFT_MONTHLY;
  const regularMonthlyPrice = monthlyPackage?.product.price ?? REGULAR_MONTHLY;
  return <SantaGift
    language={language}
    monthlyGift={money(giftMonthlyPackage, GIFT_MONTHLY)}
    annualGift={money(giftAnnualPackage, GIFT_ANNUAL)}
    monthlyRegular={money(monthlyPackage, REGULAR_MONTHLY)}
    annualRegular={money(annualPackage, REGULAR_ANNUAL)}
    percent={percentOff(regularMonthlyPrice, giftMonthlyPrice)}
    onClaim={() => save('claimed')}
    onSkip={() => save('skipped')}
  />;
}
