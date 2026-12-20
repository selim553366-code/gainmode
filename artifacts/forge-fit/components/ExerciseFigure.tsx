import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { buildFigure, phaseAt, renderFigure, type Role, type Step } from '@/lib/formFigure';
import { FORM_SPECS } from '@/lib/formSpecs';

const PANEL = '#0F2A4A';
const ROLE_COLOR: Record<Role, string> = {
  body: '#7FB2F7',
  body2: '#5A8FD8',
  tank: '#A5B4CC',
  shorts: '#46568A',
  muscle: '#FF8A3D',
  iron: '#D5DBE6',
  mach: '#6F86A8',
  floor: '#3B5578',
  go: '#4ADE80',
  eye: '#0F2A4A',
  bg: PANEL,
};

export function hasExerciseFigure(name: string) {
  return name in FORM_SPECS;
}

type Props = {
  exerciseName: string;
  playing?: boolean;
  slow?: boolean;
  onStep?: (step: Step) => void;
};

export function ExerciseFigure({ exerciseName, playing = true, slow = false, onStep }: Props) {
  const spec = FORM_SPECS[exerciseName];
  const built = useMemo(() => (spec ? buildFigure(spec) : null), [spec]);
  const [frame, setFrame] = useState<{ u: number; step: Step }>({ u: 0, step: 1 });
  const lastStep = useRef<Step>(1);
  const clock = useRef(0);

  useEffect(() => {
    if (!playing || !built) return undefined;
    let raf = 0;
    let last = Date.now();
    let lastPaint = 0;
    const tick = () => {
      const now = Date.now();
      clock.current += ((now - last) / 1000) * (slow ? 0.45 : 1);
      last = now;
      if (now - lastPaint > 33) {
        lastPaint = now;
        const f = phaseAt(clock.current);
        setFrame(f);
        if (f.step !== lastStep.current) {
          lastStep.current = f.step;
          onStep?.(f.step);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, slow, built, onStep]);

  if (!built) return null;
  const { view } = built;
  const prims = renderFigure(built, frame.u, frame.step);
  return (
    <View style={styles.panel}>
      <Svg width="100%" height="100%" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}>
        {prims.map((p, i) => {
          if (p.t === 'line') {
            return <Line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} stroke={ROLE_COLOR[p.role]} strokeWidth={p.w} strokeLinecap="round" opacity={p.op ?? 1} />;
          }
          if (p.t === 'circle') {
            return <Circle key={i} cx={p.cx} cy={p.cy} r={p.r} fill={ROLE_COLOR[p.role]} opacity={p.op ?? 1} />;
          }
          return (
            <G key={i} transform={`translate(${p.cx} ${p.cy}) rotate(${p.rot})`}>
              <Circle cx={6} cy={-3} r={2} fill={ROLE_COLOR.eye} />
              <Path d="M3 5 Q8 9 12 4" stroke={ROLE_COLOR.eye} strokeWidth={1.8} fill="none" strokeLinecap="round" />
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: '100%', aspectRatio: 260 / 232, borderRadius: 15, backgroundColor: PANEL, overflow: 'hidden' },
});
