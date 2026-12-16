'use no memo';
import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Hand-drawn winter art for the gift sequence: reindeer, sleigh with Santa, and the gift box. */

export function Reindeer({ size = 150 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 160 192">
      <Defs>
        <LinearGradient id="rdFur" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#C98A4B" />
          <Stop offset="1" stopColor="#9A5E2B" />
        </LinearGradient>
        <RadialGradient id="rdNose" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#FF8A80" />
          <Stop offset="0.5" stopColor="#F2271C" />
          <Stop offset="1" stopColor="#B3120C" />
        </RadialGradient>
        <RadialGradient id="rdGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FF5348" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#FF5348" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* legs */}
      <Rect x="48" y="156" width="20" height="26" rx="10" fill="#9A5E2B" />
      <Rect x="92" y="156" width="20" height="26" rx="10" fill="#9A5E2B" />
      <Ellipse cx="58" cy="183" rx="12" ry="6" fill="#4A2B14" />
      <Ellipse cx="102" cy="183" rx="12" ry="6" fill="#4A2B14" />
      {/* body */}
      <Ellipse cx="80" cy="146" rx="48" ry="36" fill="url(#rdFur)" />
      <Ellipse cx="80" cy="150" rx="26" ry="28" fill="#F1D9AE" />
      <Path d="M44 128 Q80 168 116 128" stroke="#1B2A5A" strokeWidth="8" strokeLinecap="round" fill="none" />
      <Circle cx="80" cy="152" r="9" fill="#F5C542" />
      <Circle cx="77" cy="149" r="3" fill="#FFF3B8" />
      {/* antlers */}
      <G stroke="#6B4018" strokeWidth="7" strokeLinecap="round" fill="none">
        <Path d="M60 50 Q46 30 40 8" />
        <Path d="M52 34 Q38 32 28 38" />
        <Path d="M45 20 Q56 12 62 6" />
        <Path d="M100 50 Q114 30 120 8" />
        <Path d="M108 34 Q122 32 132 38" />
        <Path d="M115 20 Q104 12 98 6" />
      </G>
      {/* ears */}
      <Ellipse cx="36" cy="66" rx="17" ry="8" fill="#B77A3E" transform="rotate(-22 36 66)" />
      <Ellipse cx="38" cy="66" rx="10" ry="4.5" fill="#F4B8A8" transform="rotate(-22 38 66)" />
      <Ellipse cx="124" cy="66" rx="17" ry="8" fill="#B77A3E" transform="rotate(22 124 66)" />
      <Ellipse cx="122" cy="66" rx="10" ry="4.5" fill="#F4B8A8" transform="rotate(22 122 66)" />
      {/* head */}
      <Ellipse cx="80" cy="86" rx="41" ry="43" fill="url(#rdFur)" />
      <Ellipse cx="80" cy="106" rx="25" ry="19" fill="#F1D9AE" />
      <Circle cx="80" cy="100" r="22" fill="url(#rdGlow)" />
      <Circle cx="80" cy="99" r="10.5" fill="url(#rdNose)" />
      <Circle cx="76.5" cy="95.5" r="3" fill="#FFFFFF" opacity="0.75" />
      <Circle cx="63" cy="78" r="8" fill="#FFFFFF" />
      <Circle cx="97" cy="78" r="8" fill="#FFFFFF" />
      <Circle cx="64" cy="79" r="4.6" fill="#2B1B10" />
      <Circle cx="98" cy="79" r="4.6" fill="#2B1B10" />
      <Circle cx="65.5" cy="77" r="1.6" fill="#FFFFFF" />
      <Circle cx="99.5" cy="77" r="1.6" fill="#FFFFFF" />
      <Path d="M70 114 Q80 123 90 114" stroke="#5A2A1A" strokeWidth="3" strokeLinecap="round" fill="none" />
      <Ellipse cx="55" cy="95" rx="7" ry="4.5" fill="#F29A8C" opacity="0.55" />
      <Ellipse cx="105" cy="95" rx="7" ry="4.5" fill="#F29A8C" opacity="0.55" />
    </Svg>
  );
}

/** The sleigh and Santa from the waist up. The waving arm is separate so it can move. */
export function SleighBody({ width = 300 }: { width?: number }) {
  return (
    <Svg width={width} height={width * 0.86} viewBox="0 0 300 258">
      <Defs>
        <LinearGradient id="slRed" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E23A35" />
          <Stop offset="1" stopColor="#A4181F" />
        </LinearGradient>
        <LinearGradient id="slGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFE08A" />
          <Stop offset="1" stopColor="#D9A12B" />
        </LinearGradient>
      </Defs>
      {/* sack and presents behind Santa */}
      <Path d="M196 150 Q182 108 214 96 Q250 94 262 132 Q272 168 246 176 L206 176 Z" fill="#1F3A8A" />
      <Path d="M206 98 Q214 82 226 92" stroke="#F5C542" strokeWidth="5" strokeLinecap="round" fill="none" />
      <Circle cx="228" cy="140" r="9" fill="#FFFFFF" opacity="0.85" />
      <Rect x="58" y="146" width="42" height="36" rx="5" fill="#2E7D4F" />
      <Rect x="76" y="146" width="7" height="36" fill="#F5C542" />
      <Rect x="58" y="160" width="42" height="7" fill="#F5C542" />
      {/* Santa */}
      <Path d="M112 168 Q108 118 150 112 Q192 118 188 168 Z" fill="url(#slRed)" />
      <Rect x="112" y="154" width="76" height="12" fill="#1B1B22" />
      <Rect x="140" y="152" width="20" height="16" rx="3" fill="url(#slGold)" />
      <Ellipse cx="150" cy="118" rx="30" ry="10" fill="#FFFFFF" />
      <Circle cx="150" cy="84" r="30" fill="#F6C9A6" />
      <Ellipse cx="128" cy="92" rx="7" ry="5" fill="#F29A8C" opacity="0.6" />
      <Ellipse cx="172" cy="92" rx="7" ry="5" fill="#F29A8C" opacity="0.6" />
      <Circle cx="139" cy="80" r="3.2" fill="#2B1B10" />
      <Circle cx="161" cy="80" r="3.2" fill="#2B1B10" />
      <Path d="M120 86 Q120 134 150 136 Q180 134 180 86 Q166 106 150 102 Q134 106 120 86 Z" fill="#FFFFFF" />
      <Ellipse cx="141" cy="97" rx="11" ry="6.5" fill="#FFFFFF" />
      <Ellipse cx="159" cy="97" rx="11" ry="6.5" fill="#FFFFFF" />
      <Circle cx="150" cy="90" r="6" fill="#EFA08E" />
      <Path d="M144 112 Q150 118 156 112" stroke="#B5454B" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* hat */}
      <Path d="M121 66 Q124 20 160 14 Q186 12 202 44 Q192 52 180 66 Z" fill="url(#slRed)" />
      <Rect x="118" y="58" width="64" height="18" rx="9" fill="#FFFFFF" />
      <Circle cx="204" cy="42" r="10" fill="#FFFFFF" />
      {/* sleigh bowl */}
      <Path d="M44 164 L256 164 Q268 164 264 178 L246 226 Q241 238 228 238 L72 238 Q59 238 54 226 L36 178 Q32 164 44 164 Z" fill="url(#slRed)" />
      <Path d="M40 166 L260 166" stroke="url(#slGold)" strokeWidth="9" strokeLinecap="round" />
      <Path d="M70 190 Q150 212 230 190" stroke="url(#slGold)" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.9" />
      {/* runners */}
      <Path d="M52 252 L248 252" stroke="url(#slGold)" strokeWidth="8" strokeLinecap="round" />
      <Path d="M52 252 Q30 252 34 228" stroke="url(#slGold)" strokeWidth="8" strokeLinecap="round" fill="none" />
      <Path d="M248 252 Q270 252 266 228" stroke="url(#slGold)" strokeWidth="8" strokeLinecap="round" fill="none" />
      <Path d="M96 238 L96 252 M204 238 L204 252" stroke="url(#slGold)" strokeWidth="6" strokeLinecap="round" />
    </Svg>
  );
}

/** Santa's waving arm, drawn upright from the shoulder so a rotation about the bottom corner waves it. */
export function WavingArm() {
  return (
    <Svg width={50} height={92} viewBox="0 0 50 92">
      <Path d="M24 88 Q20 54 26 28" stroke="#C92A2E" strokeWidth="22" strokeLinecap="round" fill="none" />
      <Rect x="12" y="58" width="26" height="9" rx="4.5" fill="#FFFFFF" />
      <Circle cx="26" cy="20" r="13" fill="#6B3E1F" />
      <Ellipse cx="26" cy="31" rx="13" ry="5" fill="#FFFFFF" />
    </Svg>
  );
}

/** Two mittens and the sleeves reaching forward, used while Santa hands the present down. */
export function ReachingHands() {
  return (
    <Svg width={170} height={60} viewBox="0 0 170 60">
      <Path d="M22 0 Q24 26 38 38" stroke="#C92A2E" strokeWidth="22" strokeLinecap="round" fill="none" />
      <Path d="M148 0 Q146 26 132 38" stroke="#C92A2E" strokeWidth="22" strokeLinecap="round" fill="none" />
      <Circle cx="40" cy="42" r="14" fill="#6B3E1F" />
      <Circle cx="130" cy="42" r="14" fill="#6B3E1F" />
      <Ellipse cx="34" cy="30" rx="13" ry="5" fill="#FFFFFF" transform="rotate(30 34 30)" />
      <Ellipse cx="136" cy="30" rx="13" ry="5" fill="#FFFFFF" transform="rotate(-30 136 30)" />
    </Svg>
  );
}

export function GiftBottom({ size = 150 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.62} viewBox="0 0 150 93">
      <Defs>
        <LinearGradient id="gbRed" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#E8413C" />
          <Stop offset="1" stopColor="#AD1D26" />
        </LinearGradient>
      </Defs>
      <Rect x="6" y="0" width="138" height="93" rx="10" fill="url(#gbRed)" />
      <Rect x="63" y="0" width="24" height="93" fill="#F5C542" />
      <Rect x="63" y="0" width="7" height="93" fill="#FFE9A0" opacity="0.7" />
    </Svg>
  );
}

export function GiftLid({ size = 150 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.5} viewBox="0 0 150 75">
      <Defs>
        <LinearGradient id="glRed" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F04A44" />
          <Stop offset="1" stopColor="#B7212A" />
        </LinearGradient>
        <LinearGradient id="glGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFE08A" />
          <Stop offset="1" stopColor="#D9A12B" />
        </LinearGradient>
      </Defs>
      {/* bow */}
      <Path d="M75 40 Q40 -6 30 20 Q26 38 75 44 Z" fill="url(#glGold)" />
      <Path d="M75 40 Q110 -6 120 20 Q124 38 75 44 Z" fill="url(#glGold)" />
      <Path d="M75 44 Q58 26 44 24" stroke="#C48A1E" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M75 44 Q92 26 106 24" stroke="#C48A1E" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Rect x="0" y="38" width="150" height="34" rx="9" fill="url(#glRed)" />
      <Rect x="63" y="38" width="24" height="34" fill="url(#glGold)" />
      <Circle cx="75" cy="40" r="9" fill="url(#glGold)" />
    </Svg>
  );
}
