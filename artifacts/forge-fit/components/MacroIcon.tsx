import React from 'react';
import { Image } from 'react-native';

export type MacroKey = 'protein' | 'carbs' | 'fat';

const SOURCES = {
  protein: require('@/assets/images/macros/protein.webp'),
  carbs: require('@/assets/images/macros/carbs.webp'),
  fat: require('@/assets/images/macros/fat.webp'),
} as const;

/** The line icon for a macro: flexed arm for protein, wheat for carbs, a leaf-in-a-drop for fat. */
export function MacroIcon({ macro, size = 20, color }: { macro: MacroKey; size?: number; color: string }) {
  return <Image source={SOURCES[macro]} resizeMode="contain" style={{ width: size, height: size, tintColor: color }} />;
}
