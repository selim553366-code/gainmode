/**
 * Side-view stick figure for exercise form. A spec holds two key poses (start and end of the move);
 * the engine blends them, solves the contact with the floor and returns plain drawing primitives
 * that any renderer (SVG in the app, a test page) can draw. Pure TypeScript, no UI imports.
 *
 * Angles are degrees. A limb at angle a points along (sin a, cos a) on screen: 0 is straight down,
 * 90 is forward (right), 180 is straight up and -90 is backward (left).
 */

export type Role = 'body' | 'body2' | 'tank' | 'shorts' | 'muscle' | 'iron' | 'mach' | 'floor' | 'go' | 'eye' | 'bg';

export type Prim =
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; role: Role; w: number; op?: number }
  | { t: 'circle'; cx: number; cy: number; r: number; role: Role; op?: number; hole?: boolean }
  | { t: 'face'; cx: number; cy: number; rot: number };

export type HandIK = { dx: number; h: number; eb?: 'back' | 'down' | 'fwd' | 'up' };
export type LegIK = { dx: number };

export type Pose = {
  tor?: number; thi?: number; shn?: number; uar?: number; far?: number; ft?: number;
  thi2?: number; shn2?: number; ft2?: number; uar2?: number; far2?: number;
  nk?: number;
  hand?: HandIK;
  legIK?: LegIK;
  /** Height above the floor of the shoulder (only used with pin "shoulder"). */
  shh?: number;
  /** Extra height above the floor, for moves where the feet leave the ground. */
  lift?: number;
};

export type Anchor = 'hip' | 'sh' | 'hand' | 'hand2' | 'ank' | 'ank2' | 'toe' | 'knee' | 'head';
type Y = number | string; // a string "F" or "F-20" means the floor line plus an offset

export type Prop =
  | { k: 'L'; p: [[number, Y], [number, Y]]; rel?: Anchor; w?: number; role?: Role }
  | { k: 'C'; c: [number, Y]; r: number; rel?: Anchor; role?: Role; ring?: boolean }
  | { k: 'held'; on: 'hand' | 'hand2' | 'both' | 'hip' | 'sh'; kind: 'db' | 'bb' | 'kb' }
  | { k: 'tether'; from: [number, Y]; rel?: Anchor; to: 'hand' | 'hand2' | 'ank' | 'toe'; pulley?: boolean };

export type Muscle =
  | 'thigh' | 'shin' | 'glute' | 'abs' | 'chest' | 'back' | 'shoulder'
  | 'arm' | 'forearm' | 'calf';

export type Driver = 'hip' | 'sh' | 'hand' | 'hand2' | 'knee' | 'ank' | 'ank2' | 'head';

export type FormSpec = {
  a: Pose;
  b: Pose;
  /** Point that stays at a fixed x on screen. Default "ank". */
  pin?: 'ank' | 'toe' | 'hip' | 'sh' | 'hand' | 'knee' | 'ank2';
  props?: Prop[];
  muscles?: Muscle[];
  drive?: Driver;
  /** Pattern id: picks the coaching text (see formCopy). */
  pattern: string;
  /** Muscle glow peaks at the start pose instead of the end pose. */
  glowStart?: boolean;
  /** Lying on the back: the face looks up instead of down. */
  supine?: boolean;
};

const SEG = { thi: 50, shn: 46, tor: 62, uar: 30, far: 28, ft: 24, head: 22 };
export const FLOOR = 214;

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (a: number): [number, number] => [Math.sin(rad(a)), Math.cos(rad(a))];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpAngle = (a: number, b: number, t: number) => {
  let d = (b - a) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return a + d * t;
};
const add = (p: [number, number], d: [number, number], k: number): [number, number] => [p[0] + d[0] * k, p[1] + d[1] * k];

const DEFAULTS = { tor: 180, thi: 0, shn: 0, uar: 0, far: 0, ft: 90, nk: 0, lift: 0 };
const ANGLE_KEYS = ['tor', 'thi', 'shn', 'uar', 'far', 'ft', 'thi2', 'shn2', 'ft2', 'uar2', 'far2', 'nk'] as const;

type Pt = [number, number];
type Solved = {
  hip: Pt; sh: Pt; knee: Pt; ank: Pt; toe: Pt; knee2: Pt; ank2: Pt; toe2: Pt;
  elb: Pt; hand: Pt; elb2: Pt; hand2: Pt; head: Pt; tor: number; nk: number;
  thi: number; thi2: number;
};

function blend(spec: FormSpec, u: number) {
  const out: Record<string, number> = {};
  const A = spec.a as Record<string, unknown>;
  const B = spec.b as Record<string, unknown>;
  const fill = (p: Record<string, unknown>) => {
    const q: Record<string, number> = { ...DEFAULTS } as Record<string, number>;
    for (const k of ['tor', 'thi', 'shn', 'uar', 'far', 'ft', 'nk', 'lift', 'shh'] as const) if (typeof p[k] === 'number') q[k] = p[k] as number;
    q.thi2 = typeof p.thi2 === 'number' ? (p.thi2 as number) : q.thi;
    q.shn2 = typeof p.shn2 === 'number' ? (p.shn2 as number) : q.shn;
    q.ft2 = typeof p.ft2 === 'number' ? (p.ft2 as number) : q.ft;
    q.uar2 = typeof p.uar2 === 'number' ? (p.uar2 as number) : q.uar;
    q.far2 = typeof p.far2 === 'number' ? (p.far2 as number) : q.far;
    return q;
  };
  const a = fill(A);
  const b = fill(B);
  for (const k of ANGLE_KEYS) out[k] = lerpAngle(a[k], b[k], u);
  out.lift = lerp(a.lift, b.lift, u);
  out.shh = lerp(a.shh ?? 14, b.shh ?? 14, u);
  const ha = spec.a.hand;
  const hb = spec.b.hand;
  const hand = ha || hb ? { dx: lerp((ha ?? hb)!.dx, (hb ?? ha)!.dx, u), h: lerp((ha ?? hb)!.h, (hb ?? ha)!.h, u), eb: (ha ?? hb)!.eb ?? 'back' } : undefined;
  const la = spec.a.legIK;
  const lb = spec.b.legIK;
  const legIK = la || lb ? { dx: lerp((la ?? lb)!.dx, (lb ?? la)!.dx, u) } : undefined;
  return { ...out, hand, legIK } as Record<string, number> & { hand?: HandIK & { eb: string }; legIK?: LegIK };
}

function twoBone(from: Pt, to: Pt, U: number, F: number, side: 'back' | 'down' | 'fwd' | 'up'): Pt {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const d = Math.max(1e-6, Math.hypot(dx, dy));
  const dd = Math.min(d, U + F - 0.5);
  const cosA = Math.max(-1, Math.min(1, (U * U + dd * dd - F * F) / (2 * U * dd)));
  const A = Math.acos(cosA);
  const h = U * Math.sin(A);
  const vx = dx / d;
  const vy = dy / d;
  const along = U * cosA;
  const c1: Pt = [from[0] + vx * along - vy * h, from[1] + vy * along + vx * h];
  const c2: Pt = [from[0] + vx * along + vy * h, from[1] + vy * along - vx * h];
  const pick = (a: Pt, b: Pt) => {
    if (side === 'back') return a[0] < b[0] ? a : b;
    if (side === 'fwd') return a[0] > b[0] ? a : b;
    if (side === 'down') return a[1] > b[1] ? a : b;
    return a[1] < b[1] ? a : b;
  };
  return pick(c1, c2);
}

function solveJoints(spec: FormSpec, p: ReturnType<typeof blend>): Solved & { handFloor?: boolean } {
  const pin = spec.pin ?? 'ank';
  const shoulderRoot = pin === 'sh' && p.legIK;
  let hip: Pt;
  let sh: Pt;
  if (shoulderRoot) {
    sh = [0, FLOOR - p.shh];
    hip = add(sh, dir(p.tor), -SEG.tor);
  } else {
    hip = [0, 0];
    sh = add(hip, dir(p.tor), SEG.tor);
  }
  let knee: Pt;
  let ank: Pt;
  if (shoulderRoot && p.legIK) {
    ank = [sh[0] + p.legIK.dx, FLOOR - 8];
    knee = twoBone(hip, ank, SEG.thi, SEG.shn, 'fwd');
  } else {
    knee = add(hip, dir(p.thi), SEG.thi);
    ank = add(knee, dir(p.shn), SEG.shn);
  }
  const toe = add(ank, dir(p.ft), SEG.ft);
  const knee2 = add(hip, dir(p.thi2), SEG.thi);
  const ank2 = add(knee2, dir(p.shn2), SEG.shn);
  const toe2 = add(ank2, dir(p.ft2), SEG.ft);
  const elb = add(sh, dir(p.uar), SEG.uar);
  const hand = add(elb, dir(p.far), SEG.far);
  const elb2 = add(sh, dir(p.uar2), SEG.uar);
  const hand2 = add(elb2, dir(p.far2), SEG.far);
  const head = add(add(sh, dir(p.tor + p.nk), SEG.head), [0, 0], 0);
  return { hip, sh, knee, ank, toe, knee2, ank2, toe2, elb, hand, elb2, hand2, head, tor: p.tor, nk: p.nk, thi: p.thi, thi2: p.thi2 };
}

type PtKey = 'hip' | 'sh' | 'knee' | 'ank' | 'toe' | 'knee2' | 'ank2' | 'toe2' | 'elb' | 'hand' | 'elb2' | 'hand2' | 'head';
const CONTACT: Array<[PtKey, number]> = [
  ['toe', 6], ['ank', 8], ['knee', 9], ['hip', 11], ['sh', 13], ['head', 17], ['toe2', 6], ['ank2', 8], ['knee2', 9],
];

type Frame = { prims: Prim[]; pts: Record<string, Pt> };

function frameAt(spec: FormSpec, u: number, xOffset: number, includeProps: boolean, ref: Frame | null): Frame {
  const p = blend(spec, u);
  const S = solveJoints(spec, p);
  const pin = spec.pin ?? 'ank';
  const shoulderRoot = pin === 'sh' && p.legIK;
  const pinKey: PtKey = pin === 'sh' ? 'sh' : pin === 'hand' ? 'hand' : pin === 'ank2' ? 'ank2' : pin;
  // translate: x so the pinned point stays put, y so the lowest contact touches the floor
  let tx = xOffset - S[pinKey][0];
  let ty = 0;
  if (!shoulderRoot) {
    let lowest = -1e9;
    for (const [k, r] of CONTACT) lowest = Math.max(lowest, S[k][1] + r);
    if (!p.hand) {
      lowest = Math.max(lowest, S.hand[1] + 6);
    }
    ty = FLOOR - lowest - p.lift;
  } else {
    tx = xOffset - S.sh[0];
  }
  const T = (q: Pt): Pt => [q[0] + tx, q[1] + ty];
  const hip = T(S.hip);
  const sh = T(S.sh);
  const knee = T(S.knee);
  const ank = T(S.ank);
  const toe = T(S.toe);
  const knee2 = T(S.knee2);
  const ank2 = T(S.ank2);
  const toe2 = T(S.toe2);
  const head = T(S.head);
  let elb = T(S.elb);
  let hand = T(S.hand);
  const elb2 = T(S.elb2);
  const hand2 = T(S.hand2);
  if (p.hand) {
    const target: Pt = [sh[0] + p.hand.dx, FLOOR - p.hand.h];
    elb = twoBone(sh, target, SEG.uar, SEG.far, (p.hand.eb as 'back') ?? 'back');
    const d = Math.hypot(target[0] - sh[0], target[1] - sh[1]);
    if (d > SEG.uar + SEG.far - 0.5) {
      const k = (SEG.uar + SEG.far - 0.5) / d;
      hand = [sh[0] + (target[0] - sh[0]) * k, sh[1] + (target[1] - sh[1]) * k];
    } else hand = target;
  }
  const pts: Record<string, Pt> = { hip, sh, knee, ank, toe, knee2, ank2, toe2, head, elb, hand, elb2, hand2 };

  const prims: Prim[] = [];
  const L = (a: Pt, b: Pt, role: Role, w: number, op?: number) => prims.push({ t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], role, w, op });
  const C = (c: Pt, r: number, role: Role, op?: number, hole?: boolean) => prims.push({ t: 'circle', cx: c[0], cy: c[1], r, role, op, hole });

  // props sit in the start-pose reference frame so they do not move
  if (includeProps && ref) {
    const anchor = (rel: Anchor | undefined): Pt => ref.pts[rel ?? 'hip'];
    const py = (y: Y, base: number): number => (typeof y === 'number' ? base + y : FLOOR + (y.length > 1 ? parseFloat(y.slice(1)) : 0));
    for (const pr of spec.props ?? []) {
      if (pr.k === 'L') {
        const an = anchor(pr.rel);
        L([an[0] + pr.p[0][0], py(pr.p[0][1], an[1])], [an[0] + pr.p[1][0], py(pr.p[1][1], an[1])], pr.role ?? 'mach', pr.w ?? 12);
      } else if (pr.k === 'C') {
        const an = anchor(pr.rel);
        const c: Pt = [an[0] + pr.c[0], py(pr.c[1], an[1])];
        if (pr.ring) {
          C(c, pr.r + 3, pr.role ?? 'mach');
          C(c, pr.r - 1, 'bg');
        } else C(c, pr.r, pr.role ?? 'mach');
      } else if (pr.k === 'tether') {
        const an = anchor(pr.rel);
        const from: Pt = [an[0] + pr.from[0], py(pr.from[1], an[1])];
        const to = pts[pr.to];
        L(from, to, 'iron', 2.5);
        if (pr.pulley) {
          C(from, 8, 'mach');
          C(from, 3.5, 'bg');
        }
      }
    }
  }

  // legs, then torso, then arms (back to front)
  const twoLegs = Math.abs(S.thi2 - S.thi) > 0.01 || Math.abs(p.shn2 - p.shn) > 0.01 || Math.abs(p.ft2 - p.ft) > 0.01;
  const twoArms = Math.abs(p.uar2 - p.uar) > 0.01 || Math.abs(p.far2 - p.far) > 0.01;
  if (twoLegs) {
    L(ank2, toe2, 'body2', 11);
    L(knee2, ank2, 'body2', 14);
    L(hip, knee2, 'body2', 16);
  }
  if (twoArms) {
    L(sh, elb2, 'body2', 12);
    L(elb2, hand2, 'body2', 11);
  }
  L(ank, toe, 'body', 11);
  L(knee, ank, 'body', 14);
  L(hip, knee, 'body', 16);
  L(hip, add(hip, dir(S.thi), 22), 'shorts', 20);
  L(hip, sh, 'tank', 26);

  // held weights go under the hand so the fingers read as gripping
  for (const pr of includeProps ? spec.props ?? [] : []) {
    if (pr.k !== 'held') continue;
    const spots: Pt[] = pr.on === 'both' ? [hand, hand2] : pr.on === 'hand2' ? [hand2] : pr.on === 'hip' ? [hip] : pr.on === 'sh' ? [sh] : [hand];
    for (const s of spots) {
      if (pr.kind === 'db') {
        C(s, 9, 'iron');
        C(s, 3.6, 'bg');
      } else if (pr.kind === 'bb') {
        C(s, 14, 'iron');
        C(s, 5, 'bg');
      } else {
        C([s[0], s[1] + 2], 11, 'iron');
        C([s[0], s[1] - 12], 6, 'iron');
        C([s[0], s[1] - 12], 2.6, 'bg');
      }
    }
  }
  L(sh, elb, 'body', 12);
  L(elb, hand, 'body', 11);

  // working muscles glow towards the far pose
  const glow = (spec.glowStart ? 1 - u : u) * 0.85;
  const fronts = (a: number): Pt => dir(a - 90);
  for (const m of spec.muscles ?? []) {
    if (glow < 0.03) break;
    const torDir = dir(p.tor);
    if (m === 'thigh') L(hip, knee, 'muscle', 11, glow);
    else if (m === 'shin' || m === 'calf') L(knee, ank, 'muscle', 10, glow);
    else if (m === 'glute') C(add(hip, fronts(p.tor), -4), 15, 'muscle', glow * 0.55);
    else if (m === 'abs') L(add(hip, torDir, 6), add(hip, torDir, 30), 'muscle', 16, glow * 0.6);
    else if (m === 'chest') C(add(add(sh, torDir, -12), fronts(p.tor), 8), 11, 'muscle', glow * 0.6);
    else if (m === 'back') C(add(add(sh, torDir, -16), fronts(p.tor), -9), 12, 'muscle', glow * 0.6);
    else if (m === 'shoulder') C(sh, 11, 'muscle', glow * 0.6);
    else if (m === 'arm') L(sh, elb, 'muscle', 8, glow);
    else if (m === 'forearm') L(elb, hand, 'muscle', 7, glow);
  }

  // head last so it sits over the neck
  C(head, 17, 'body');
  prims.push({ t: 'face', cx: head[0], cy: head[1], rot: spec.supine ? -(p.tor + p.nk) : 180 - (p.tor + p.nk) });
  return { prims, pts };
}

export type Built = { spec: FormSpec; xOffset: number; ref: Frame; view: { x: number; y: number; w: number; h: number } };

const ASPECT = 260 / 232;

/** Pre-compute the horizontal centring, the static props frame and the viewBox for a spec. */
export function buildFigure(spec: FormSpec): Built {
  // centre the union of both poses at x = 130
  const probe = (u: number) => frameAt(spec, u, 0, false, null);
  const fa = probe(0);
  const fb = probe(1);
  const xs: number[] = [];
  const ys: number[] = [];
  const grab = (f: Frame) => {
    for (const pr of f.prims) {
      if (pr.t === 'line') {
        xs.push(pr.x1 - pr.w / 2, pr.x2 + pr.w / 2, pr.x1 + pr.w / 2, pr.x2 - pr.w / 2);
        ys.push(pr.y1 - pr.w / 2, pr.y2 + pr.w / 2, pr.y1 + pr.w / 2, pr.y2 - pr.w / 2);
      } else if (pr.t === 'circle') {
        xs.push(pr.cx - pr.r, pr.cx + pr.r);
        ys.push(pr.cy - pr.r, pr.cy + pr.r);
      }
    }
  };
  grab(fa);
  grab(fb);
  const cx0 = (Math.min(...xs) + Math.max(...xs)) / 2;
  const xOffset = 130 - cx0;
  const ref = frameAt(spec, 0, xOffset, false, null);
  // props: draw them once (u = 0) to include in the bounding box
  const withProps = frameAt(spec, 0, xOffset, true, ref);
  const xs2: number[] = [];
  const ys2: number[] = [];
  for (const f of [withProps, frameAt(spec, 1, xOffset, true, ref)]) {
    for (const pr of f.prims) {
      if (pr.t === 'line') {
        xs2.push(pr.x1 - pr.w / 2, pr.x2 + pr.w / 2);
        ys2.push(pr.y1 - pr.w / 2, pr.y2 + pr.w / 2);
      } else if (pr.t === 'circle') {
        xs2.push(pr.cx - pr.r, pr.cx + pr.r);
        ys2.push(pr.cy - pr.r, pr.cy + pr.r);
      }
    }
  }
  const pad = 26;
  let x0 = Math.min(...xs2) - pad;
  let x1 = Math.max(...xs2) + pad;
  let y0 = Math.min(...ys2) - pad;
  let y1 = Math.max(FLOOR + 14, Math.max(...ys2) + 8);
  let w = x1 - x0;
  let h = y1 - y0;
  if (w / h < ASPECT) {
    const nw = h * ASPECT;
    x0 -= (nw - w) / 2;
    w = nw;
  } else {
    const nh = w / ASPECT;
    y0 -= (nh - h) / 2;
    h = nh;
  }
  return { spec, xOffset, ref, view: { x: x0, y: y0, w, h } };
}

export type Step = 1 | 2 | 3;

/** Timing of one repetition: hold at the start, go to the far pose, hold, come back. */
export function phaseAt(clock: number): { u: number; step: Step } {
  const T = [0.7, 1.3, 0.5, 1.3];
  const tot = T[0] + T[1] + T[2] + T[3];
  const x = ((clock % tot) + tot) % tot;
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  if (x < T[0]) return { u: 0, step: 1 };
  if (x < T[0] + T[1]) return { u: ease((x - T[0]) / T[1]), step: 2 };
  if (x < T[0] + T[1] + T[2]) return { u: 1, step: 2 };
  return { u: 1 - ease((x - T[0] - T[1] - T[2]) / T[3]), step: 3 };
}

/** Everything to draw for one moment of the animation, floor and direction arrow included. */
export function renderFigure(built: Built, u: number, step: Step): Prim[] {
  const { spec, xOffset, ref, view } = built;
  const out: Prim[] = [{ t: 'line', x1: view.x - 4, y1: FLOOR, x2: view.x + view.w + 4, y2: FLOOR, role: 'floor', w: 3 }];
  const f = frameAt(spec, u, xOffset, true, ref);
  out.push(...f.prims);
  const drive = spec.drive ?? 'hip';
  const a = frameAt(spec, 0, xOffset, false, ref).pts[drive];
  const b = frameAt(spec, 1, xOffset, false, ref).pts[drive];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len > 6 && (step === 2 ? u < 0.98 : step === 3)) {
    const sgn = step === 2 ? 1 : -1;
    const ux = (dx / len) * sgn;
    const uy = (dy / len) * sgn;
    let px = -uy;
    let py = ux;
    if (px < 0) {
      px = -px;
      py = -py;
    }
    const base = f.pts[drive];
    const sx = base[0] + px * 34;
    const sy = base[1] + py * 34 - uy * 15;
    const ex = sx + ux * 32;
    const ey = sy + uy * 32;
    out.push({ t: 'line', x1: sx, y1: sy, x2: ex, y2: ey, role: 'go', w: 4 });
    const ang = Math.atan2(uy, ux);
    for (const s of [-1, 1]) {
      out.push({ t: 'line', x1: ex, y1: ey, x2: ex - Math.cos(ang + s * 0.5) * 9, y2: ey - Math.sin(ang + s * 0.5) * 9, role: 'go', w: 4 });
    }
  }
  return out;
}
