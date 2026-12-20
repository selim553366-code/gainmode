'use no memo';
import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { FoodKind } from '@/lib/foodPrice';

/** Small flat drawings of the everyday foods the monthly price is compared with. */
export function FoodIcon({ kind, size = 30 }: { kind: FoodKind; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {kind === 'doner' ? (
        <G transform="rotate(-38 20 20)">
          <Rect x="5" y="14" width="30" height="13" rx="6.5" fill="#F4D89E" />
          <Rect x="5" y="14" width="16" height="13" rx="6.5" fill="#E5E7EB" />
          <Path d="M13 14 V27" stroke="#CBD5E1" strokeWidth="1.2" />
          <Circle cx="33" cy="17.5" r="3.2" fill="#7BD36B" />
          <Circle cx="35" cy="22" r="3" fill="#F0524F" />
          <Circle cx="32" cy="25" r="2.6" fill="#B5652E" />
        </G>
      ) : null}
      {kind === 'coffee' ? (
        <G>
          <Ellipse cx="18" cy="34" rx="13" ry="3" fill="#CBD5E1" />
          <Path d="M7 15 H29 V23 Q29 32 18 32 Q7 32 7 23Z" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
          <Path d="M29 18 H31.5 Q35 18 35 22 Q35 26.5 30 26.5 H28.6" stroke="#E5E7EB" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <Ellipse cx="18" cy="15" rx="11" ry="3.2" fill="#A8683A" />
          <Path d="M18 17 Q13.5 14.6 15.2 13.4 Q16.8 12.8 18 14.4 Q19.2 12.8 20.8 13.4 Q22.5 14.6 18 17Z" fill="#F7E3C8" />
        </G>
      ) : null}
      {kind === 'currywurst' ? (
        <G>
          <Path d="M4 19 H36 L32 34 H8Z" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
          <Path d="M6.2 26 H33.8" stroke="#EF4444" strokeWidth="2" />
          <Ellipse cx="11" cy="16.5" rx="4" ry="4.8" fill="#B45309" />
          <Ellipse cx="18.5" cy="15" rx="4" ry="4.8" fill="#C2621A" />
          <Ellipse cx="26" cy="16" rx="4" ry="4.8" fill="#B45309" />
          <Ellipse cx="32" cy="18" rx="3.2" ry="4" fill="#C2621A" />
          <Path d="M6 13 Q10 8 15 12 Q19 8 24 12 Q28 8 33 13" stroke="#EF4444" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <Circle cx="14" cy="9" r="1" fill="#FBBF24" />
          <Circle cx="25" cy="8.5" r="1" fill="#FBBF24" />
          <Circle cx="20" cy="10.5" r="1" fill="#FBBF24" />
        </G>
      ) : null}
      {kind === 'croissant' ? (
        <G>
          <Path d="M4 27 Q5 11 20 11 Q35 11 36 27 Q30 23 26 26 Q22 21 20 22 Q18 21 14 26 Q10 23 4 27Z" fill="#E9A24E" />
          <Path d="M14 12.5 Q15 20 14 26 M20 11 V22 M26 12.5 Q25 20 26 26" stroke="#C57B2C" strokeWidth="1.7" fill="none" strokeLinecap="round" />
          <Path d="M9 16 Q12 13 16 12.4" stroke="#F8CB86" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </G>
      ) : null}
      {kind === 'tapa' ? (
        <G>
          <Ellipse cx="20" cy="33" rx="15" ry="4" fill="#E2E8F0" />
          <Rect x="9" y="19" width="22" height="13" rx="3" fill="#F1C27D" />
          <Rect x="9" y="19" width="22" height="4" rx="2" fill="#E5A85A" />
          <Path d="M12 25 Q17 22 22 25 Q26 28 29 25" stroke="#EF4444" strokeWidth="3" fill="none" strokeLinecap="round" />
          <Path d="M20 4 V22" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" />
          <Circle cx="20" cy="9.5" r="4.2" fill="#84CC16" />
          <Circle cx="20" cy="9.5" r="1.6" fill="#EF4444" />
        </G>
      ) : null}
      {kind === 'frikandel' ? (
        <G transform="rotate(-30 20 20)">
          <Rect x="4" y="13" width="32" height="14" rx="7" fill="#B4552D" />
          <Path d="M8 17 L13 22 L18 17 L23 22 L28 17 L32 21" stroke="#FDE68A" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="12" cy="24.5" r="1.4" fill="#F8FAFC" />
          <Circle cx="24" cy="24.8" r="1.4" fill="#F8FAFC" />
        </G>
      ) : null}
      {kind === 'nata' ? (
        <G>
          <Path d="M6 17 H34 L31 32 Q30 34 28 34 H12 Q10 34 9 32Z" fill="#E6A24E" />
          <Path d="M10 20 V32 M16 20 V33 M22 20 V33 M28 20 V32" stroke="#C57B2C" strokeWidth="1.2" />
          <Ellipse cx="20" cy="17" rx="14" ry="5" fill="#FDE68A" />
          <Circle cx="14" cy="16" r="1.7" fill="#B45309" />
          <Circle cx="23" cy="18" r="2" fill="#B45309" />
          <Circle cx="27" cy="15.8" r="1.2" fill="#B45309" />
        </G>
      ) : null}
      {kind === 'coxinha' ? (
        <G>
          <Path d="M20 4 Q31 14 33 25 Q34 35 20 35 Q6 35 7 25 Q9 14 20 4Z" fill="#E9A23B" />
          <Path d="M14 14 Q11 20 11.5 26" stroke="#F7CB7A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <Circle cx="24" cy="26" r="1.1" fill="#C57B2C" />
          <Circle cx="19" cy="30" r="1.1" fill="#C57B2C" />
          <Circle cx="26" cy="19" r="1.1" fill="#C57B2C" />
        </G>
      ) : null}
      {kind === 'taco' ? (
        <G>
          <Path d="M5 31 Q5 10 20 10 Q35 10 35 31Z" fill="#F6C453" />
          <Path d="M9 12 Q14 10.5 20 10.5" stroke="#FBE08A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <Path d="M8 17 Q11 13 14 17 Q17 13 20 17 Q23 13 26 17 Q29 13 32 17" stroke="#7BD36B" strokeWidth="3" fill="none" strokeLinecap="round" />
          <Circle cx="15" cy="18.5" r="2" fill="#F0524F" />
          <Circle cx="25" cy="18.5" r="2" fill="#F0524F" />
          <Path d="M5 31 Q20 24 35 31Z" fill="#E8A92D" />
        </G>
      ) : null}
      {kind === 'pierogi' ? (
        <G>
          <Path d="M4 28 Q4 10 20 10 Q36 10 36 28Z" fill="#F5E6C8" />
          <Path d="M4 28 H36" stroke="#E2C896" strokeWidth="2.6" strokeLinecap="round" />
          <Path d="M7 26 Q8 17 14 13.5 M33 26 Q32 17 26 13.5" stroke="#E7D2A6" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <Path d="M7 29.5 L9.5 27 M12 29.5 L14.5 27 M17 29.5 L19.5 27 M22 29.5 L24.5 27 M27 29.5 L29.5 27 M32 29.5 L34.4 27" stroke="#D9BF8C" strokeWidth="1.4" strokeLinecap="round" />
          <Path d="M17 7 Q19 3 23 5 Q21 8 17 7Z" fill="#84CC16" />
        </G>
      ) : null}
      {kind === 'ramen' ? (
        <G>
          <Path d="M30 4 L22 20 M34 6 L25 21" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
          <Path d="M4 19 H36 Q35 33 20 34 Q5 33 4 19Z" fill="#F87171" />
          <Ellipse cx="20" cy="19" rx="16" ry="4" fill="#F8D68B" />
          <Path d="M8 19 Q11 15.5 14 19 Q17 22.2 20 19 Q23 15.5 26 19 Q29 22.2 32 19" stroke="#FEF3C7" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <Ellipse cx="14" cy="18" rx="4" ry="3" fill="#FFFFFF" />
          <Circle cx="14" cy="18" r="1.6" fill="#F59E0B" />
          <Rect x="23.5" y="13.5" width="5" height="7" rx="1" fill="#1F2937" />
        </G>
      ) : null}
      {kind === 'kimbap' ? (
        <G>
          <Circle cx="13" cy="21" r="9.5" fill="#1F2937" />
          <Circle cx="13" cy="21" r="7.4" fill="#F8FAFC" />
          <Circle cx="10.5" cy="19" r="2" fill="#F97316" />
          <Circle cx="15.5" cy="19.5" r="1.9" fill="#FACC15" />
          <Circle cx="13" cy="24" r="2" fill="#65A30D" />
          <Circle cx="27" cy="17" r="9.5" fill="#1F2937" />
          <Circle cx="27" cy="17" r="7.4" fill="#F8FAFC" />
          <Circle cx="24.5" cy="15" r="2" fill="#F43F5E" />
          <Circle cx="29.5" cy="15.5" r="1.9" fill="#FACC15" />
          <Circle cx="27" cy="20" r="2" fill="#65A30D" />
        </G>
      ) : null}
      {kind === 'nasigoreng' ? (
        <G>
          <Ellipse cx="20" cy="30" rx="17" ry="5.5" fill="#F1F5F9" stroke="#E2E8F0" strokeWidth="1" />
          <Path d="M8 28 Q9 14 20 13 Q31 14 32 28 Q20 32 8 28Z" fill="#C2793C" />
          <Circle cx="13" cy="22" r="1.1" fill="#8A4F1E" />
          <Circle cx="27" cy="23" r="1.1" fill="#8A4F1E" />
          <Path d="M13 15 Q17 9 24 11 Q30 13 27 18 Q22 21 15 19 Q11 17.5 13 15Z" fill="#FFFFFF" />
          <Circle cx="20.5" cy="14.5" r="3" fill="#F59E0B" />
          <Circle cx="32" cy="29" r="3" fill="#A3E635" />
        </G>
      ) : null}
    </Svg>
  );
}
