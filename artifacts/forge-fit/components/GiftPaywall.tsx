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
import { GIFT_ANNUAL, GIFT_MONTHLY, GIFT_STORAGE_KEY, REGULAR_ANNUAL, REGULAR_MONTHLY, percentOff, regularPriceFor, type GiftState } from '@/lib/santaGift';

type PaywallProps = React.ComponentProps<typeof Paywall>;

/**
 * The purchase screen, with Santa's gift in front of it during the winter season: the sleigh scene
 * and scratch ticket play once, and a claimed gift lowers the prices until the season ends. In the
 * store builds the gift only appears when a "santa" offering exists, so the ticket never promises a
 * price the store would not charge.
 */
export function GiftPaywall(props: PaywallProps) {
  const { language } = useFit();
  const { monthlyPackage, annualPackage, isLoading } = useSubscription();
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
  // The winter prices are the normal prices: whoever skips the ticket sees them too. In the store builds
  // the ticket only plays once the store really charges less than the old price.
  const storeMonthly = monthlyPackage?.product.price;
  const hasGiftPrices = preview || (storeMonthly !== undefined && storeMonthly < REGULAR_MONTHLY);
  if (state !== null || !hasGiftPrices) return <Paywall {...props} gift={hasGiftPrices} />;

  const money = (pkg: { product: { priceString: string } } | undefined, amount: number) => pkg?.product.priceString ?? getPremiumPreviewProduct(language, amount).priceString;
  const wasMoney = (pkg: { product: { price: number; currencyCode: string } } | undefined, amount: number, kind: 'monthly' | 'annual') => {
    if (!pkg) return getPremiumPreviewProduct(language, amount).priceString;
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: pkg.product.currencyCode }).format(regularPriceFor(pkg.product.price, kind)); } catch { return ''; }
  };
  return <SantaGift
    language={language}
    monthlyGift={money(monthlyPackage, GIFT_MONTHLY)}
    annualGift={money(annualPackage, GIFT_ANNUAL)}
    monthlyRegular={wasMoney(monthlyPackage, REGULAR_MONTHLY, 'monthly')}
    annualRegular={wasMoney(annualPackage, REGULAR_ANNUAL, 'annual')}
    percent={percentOff(preview ? REGULAR_MONTHLY : regularPriceFor(storeMonthly ?? GIFT_MONTHLY, 'monthly'), preview ? GIFT_MONTHLY : storeMonthly ?? GIFT_MONTHLY)}
    onClaim={() => save('claimed')}
    onSkip={() => save('skipped')}
  />;
}
