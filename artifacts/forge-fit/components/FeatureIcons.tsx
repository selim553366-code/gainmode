'use no memo';
import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { FEATURE_TONES } from '@/lib/featureTones';

const SPARK = '#FFFFFF';

/** A four-point sparkle centred on (x, y). */
function Spark({ x, y, r }: { x: number; y: number; r: number }) {
  const k = r * 0.3;
  return <Path d={`M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k}Z`} fill={SPARK} />;
}

/** Hand-drawn glyphs for the four things GainMode Access unlocks, on glossy gradient tiles. */
export function FeatureIcon({ index, size = 44 }: { index: number; size?: number }) {
  const [from, to] = FEATURE_TONES[index] ?? FEATURE_TONES[0];
  const id = `fi${index}`;
  // The only other colour is the tile's own, showing through the white glyph as its details.
  const ink = to;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="48" height="48" rx="14" fill={`url(#${id})`} />
      <Path d="M0 15 Q0 0 15 0 H33 Q48 0 48 15 V21 Q24 29 0 21Z" fill="#FFFFFF" opacity={0.17} />
      {index === 0 ? (
        <G>
          {/* a chat bubble with FitBud's smile */}
          <Rect x="9" y="10" width="30" height="21" rx="10" fill="#FFFFFF" />
          <Path d="M16 29 L14 38 L25 30Z" fill="#FFFFFF" />
          <Circle cx="19.5" cy="20" r="2.5" fill={ink} />
          <Circle cx="28.5" cy="20" r="2.5" fill={ink} />
          <Path d="M18.5 24.5 Q24 29.5 29.5 24.5" stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <Spark x={38} y={11} r={5.5} />
        </G>
      ) : null}
      {index === 1 ? (
        <G>
          {/* a viewfinder around a plate with an apple */}
          <G stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none">
            <Path d="M10 17 V13.5 Q10 10 13.5 10 H17" />
            <Path d="M31 10 H34.5 Q38 10 38 13.5 V17" />
            <Path d="M38 31 V34.5 Q38 38 34.5 38 H31" />
            <Path d="M17 38 H13.5 Q10 38 10 34.5 V31" />
          </G>
          <Circle cx="24" cy="24" r="8.5" fill="#FFFFFF" />
          <Circle cx="24" cy="25.5" r="4.4" fill={ink} />
          <Path d="M24 21.6 Q25.6 18.6 28.4 19.4 Q27.4 22.2 24 21.6Z" fill={ink} />
        </G>
      ) : null}
      {index === 2 ? (
        <G>
          {/* a tilted dumbbell */}
          <G transform="translate(24 25) rotate(-35) scale(1.2) translate(-24 -25)">
            <Rect x="12" y="23.3" width="24" height="3.4" rx="1.7" fill="#FFFFFF" />
            <Rect x="8" y="17" width="6" height="16" rx="3" fill="#FFFFFF" />
            <Rect x="34" y="17" width="6" height="16" rx="3" fill="#FFFFFF" />
            <Rect x="14.4" y="19.2" width="3.6" height="11.6" rx="1.8" fill={ink} opacity={0.55} />
            <Rect x="30" y="19.2" width="3.6" height="11.6" rx="1.8" fill={ink} opacity={0.55} />
          </G>
          <Spark x={38} y={10} r={5.5} />
          <Spark x={10} y={38} r={3.6} />
        </G>
      ) : null}
      {index === 3 ? (
        <G>
          {/* rising bars with a trend line */}
          <Rect x="9.5" y="29" width="7" height="9" rx="2.2" fill="#FFFFFF" opacity={0.65} />
          <Rect x="20.5" y="23" width="7" height="15" rx="2.2" fill="#FFFFFF" opacity={0.85} />
          <Rect x="31.5" y="15" width="7" height="23" rx="2.2" fill="#FFFFFF" />
          <Path d="M9 22 L19 15.5 L26 18.5 L38 8" stroke={SPARK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Circle cx="38" cy="8" r="3.4" fill={SPARK} />
        </G>
      ) : null}
    </Svg>
  );
}
