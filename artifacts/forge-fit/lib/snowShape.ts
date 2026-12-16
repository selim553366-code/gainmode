/** Small deterministic generator so every card gets the same snow drift on every launch. */
function seeded(seed: number) {
  let state = Math.max(1, Math.floor(seed)) % 233280;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

export type SnowShape = { d: string; sparkles: { x: number; y: number; r: number }[]; edge: number; height: number };

/**
 * A snow blanket for the top edge of a card: a bumpy upper line, a flat run along the edge and short
 * drips below it. `edge` is the y position where the card's own top edge sits inside the drawing.
 */
export function snowShape(width: number, radius: number, seed: number, depth = 12): SnowShape {
  const next = seeded(seed);
  const x0 = Math.min(radius * 0.85, width / 4);
  const x1 = width - x0;
  const edge = Math.round(depth * 1.5) + 4;
  const bumps = Math.max(4, Math.round((x1 - x0) / 34));
  const tops: { x: number; y: number }[] = [];
  for (let i = 0; i <= bumps; i += 1) {
    const x = x0 + ((x1 - x0) * i) / bumps;
    const taper = i === 0 || i === bumps ? 0.45 : 1;
    tops.push({ x, y: edge - depth * (0.55 + next() * 0.6) * taper });
  }
  let d = `M ${x0.toFixed(1)} ${(edge + 2).toFixed(1)} L ${tops[0].x.toFixed(1)} ${tops[0].y.toFixed(1)}`;
  for (let i = 1; i < tops.length; i += 1) {
    const a = tops[i - 1];
    const b = tops[i];
    const lift = Math.min(a.y, b.y) - 3.5;
    d += ` Q ${((a.x + b.x) / 2).toFixed(1)} ${lift.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  const lowerY = edge + 3;
  d += ` L ${x1.toFixed(1)} ${lowerY.toFixed(1)}`;
  const drips = Math.max(3, Math.round((x1 - x0) / 52));
  for (let i = 0; i < drips; i += 1) {
    const x = x1 - ((x1 - x0) * (i + 0.35 + next() * 0.4)) / (drips + 0.3);
    const drop = 5 + next() * 8;
    d += ` Q ${(x + 7).toFixed(1)} ${lowerY.toFixed(1)} ${(x + 4.5).toFixed(1)} ${(lowerY + drop * 0.6).toFixed(1)} Q ${(x + 2.5).toFixed(1)} ${(lowerY + drop).toFixed(1)} ${x.toFixed(1)} ${(lowerY + drop * 0.6).toFixed(1)} Q ${(x - 2.5).toFixed(1)} ${lowerY.toFixed(1)} ${(x - 7).toFixed(1)} ${lowerY.toFixed(1)}`;
  }
  d += ` L ${x0.toFixed(1)} ${lowerY.toFixed(1)} Z`;
  const sparkles = Array.from({ length: 5 }).map(() => ({ x: x0 + next() * (x1 - x0), y: edge - depth * 0.4 + next() * 8, r: 0.9 + next() * 1.2 }));
  return { d, sparkles, edge, height: edge + 16 };
}
