'use no memo';
import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { EASE_IN_OUT, EASE_OUT, PressableScale as Pressable } from '@/components/Motion';
import Reanimated, { FadeInDown, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import { SoftBlob } from '@/components/SoftBlob';
import { SnowCap } from '@/components/Snow';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useFit } from '@/context/FitContext';
import { translate } from '@/lib/i18n';
import { Feather, Ionicons } from '@/components/AppIcon';
import { router, Tabs } from 'expo-router';
import { EXPO_GO_ACCESS_BYPASS, SUBSCRIPTION_PURCHASE_ENABLED, useSubscription } from '@/lib/revenuecat';
import { requiresSubscriptionGate } from '@/lib/entryFlow';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dailyMoodPromptWindow, shouldShowDailyMoodPrompt } from '@/lib/dailyMood';
import { PREMIUM_ENTITLEMENT_IDENTIFIER } from '@/lib/premiumAccess';
import { localDateKey } from '@/lib/nutritionDates';
import { offerQueuedWidget } from '@/components/WidgetOffer';

const tabOrder = ['index', 'nutrition', 'coach', 'plan', 'progress'];

type TabRoute = { key: string; name: string };
type TabBarProps = {
  state: { index: number; routes: TabRoute[] };
  descriptors: Record<string, { options: { title?: string } }>;
  emitter: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented?: boolean };
  };
  navigateToTab: (routeKey: string) => void;
};

function CoachTabButton({ focused, label, onPress, colors }: { focused: boolean; label: string; onPress: () => void; colors: ReturnType<typeof useColors> }) {
  const { coachThinking } = useFit();
  const logoScale = React.useRef(new Animated.Value(focused ? 0.9 : 1)).current;
  const thinkingTransition = React.useRef(new Animated.Value(coachThinking ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.spring(logoScale, {
      toValue: focused ? 0.9 : 1,
      friction: 7,
      tension: 70,
      useNativeDriver: true,
    }).start();
  }, [focused, logoScale]);
  React.useEffect(() => {
    Animated.timing(thinkingTransition, { toValue: coachThinking ? 1 : 0, duration: 360, useNativeDriver: true }).start();
  }, [coachThinking, thinkingTransition]);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.coachTabItem}
    >
      <View style={[styles.coachTabButton, { shadowColor: '#000000' }]}>
        <Animated.View style={{ transform: [{ scale: logoScale }] }}>
          <Animated.View style={[styles.coachTabCircle, { backgroundColor: colors.secondary, borderColor: focused ? colors.accent : colors.card, shadowColor: '#000000' }]}>
            <Animated.Image source={require('@/assets/images/coach-tab-custom.webp')} resizeMode="cover" style={[styles.coachTabImage, { opacity: thinkingTransition.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} />
            <Animated.Image source={require('@/assets/images/coach-thinking-custom.webp')} resizeMode="cover" style={[styles.coachTabImage, styles.coachThinkingImage, styles.coachThinkingOverlay, { opacity: thinkingTransition }]} />
          </Animated.View>
        </Animated.View>
        <Text style={[styles.coachTabLabel, { color: focused ? colors.foreground : colors.mutedForeground }]}>{label}</Text>
        {focused ? <View style={[styles.coachTabDot, { backgroundColor: colors.accent }]} /> : null}
      </View>
    </Pressable>
  );
}

// Focused tab icon lifts slightly; 200ms ease-out keeps it under the threshold for something tapped all day.
function TabIcon({ focused, children }: { focused: boolean; children: React.ReactNode }) {
  const progress = useSharedValue(focused ? 1 : 0);
  React.useEffect(() => {
    progress.set(withTiming(focused ? 1 : 0, { duration: 200, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
  }, [focused, progress]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -2 * progress.get() }, { scale: 1 + 0.08 * progress.get() }],
  }));
  return <Reanimated.View style={style}>{children}</Reanimated.View>;
}

type TabLayout = { x: number; width: number };

// Pill that glides behind the active tab. Absolutely positioned and childless, so animating width is safe.
function TabIndicator({ layout, visible, color, border }: { layout?: TabLayout; visible: boolean; color: string; border: string }) {
  const x = useSharedValue(layout?.x ?? 0);
  const width = useSharedValue(layout?.width ?? 0);
  const opacity = useSharedValue(0);
  const placed = React.useRef(false);
  React.useEffect(() => {
    if (!layout) return;
    const config = { duration: 250, easing: EASE_IN_OUT, reduceMotion: ReduceMotion.System };
    if (!placed.current) {
      x.set(layout.x);
      width.set(layout.width);
      placed.current = true;
    } else {
      x.set(withTiming(layout.x, config));
      width.set(withTiming(layout.width, config));
    }
  }, [layout, width, x]);
  React.useEffect(() => {
    opacity.set(withTiming(visible && layout ? 1 : 0, { duration: 180, easing: EASE_OUT }));
  }, [layout, opacity, visible]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get(), width: width.get(), transform: [{ translateX: x.get() }] }));
  return <Reanimated.View pointerEvents="none" style={[styles.tabIndicator, { backgroundColor: color, borderColor: border }, style]} />;
}

function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const routes = tabOrder
    .map((name) => state.routes.find((route) => route.name === name))
    .filter((route): route is typeof state.routes[number] => Boolean(route));
  const [layouts, setLayouts] = React.useState<Record<string, TabLayout>>({});
  const focusedRoute = state.routes[state.index];
  const dark = colors.colorScheme === 'dark';
  const handlePress = (route: typeof routes[number]) => {
    if (focusedRoute?.key !== route.key) Haptics.selectionAsync().catch(() => undefined);
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!event.defaultPrevented) navigateToTab(route.key);
  };
  const iconForRoute = (name: string): React.ComponentProps<typeof Feather>['name'] => {
    if (name === 'index') return 'home';
    if (name === 'nutrition') return 'pie-chart';
    if (name === 'plan') return 'activity';
    if (name === 'progress') return 'trending-up-outline';
    return 'users';
  };

  return (
    <View pointerEvents="box-none" style={[styles.tabBarOverlay, { paddingBottom: Math.max(insets.bottom, 10) }]}>
       <View style={[styles.tabBar, { borderColor: dark ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.75)', shadowColor: dark ? '#000000' : '#1E3A8A' }]}>
         <SnowCap radius={6} seed={61} depth={8} delay={1100} left={40} right="62%" />
         <SnowCap radius={6} seed={62} depth={8} delay={1250} left="62%" right={40} />
         <View pointerEvents="none" style={styles.tabBarGlassMask}>
           <BlurView intensity={85} tint={dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
           <View style={[StyleSheet.absoluteFill, styles.tabBarGlassTint, { backgroundColor: dark ? 'rgba(28,32,40,0.34)' : 'rgba(255,255,255,0.3)' }]} />
           <LinearGradient pointerEvents="none" colors={dark ? ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.07)'] : ['rgba(255,255,255,0.7)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.32)']} locations={[0, 0.5, 1]} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
           <View style={[styles.tabBarSheen, { backgroundColor: dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.95)' }]} />
         </View>
         <View style={styles.tabBarContent}>
          <TabIndicator layout={focusedRoute ? layouts[focusedRoute.key] : undefined} visible={focusedRoute?.name !== 'coach'} color={dark ? 'rgba(255,255,255,0.13)' : 'rgba(255,255,255,0.55)'} border={dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.9)'} />
          {routes.map((route) => {
          const descriptor = descriptors[route.key];
          const focused = state.index === state.routes.findIndex((item) => item.key === route.key);
          const label = typeof descriptor.options.title === 'string' ? descriptor.options.title : route.name;
          if (route.name === 'coach') {
            return (
              <CoachTabButton
                key={route.key}
                focused={focused}
                label={label}
                onPress={() => handlePress(route)}
                colors={colors}
              />
            );
          }
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => handlePress(route)}
              onLayout={(event) => {
                const { x, width } = event.nativeEvent.layout;
                setLayouts((current) => (current[route.key]?.x === x + 6 && current[route.key]?.width === width - 12 ? current : { ...current, [route.key]: { x: x + 6, width: width - 12 } }));
              }}
              style={styles.tabItem}
            >
               <TabIcon focused={focused}><Feather name={iconForRoute(route.name)} size={22} color={focused ? colors.primary : colors.mutedForeground} /></TabIcon>
               <Text style={[styles.tabLabel, { color: focused ? colors.primary : colors.mutedForeground }]}>{label}</Text>
            </Pressable>
          );
          })}
         </View>
      </View>
    </View>
  );
}

const MOOD_PROMPT_HANDLED_KEY = 'gainmode-mood-prompt-handled-window';

const moodPromptEntering = FadeInDown.duration(320).delay(400).easing(EASE_OUT).reduceMotion(ReduceMotion.System);

function DailyMoodPrompt() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, onboardingComplete, dailyMoodCompletedDate, registeredAt } = useFit();
  const { customerInfo } = useSubscription();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  // Windows are counted from when the subscription started; the account's start is the fallback.
  const subscribedAt = customerInfo?.entitlements.active[PREMIUM_ENTITLEMENT_IDENTIFIER]?.originalPurchaseDate ?? registeredAt;
  const [now, setNow] = React.useState(Date.now());
  // undefined while the stored value loads, so the banner never flashes for an already handled window.
  const [handledWindow, setHandledWindow] = React.useState<number | null | undefined>(undefined);

  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    AsyncStorage.getItem(MOOD_PROMPT_HANDLED_KEY)
      .then((stored) => setHandledWindow(stored !== null && Number.isFinite(Number(stored)) ? Number(stored) : null))
      .catch(() => setHandledWindow(null));
    return () => clearInterval(timer);
  }, []);

  const promptWindow = dailyMoodPromptWindow(subscribedAt, now);
  const markHandled = () => {
    if (promptWindow === null) return;
    setHandledWindow(promptWindow);
    AsyncStorage.setItem(MOOD_PROMPT_HANDLED_KEY, String(promptWindow)).catch(() => undefined);
  };

  if (new Date(now).getDay() === 0) return null; // Sundays are for the weekly Wrapped
  if (!onboardingComplete || handledWindow === undefined || !shouldShowDailyMoodPrompt(promptWindow, handledWindow) || dailyMoodCompletedDate === localDateKey()) return null;

  return (
    <View pointerEvents="box-none" style={[styles.moodPromptOverlay, { top: insets.top + 10 }]}>
      <Reanimated.View entering={moodPromptEntering} style={[styles.moodPrompt, { shadowColor: '#000000' }]}>
        <View style={styles.moodBlobs} pointerEvents="none">
          <SoftBlob color="#2F6BFF" style={{ left: -70, top: -85, width: 230, height: 230 }} />
          <SoftBlob color="#3B82F6" opacity={0.75} style={{ left: 120, top: -10, width: 200, height: 170 }} />
          <SoftBlob color="#1D4ED8" style={{ right: -80, top: -75, width: 210, height: 210 }} />
          <BlurView intensity={42} tint="dark" style={StyleSheet.absoluteFill} />
        </View>
        <View style={styles.moodPromptIcon}><Ionicons name="analytics-outline" size={19} color="#FFFFFF" /></View>
        <View style={styles.moodPromptCopy}><Text style={[styles.moodPromptTitle, { color: '#FFFFFF' }]}>{t('dailyMoodPromptTitle')}</Text><Text style={[styles.moodPromptBody, { color: 'rgba(255,255,255,0.78)' }]}>{t('dailyMoodPromptBody')}</Text></View>
        <Pressable accessibilityRole="button" onPress={() => { markHandled(); router.push('/daily-mood'); }} style={({ pressed }) => [styles.moodPromptButton, { backgroundColor: '#FFFFFF', opacity: pressed ? 0.72 : 1 }]}><Text style={[styles.moodPromptButtonText, { color: '#0B1220' }]}>{t('dailyMoodOpen')}</Text></Pressable>
        <Pressable accessibilityLabel={t('dailyMoodLater')} onPress={markHandled} hitSlop={8}><Ionicons name="close" size={18} color="#FFFFFF" /></Pressable>
      </Reanimated.View>
    </View>
  );
}

export default function TabLayout() {
  const colors = useColors();
  const { isPremium } = useFit();
  const { language } = useFit();
  const subscriptionGateActive = requiresSubscriptionGate({
    isPremium,
    subscriptionPurchaseEnabled: SUBSCRIPTION_PURCHASE_ENABLED,
    isExpoGo: EXPO_GO_ACCESS_BYPASS,
  });
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  React.useEffect(() => {
    if (subscriptionGateActive) router.replace('/');
  }, [subscriptionGateActive]);
  // A widget offer queued by a purchase in an earlier session shows once the app opens again.
  React.useEffect(() => { if (isPremium) void offerQueuedWidget(); }, [isPremium]);
  if (subscriptionGateActive) return null;
  return (
    <View style={{ flex: 1 }}>
      <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
        <Tabs.Screen name="index" options={{ title: t('today') }} />
        <Tabs.Screen name="nutrition" options={{ title: t('nutrition') }} />
        <Tabs.Screen name="plan" options={{ title: t('plan') }} />
        <Tabs.Screen name="coach" options={{ title: t('coachTitle') }} />
         <Tabs.Screen name="progress" options={{ title: t('progress') }} />
      </Tabs>
      <DailyMoodPrompt />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, zIndex: 10 },
  tabBar: { height: 76, borderRadius: 38, borderWidth: 1, overflow: 'visible', backgroundColor: 'transparent', shadowOpacity: 0.18, shadowRadius: 30, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  tabBarSheen: { position: 'absolute', top: 0, left: 28, right: 28, height: 1 },
  tabBarGlassMask: { ...StyleSheet.absoluteFill, borderRadius: 38, overflow: 'hidden' },
  tabBarGlassTint: { borderRadius: 38 },
  tabBarContent: { flex: 1, flexDirection: 'row', alignItems: 'stretch', paddingHorizontal: 4, zIndex: 1 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 5, paddingBottom: 9, paddingTop: 12 },
  tabIndicator: { position: 'absolute', left: 0, top: 6, bottom: 6, borderRadius: 32, borderWidth: 1, shadowColor: '#1E3A8A', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  tabLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 0.1 },
  coachTabItem: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', overflow: 'visible' },
  coachTabButton: { position: 'absolute', top: -34, alignItems: 'center', shadowOpacity: 0.16, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  coachTabCircle: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  coachTabImage: { width: 80, height: 80, borderRadius: 40 },
  coachThinkingImage: { width: 90, height: 90, transform: [{ translateY: 5 }] },
  coachThinkingOverlay: { position: 'absolute', left: -5, top: -5 },
  coachTabLabel: { fontFamily: 'Inter_700Bold', fontSize: 11, marginTop: 5, letterSpacing: 0.2 },
  coachTabDot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  moodPromptOverlay: { position: 'absolute', left: 14, right: 14, zIndex: 20 },
  moodPrompt: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#0B1220', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  moodBlobs: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  moodBlob: { position: 'absolute', borderRadius: 999 },
  moodPromptIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  moodPromptCopy: { flex: 1, minWidth: 0 },
  moodPromptTitle: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  moodPromptBody: { fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 14, marginTop: 2 },
  moodPromptButton: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  moodPromptButtonText: { fontFamily: 'Inter_700Bold', fontSize: 10 },
});
