import React from 'react';
import { Animated as RNAnimated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { ExerciseFigure } from '@/components/ExerciseFigure';
import type { MuscleGroup } from '@/lib/workoutPlan';
import type { EventIcon, ThingIcon } from '@/lib/wrappedCompare';
import { Text } from 'react-native';

/** 0 → 1 over `duration` ms after `delay`, re-rendering the caller on every frame. */
function useProgress(duration = 1200, delay = 250) {
  const anim = React.useRef(new RNAnimated.Value(0)).current;
  const [p, setP] = React.useState(0);
  React.useEffect(() => {
    const id = anim.addListener(({ value }) => setP(value));
    RNAnimated.timing(anim, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => anim.removeListener(id);
  }, [anim, duration, delay]);
  return p;
}

const W = 320;
const H = 250;
const WHITE = '#FFFFFF';
const soft = 'rgba(255,255,255,0.28)';
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const stagger = (p: number, i: number, n: number) => clamp((p - (i / n) * 0.55) / 0.45);

function Frame({ children }: { children: React.ReactNode }) {
  return <View style={styles.frame} pointerEvents="none">{children}</View>;
}

/** Seven pills that rise one after another, a quiet opener for the week. */
export function IntroVisual() {
  const p = useProgress(1400, 200);
  const heights = [0.5, 0.8, 0.62, 1, 0.74, 0.9, 0.56];
  return <Frame><Svg width={W} height={H}>
    {heights.map((h, i) => {
      const k = stagger(p, i, 7);
      const hh = 190 * h * k;
      return <Rect key={i} x={i * 45 + 4} y={H - 10 - hh} width={34} height={Math.max(hh, 0)} rx={17} fill={i === 3 ? WHITE : soft} />;
    })}
  </Svg></Frame>;
}

/** Minutes trained on each weekday, Monday to Sunday. */
export function WorkoutsVisual({ week }: { week: number[] }) {
  const p = useProgress(1300, 300);
  const max = Math.max(...week, 1);
  return <Frame><Svg width={W} height={H}>
    {week.map((m, i) => {
      const k = stagger(p, i, 7);
      const hh = m > 0 ? Math.max(34, (170 * m / max)) * k : 14 * k;
      return <G key={i}>
        <Rect x={i * 45 + 4} y={H - 40 - hh} width={34} height={hh} rx={12} fill={m > 0 ? WHITE : soft} />
        {m > 0 ? <Circle cx={i * 45 + 21} cy={H - 40 - hh + 14} r={4} fill="#6366F1" /> : null}
      </G>;
    })}
    {week.map((_, i) => <Circle key={`d${i}`} cx={i * 45 + 21} cy={H - 12} r={week[i] > 0 ? 4 : 2.5} fill={week[i] > 0 ? WHITE : soft} />)}
  </Svg></Frame>;
}

const MUSCLE_EXERCISE: Record<MuscleGroup, string> = {
  chest: 'exerciseDumbbellBenchPress', back: 'exerciseInvertedRow', shoulders: 'exerciseDumbbellShoulderPress', biceps: 'exerciseDumbbellCurl',
  triceps: 'exerciseDumbbellKickback', core: 'exercisePlank', quadriceps: 'exerciseSquat', hamstrings: 'exerciseGluteBridge',
  glutes: 'exerciseHipThrust', calves: 'exerciseCalfRaise', other: 'exerciseSquat',
};

/** The drawn form figure for the muscle group that worked hardest this week. */
export function MuscleVisual({ group }: { group: MuscleGroup }) {
  return <View style={styles.figureWrap} pointerEvents="none"><ExerciseFigure exerciseName={MUSCLE_EXERCISE[group]} /></View>;
}

/** Old weight bar and new weight bar, with the new one growing taller and a few sparks above it. */
export function RecordVisual({ fromKg, toKg }: { fromKg: number; toKg: number }) {
  const p = useProgress(1300, 350);
  const max = Math.max(fromKg, toKg, 1);
  const base = H - 6;
  const old = 170 * (fromKg / max);
  const now = 170 * (toKg / max) * p;
  const sparks = [[0, -1], [0.8, -0.6], [-0.8, -0.6], [0.45, -0.95], [-0.45, -0.95]];
  const tx = 214;
  const ty = base - now - 26;
  return <Frame><Svg width={W} height={H}>
    <Rect x={40} y={base - old} width={80} height={old} rx={18} fill={soft} />
    <Rect x={174} y={base - now} width={80} height={Math.max(now, 0)} rx={18} fill={WHITE} />
    {p > 0.85 ? sparks.map(([dx, dy], i) => <Line key={i} x1={tx + dx * 14} y1={ty + dy * 14} x2={tx + dx * 30} y2={ty + dy * 30} stroke={WHITE} strokeWidth={4} strokeLinecap="round" />) : null}
  </Svg></Frame>;
}

/** Daily calories as bars with the goal as a dashed line; days near the goal are solid white. */
export function FoodVisual({ days, goal }: { days: number[]; goal: number | null }) {
  const p = useProgress(1300, 300);
  const max = Math.max(...days, goal ?? 0, 1) * 1.08;
  const y = (v: number) => H - 18 - (190 * v) / max;
  return <Frame><Svg width={W} height={H}>
    {days.map((v, i) => {
      const k = stagger(p, i, 7);
      const hit = goal ? Math.abs(v - goal) <= goal * 0.1 : v > 0;
      const hh = (H - 18 - y(v)) * k;
      return <Rect key={i} x={i * 45 + 4} y={H - 18 - hh} width={34} height={Math.max(hh, 0)} rx={12} fill={v === 0 ? 'rgba(255,255,255,0.12)' : hit ? WHITE : soft} />;
    })}
    {goal ? <Line x1={0} x2={W} y1={y(goal)} y2={y(goal)} stroke={WHITE} strokeWidth={2} strokeDasharray="6 7" opacity={0.9 * p} /> : null}
  </Svg></Frame>;
}

/** Ring that fills to the share of the protein goal that was reached. */
export function ProteinVisual({ avg, goal }: { avg: number; goal: number | null }) {
  const p = useProgress(1400, 300);
  const R = 92;
  const C = 2 * Math.PI * R;
  const frac = clamp(goal ? avg / goal : 0.8) * p;
  return <Frame><Svg width={W} height={H}>
    <G rotation={-90} origin="160, 125">
      <Circle cx={160} cy={125} r={R} stroke={soft} strokeWidth={26} fill="none" />
      <Circle cx={160} cy={125} r={R} stroke={WHITE} strokeWidth={26} strokeLinecap="round" fill="none" strokeDasharray={`${C * frac} ${C}`} />
    </G>
    <Circle cx={160} cy={125} r={44} fill="rgba(255,255,255,0.16)" />
    <Path d="M146 128 l10 10 l20 -22" stroke={WHITE} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={frac > 0.9 ? 1 : 0.0} />
  </Svg></Frame>;
}

/** A line from last week's weight to this week's with both ends marked. */
export function WeightVisual({ fromKg, toKg }: { fromKg: number; toKg: number }) {
  const p = useProgress(1400, 300);
  const hi = Math.max(fromKg, toKg);
  const lo = Math.min(fromKg, toKg);
  const span = Math.max(hi - lo, 0.4);
  const y = (v: number) => 40 + ((hi - v) / span) * 140;
  const x0 = 24;
  const x1 = 296;
  const px = x0 + (x1 - x0) * p;
  const py = y(fromKg) + (y(toKg) - y(fromKg)) * p;
  const mid = (x0 + x1) / 2;
  return <Frame><Svg width={W} height={H}>
    <Path d={`M ${x0} ${y(fromKg)} C ${mid} ${y(fromKg)} ${mid} ${y(toKg)} ${x1} ${y(toKg)}`} stroke={soft} strokeWidth={8} strokeLinecap="round" fill="none" />
    <Path d={`M ${x0} ${y(fromKg)} C ${mid} ${y(fromKg)} ${mid} ${y(toKg)} ${x1} ${y(toKg)}`} stroke={WHITE} strokeWidth={8} strokeLinecap="round" fill="none" strokeDasharray={`${400 * p} 400`} />
    <Circle cx={x0} cy={y(fromKg)} r={11} fill={WHITE} />
    <Circle cx={px} cy={py} r={15} fill={WHITE} />
    <Circle cx={px} cy={py} r={6} fill="#0EA5E9" />
  </Svg></Frame>;
}

/** One dot per streak day (up to 14) lighting up in order, the last one with a halo. */
export function StreakVisual({ days }: { days: number }) {
  const p = useProgress(1600, 300);
  const n = Math.min(days, 14);
  const perRow = 7;
  return <Frame><Svg width={W} height={H}>
    {Array.from({ length: n }).map((_, i) => {
      const k = stagger(p, i, n);
      const cx = (i % perRow) * 45 + 21;
      const cy = 70 + Math.floor(i / perRow) * 70;
      const lastOne = i === n - 1;
      return <G key={i} opacity={k}>
        {lastOne ? <Circle cx={cx} cy={cy} r={30 * k} fill="rgba(255,255,255,0.28)" /> : null}
        <Circle cx={cx} cy={cy} r={17 * k} fill={WHITE} />
        <Path d={`M ${cx - 7} ${cy} l 5 5 l 10 -11`} stroke="#22C55E" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </G>;
    })}
  </Svg></Frame>;
}

const CONFETTI = Array.from({ length: 34 }).map((_, i) => ({
  x: (i * 83) % 320, delay: (i % 9) / 14, size: 7 + (i % 4) * 3, rot: (i * 47) % 180, color: ['#FFFFFF', '#FDE047', '#FB7185', '#34D399', '#A5B4FC'][i % 5], drift: ((i % 7) - 3) * 9,
}));

/** Confetti that falls once over the closing slide. */
export function ConfettiVisual() {
  const p = useProgress(2600, 150);
  const m = useProgress(700, 150);
  const star = Array.from({ length: 10 }).map((_, i) => { const r = i % 2 ? 34 : 78; const a = (Math.PI * 2 * i) / 10 - Math.PI / 2; return `${i ? 'L' : 'M'} ${(160 + Math.cos(a) * r * m).toFixed(1)} ${(210 + Math.sin(a) * r * m).toFixed(1)}`; }).join(' ') + ' Z';
  return <View style={styles.confetti} pointerEvents="none"><Svg width={W} height={460}>
    <Circle cx={160} cy={210} r={112 * m} fill="rgba(255,255,255,0.18)" />
    <Path d={star} fill="#FDE047" stroke={WHITE} strokeWidth={6} strokeLinejoin="round" />
    {CONFETTI.map((c, i) => {
      const k = clamp((p - c.delay) / (1 - c.delay));
      const cy = -20 + k * 480;
      const cx = c.x + c.drift * k * 3;
      return <Rect key={i} x={cx} y={cy} width={c.size} height={c.size * 1.6} rx={2} fill={c.color} opacity={k > 0 && k < 0.98 ? 1 : 0} rotation={c.rot + k * 260} origin={`${cx + c.size / 2}, ${cy + c.size}`} />;
    })}
  </Svg></View>;
}

function EventGlyph({ icon, size = 44 }: { icon: EventIcon; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48">
    {icon === 'rocket' ? <G>
      <Path d="M24 4 C32 12 33 24 30 34 H18 C15 24 16 12 24 4 Z" fill={WHITE} />
      <Circle cx={24} cy={19} r={4.5} fill="#EAB308" />
      <Path d="M18 28 L10 38 L18 36 Z M30 28 L38 38 L30 36 Z" fill="rgba(255,255,255,0.7)" />
      <Path d="M21 37 L24 46 L27 37 Z" fill="#FDE047" />
    </G> : null}
    {icon === 'moon' ? <G><Circle cx={24} cy={24} r={18} fill={WHITE} /><Circle cx={18} cy={19} r={4} fill="rgba(0,0,0,0.12)" /><Circle cx={29} cy={30} r={5} fill="rgba(0,0,0,0.12)" /><Circle cx={30} cy={17} r={2.5} fill="rgba(0,0,0,0.12)" /></G> : null}
    {icon === 'globe' ? <G><Circle cx={24} cy={24} r={18} fill={WHITE} /><Path d="M6 24 H42 M24 6 C14 14 14 34 24 42 C34 34 34 14 24 6" stroke="rgba(0,0,0,0.25)" strokeWidth={2.5} fill="none" /></G> : null}
    {icon === 'crown' ? <Path d="M6 36 L9 14 L18 24 L24 10 L30 24 L39 14 L42 36 Z" fill={WHITE} /> : null}
    {icon === 'orbit' ? <G><Circle cx={24} cy={24} r={9} fill="#FDE047" /><Circle cx={24} cy={24} r={19} stroke={WHITE} strokeWidth={2.5} fill="none" strokeDasharray="4 5" /><Circle cx={43} cy={24} r={4.5} fill={WHITE} /></G> : null}
  </Svg>;
}

/** A translucent card that sets the streak beside a real event of the same length. */
export function StreakCompareCard({ icon, line }: { icon: EventIcon; line: string }) {
  return <View style={styles.compare}><EventGlyph icon={icon} /><Text style={styles.compareText}>{line}</Text></View>;
}

function ThingGlyph({ icon }: { icon: ThingIcon }) {
  return <Svg width={46} height={46} viewBox="0 0 48 48">
    {icon === 'glass' ? <G><Path d="M12 8 H36 L33 42 H15 Z" fill="rgba(255,255,255,0.35)" stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" /><Path d="M14 22 H34 L33 42 H15 Z" fill={WHITE} opacity={0.85} /></G> : null}
    {icon === 'football' ? <G><Circle cx={24} cy={24} r={18} fill={WHITE} /><Path d="M24 15 L32 21 L29 31 H19 L16 21 Z" fill="#0F172A" /><Path d="M24 6 V15 M40 20 L32 21 M34 38 L29 31 M14 38 L19 31 M8 20 L16 21" stroke="#0F172A" strokeWidth={2} /></G> : null}
    {icon === 'milk' ? <G><Path d="M14 16 L24 6 L34 16 V42 H14 Z" fill={WHITE} /><Rect x={14} y={24} width={20} height={10} fill="#0EA5E9" opacity={0.85} /></G> : null}
    {icon === 'pineapple' ? <G><Ellipse cx={24} cy={31} rx={13} ry={15} fill="#FDE047" /><Path d="M24 18 L18 4 L24 10 L30 4 Z M24 18 L12 8 M24 18 L36 8" stroke="#16A34A" strokeWidth={4} strokeLinecap="round" fill="#16A34A" /><Path d="M14 26 L34 40 M34 26 L14 40" stroke="#CA8A04" strokeWidth={2} /></G> : null}
    {icon === 'bowling' ? <G><Circle cx={24} cy={24} r={19} fill={WHITE} /><Circle cx={19} cy={17} r={2.6} fill="#0F172A" /><Circle cx={27} cy={15} r={2.6} fill="#0F172A" /><Circle cx={24} cy={24} r={2.6} fill="#0F172A" /></G> : null}
  </Svg>;
}

/** Row of the compared object, one per unit, popping in one after another. */
export function WeightCompareCard({ icon, count, line }: { icon: ThingIcon; count: number; line: string }) {
  const p = useProgress(900, 700);
  const shown = Math.min(count, 6);
  return <View style={styles.compare}>
    <View style={styles.thingRow}>{Array.from({ length: shown }).map((_, i) => <View key={i} style={{ opacity: stagger(p, i, Math.max(shown, 2)), transform: [{ scale: 0.6 + 0.4 * stagger(p, i, Math.max(shown, 2)) }] }}><ThingGlyph icon={icon} /></View>)}</View>
    <Text style={styles.compareText}>{line}{count > 6 ? ' …' : ''}</Text>
  </View>;
}

const styles = StyleSheet.create({
  frame: { position: 'absolute', top: 70, left: 0, right: 0, alignItems: 'center' },
  figureWrap: { position: 'absolute', top: 40, left: 8, right: 8, height: 290, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 28 },
  compare: { marginTop: 22, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  compareText: { flex: 1, minWidth: 140, fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 20, color: '#FFFFFF' },
  thingRow: { flexDirection: 'row', gap: 4, flexWrap: 'wrap', maxWidth: 290 },
  coachBars: { position: 'absolute', top: 78, left: 28, right: 28, gap: 11 },
  coachRow: { gap: 4 },
  coachLabel: { fontFamily: 'Inter_700Bold', fontSize: 14, color: 'rgba(255,255,255,0.75)' },
  coachTrack: { height: 18, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  coachFill: { height: '100%', borderRadius: 9 },
  confetti: { position: 'absolute', top: 60, left: 0, right: 0, alignItems: 'center' },
});

/** Fanned instant-photo frames, one per logged meal photo (up to five), each with a plate drawn in it. */
export function PhotosVisual({ count }: { count: number }) {
  const p = useProgress(1100, 250);
  const n = Math.min(Math.max(count, 1), 5);
  const tints = ['#FDE68A', '#A7F3D0', '#FBCFE8', '#BFDBFE', '#DDD6FE'];
  return <Frame><Svg width={W} height={H}>
    {Array.from({ length: n }).map((_, i) => {
      const k = stagger(p, i, n);
      const spread = n === 1 ? 0 : (i - (n - 1) / 2) / ((n - 1) / 2);
      const angle = spread * 16 * k;
      const cx = 160 + spread * 62 * k;
      return <G key={i} rotation={angle} origin={`${cx}, 235`} opacity={k}>
        <Rect x={cx - 62} y={40} width={124} height={156} rx={10} fill={WHITE} />
        <Rect x={cx - 52} y={50} width={104} height={104} rx={6} fill={tints[i % 5]} />
        <Circle cx={cx} cy={102} r={34} fill={WHITE} />
        <Circle cx={cx} cy={102} r={22} fill="rgba(8,145,178,0.25)" />
        <Circle cx={cx - 8} cy={96} r={7} fill="#16A34A" />
        <Circle cx={cx + 9} cy={108} r={7} fill="#F43F5E" />
      </G>;
    })}
    {p > 0.7 ? <G opacity={clamp((p - 0.7) / 0.3)}><Line x1={278} y1={26} x2={296} y2={14} stroke={WHITE} strokeWidth={4} strokeLinecap="round" /><Line x1={284} y1={44} x2={308} y2={44} stroke={WHITE} strokeWidth={4} strokeLinecap="round" /><Line x1={278} y1={62} x2={296} y2={74} stroke={WHITE} strokeWidth={4} strokeLinecap="round" /></G> : null}
  </Svg></Frame>;
}

/** A balance beam that tips toward what was eaten when over the goal and away from it when under. */
export function BalanceVisual({ kcal, days }: { kcal: number; days: number }) {
  const p = useProgress(1400, 300);
  const tilt = Math.max(-1, Math.min(1, kcal / Math.max(days * 500, 1))) * 14 * p; // + means eaten side down
  const rad = (tilt * Math.PI) / 180;
  const half = 118;
  const cx = 160;
  const cy = 120;
  const lx = cx - Math.cos(rad) * half;
  const ly = cy - Math.sin(rad) * half;
  const rx = cx + Math.cos(rad) * half;
  const ry = cy + Math.sin(rad) * half;
  return <Frame><Svg width={W} height={H}>
    <Path d={`M ${cx - 34} 232 L ${cx} ${cy + 6} L ${cx + 34} 232 Z`} fill="rgba(255,255,255,0.35)" />
    <Line x1={lx} y1={ly} x2={rx} y2={ry} stroke={WHITE} strokeWidth={10} strokeLinecap="round" />
    <Circle cx={cx} cy={cy} r={12} fill={WHITE} />
    <Line x1={lx} y1={ly} x2={lx} y2={ly + 36} stroke={soft} strokeWidth={3} />
    <Line x1={rx} y1={ry} x2={rx} y2={ry + 36} stroke={soft} strokeWidth={3} />
    <Rect x={lx - 34} y={ly + 36} width={68} height={22} rx={11} fill="rgba(255,255,255,0.4)" />
    <Rect x={rx - 34} y={ry + 36} width={68} height={22} rx={11} fill={WHITE} />
    <Circle cx={lx} cy={ly + 22} r={0} fill={WHITE} />
  </Svg></Frame>;
}

/** Three bars for the topics asked about most, with the topic name beside each. */
export function CoachVisual({ rows }: { rows: { label: string; value: number }[] }) {
  const p = useProgress(1200, 300);
  const max = Math.max(...rows.map((row) => row.value), 1);
  return <View style={styles.coachBars} pointerEvents="none">
    {rows.map((row, i) => {
      const k = stagger(p, i, Math.max(rows.length, 2));
      return <View key={i} style={styles.coachRow}>
        <Text numberOfLines={1} style={[styles.coachLabel, i === 0 ? { color: WHITE } : null]}>{row.label}</Text>
        <View style={styles.coachTrack}><View style={[styles.coachFill, { width: `${(row.value / max) * 100 * k}%`, backgroundColor: i === 0 ? WHITE : 'rgba(255,255,255,0.45)' }]} /></View>
      </View>;
    })}
  </View>;
}

/** A face for each weekday whose mouth follows that day's mood; days without a check-in stay as small dots. */
export function MoodVisual({ week }: { week: (number | null)[] }) {
  const p = useProgress(1300, 250);
  const tone = (v: number) => (v >= 2.2 ? '#FFFFFF' : v >= 1.8 ? '#FEF3C7' : '#C7D2FE');
  return <Frame><Svg width={W} height={H}>
    {week.map((v, i) => {
      const k = stagger(p, i, 7);
      const cx = i * 45 + 21;
      const cy = 110 + (i % 2 ? 26 : 0);
      if (v === null) return <Circle key={i} cx={cx} cy={cy} r={6 * k} fill={soft} />;
      const curve = (v - 2) * 12; // + smile, - frown
      return <G key={i} opacity={k}>
        <Circle cx={cx} cy={cy} r={20 * k} fill={tone(v)} />
        <Circle cx={cx - 7} cy={cy - 5} r={2.4} fill="#1F2937" />
        <Circle cx={cx + 7} cy={cy - 5} r={2.4} fill="#1F2937" />
        <Path d={`M ${cx - 8} ${cy + 8} Q ${cx} ${cy + 8 + curve} ${cx + 8} ${cy + 8}`} stroke="#1F2937" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      </G>;
    })}
  </Svg></Frame>;
}
