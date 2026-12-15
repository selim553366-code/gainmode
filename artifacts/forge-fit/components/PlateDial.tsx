import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { Ionicons } from '@/components/AppIcon';
import type { Meal } from '@/context/FitContext';

/** Meal colours on the plate rim, in the order the day is eaten. */
export const MEAL_SLICE_COLORS: Record<Meal['type'], string> = {
  breakfast: '#FFD166',
  lunch: '#FF9F43',
  dinner: '#FB7185',
  snack: '#FFFFFF',
};

/** Macro colours that read on the blue calorie card. */
export const MACRO_RING_COLORS = { protein: '#7DD3FC', carbs: '#A3E635', fat: '#D8B4FE' } as const;

const MEAL_ORDER: Meal['type'][] = ['breakfast', 'lunch', 'dinner', 'snack'];

function Ring({ c, r, stroke, track, segments }: { c: number; r: number; stroke: number; track: string; segments: { from: number; to: number; color: string }[] }) {
  const circumference = 2 * Math.PI * r;
  return <>
    <Circle cx={c} cy={c} r={r} stroke={track} strokeWidth={stroke} fill="none" />
    {segments.map((segment, index) => {
      const length = Math.max(0, (segment.to - segment.from) * circumference);
      if (length < 0.5) return null;
      // Round caps reach half a stroke past each end, so the dash is drawn that much shorter.
      const dash = Math.max(0.01, length - stroke);
      return <Circle key={index} cx={c} cy={c} r={r} stroke={segment.color} strokeWidth={stroke} fill="none" strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference}`} strokeDashoffset={-(segment.from * circumference + Math.min(stroke, length) / 2)} />;
    })}
  </>;
}

/**
 * Today's food as a plate seen from above: the rim fills with one slice per meal, in that meal's
 * colour, toward the calorie goal; three thin rings inside track protein, carbs and fat.
 */
export function PlateDial({ meals, calorieGoal, macros, goals, size = 132 }: {
  meals: Meal[];
  calorieGoal: number | null;
  macros: { protein: number; carbs: number; fat: number };
  goals: { protein: number | null; carbs: number | null; fat: number | null };
  size?: number;
}) {
  const c = size / 2;
  const rim = 10;
  const thin = 5;
  const rimR = c - rim / 2;
  const gap = 0.018;
  let cursor = 0;
  const slices: { from: number; to: number; color: string }[] = [];
  if (calorieGoal) {
    for (const type of MEAL_ORDER) {
      const kcal = meals.filter((meal) => meal.type === type).reduce((sum, meal) => sum + meal.calories, 0);
      if (!kcal) continue;
      const to = Math.min(1, cursor + kcal / calorieGoal);
      slices.push({ from: cursor, to: Math.max(cursor, to - gap), color: MEAL_SLICE_COLORS[type] });
      cursor = to;
      if (cursor >= 1) break;
    }
  }
  const macroRing = (key: keyof typeof MACRO_RING_COLORS, index: number) => {
    const goal = goals[key];
    const ratio = goal ? Math.min(1, macros[key] / goal) : 0;
    return <Ring key={key} c={c} r={rimR - rim / 2 - 6 - thin / 2 - index * (thin + 3)} stroke={thin} track="rgba(255,255,255,0.14)"
      segments={[{ from: 0, to: ratio, color: MACRO_RING_COLORS[key] }]} />;
  };
  const plateR = rimR - rim / 2 - 6 - 3 * (thin + 3) - 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${c}, ${c}`}>
          <Ring c={c} r={rimR} stroke={rim} track="rgba(255,255,255,0.2)" segments={slices} />
          {macroRing('protein', 0)}
          {macroRing('carbs', 1)}
          {macroRing('fat', 2)}
          <Circle cx={c} cy={c} r={plateR} fill="rgba(255,255,255,0.14)" />
        </G>
      </Svg>
      <View style={{ position: 'absolute' }}>
        <Ionicons name="restaurant-outline" size={Math.round(plateR * 0.9)} color="rgba(255,255,255,0.85)" />
      </View>
    </View>
  );
}
