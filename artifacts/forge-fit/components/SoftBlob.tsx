import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

let counter = 0;

/**
 * A soft coloured glow: an ellipse whose colour fades smoothly to nothing at its edge.
 * It looks the same on every platform, unlike a plain rounded view under a BlurView, which Android draws
 * as a hard-edged capsule because its blur is off by default.
 */
export function SoftBlob({ color, opacity = 1, style }: { color: string; opacity?: number; style?: StyleProp<ViewStyle> }) {
  const id = React.useRef(`softblob${counter += 1}`).current;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', opacity }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id={id} cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color} stopOpacity="0.95" />
            <Stop offset="0.45" stopColor={color} stopOpacity="0.6" />
            <Stop offset="0.75" stopColor={color} stopOpacity="0.2" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="50" cy="50" rx="50" ry="50" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
