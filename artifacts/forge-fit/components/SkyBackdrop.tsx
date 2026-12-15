import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { useColors } from '@/hooks/useColors';

/**
 * The soft sky behind the welcome screen, onboarding and the app's pages: a clear blue fading to white,
 * deep navy in dark mode. In light mode two soft, blurred blue glows sit along the top edge.
 */
export function SkyBackdrop() {
  const colors = useColors();
  const dark = colors.colorScheme === 'dark';
  const sky = dark ? ['#1A3F8F', '#0E1E42', colors.background] as const : ['#94C2FF', '#CFE4FF', '#F3F8FE'] as const;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: dark ? colors.background : '#F3F8FE' }]}>
    <LinearGradient colors={sky} locations={[0, 0.42, 0.85]} style={StyleSheet.absoluteFill} />
    {!dark ? <Svg style={styles.glow} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="skyGlowLeft" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#5B9BFF" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#5B9BFF" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="skyGlowRight" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#7FB4FF" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#7FB4FF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="18" cy="4" rx="58" ry="26" fill="url(#skyGlowLeft)" />
      <Ellipse cx="86" cy="10" rx="50" ry="22" fill="url(#skyGlowRight)" />
    </Svg> : null}
  </View>;
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: 0, left: 0 },
});
