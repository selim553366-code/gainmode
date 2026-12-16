import type { FormSpec, Pose, Prop, Muscle } from './formFigure';

/** One drawn form spec per exercise translation key (see lib/workoutPlan.ts libraries). */

const plank = (al: number, o: Pose = {}): Pose => ({ tor: 90 + al, thi: -90 + al, shn: -90 + al, ft: 40, ...o });
const bench = (rel: 'hand' | 'hand2' | 'hip' | 'sh', x0: number, x1: number, drop: number, leg = true): Prop[] => {
  const p: Prop[] = [{ k: 'L', rel, p: [[x0, drop], [x1, drop]], w: 10 }];
  if (leg) p.push({ k: 'L', rel, p: [[x0 + 8, drop], [x0 + 8, 'F']], w: 6 }, { k: 'L', rel, p: [[x1 - 8, drop], [x1 - 8, 'F']], w: 6 });
  return p;
};
const lyingBench: Prop[] = [{ k: 'L', rel: 'hip', p: [[-42, 15], [92, 15]], w: 10 }, { k: 'L', rel: 'hip', p: [[-30, 15], [-30, 'F']], w: 6 }, { k: 'L', rel: 'hip', p: [[80, 15], [80, 'F']], w: 6 }];
const seat: Prop[] = [{ k: 'L', rel: 'hip', p: [[-26, 15], [34, 15]], w: 9 }, { k: 'L', rel: 'hip', p: [[-14, 15], [-14, 'F']], w: 6 }];
const sit: Pose = { thi: 90, shn: 0 };
const dbHeld: Prop = { k: 'held', on: 'hand', kind: 'db' };
const dbBoth: Prop = { k: 'held', on: 'both', kind: 'db' };
const kbHeld: Prop = { k: 'held', on: 'hand', kind: 'kb' };
const bbHeld: Prop = { k: 'held', on: 'hand', kind: 'bb' };
const ARMS_FWD: Pose = { uar: 90, far: 90 };
const m = (...x: Muscle[]) => x;

const squatSpec = (extra: Partial<FormSpec> = {}, a: Pose = {}, b: Pose = {}): FormSpec => ({
  pattern: 'squat',
  a: { ...ARMS_FWD, ...a },
  b: { tor: 140, thi: 78, shn: -22, ...ARMS_FWD, ...b },
  muscles: m('thigh', 'glute'),
  drive: 'hip',
  ...extra,
});

const pushupSpec = (pattern: string, topAl = 19, botAl = 6): FormSpec => ({
  pattern,
  a: plank(topAl, { hand: { dx: 0, h: 6 } }),
  b: plank(botAl, { hand: { dx: 0, h: 6, eb: 'back' } }),
  muscles: m('chest', 'arm'),
  drive: 'sh',
});

const curlSpec = (props: Prop[], extra: Partial<FormSpec> = {}, a: Pose = {}, b: Pose = {}): FormSpec => ({
  pattern: 'curl',
  a: { uar: 0, far: 0, ...a },
  b: { uar: 0, far: 150, ...b },
  props,
  muscles: m('arm'),
  drive: 'hand',
  ...extra,
});

const hingeSpec = (pattern: string, props: Prop[] = [], arms: Pose = {}, extra: Partial<FormSpec> = {}): FormSpec => ({
  pattern,
  a: { ...arms },
  b: { tor: 105, thi: 14, shn: -12, ...arms },
  props,
  muscles: m('glute', 'thigh'),
  drive: 'sh',
  ...extra,
});

const pressLying = (pattern: string, tor: number, legs: Pose, props: Prop[], held: Prop[], bottom: Pose): FormSpec => ({
  pattern,
  supine: true,
  a: { tor, ...legs, uar: 180, far: 180 },
  b: { tor, ...legs, ...bottom },
  props: [...props, ...held],
  muscles: m('chest', 'arm'),
  drive: 'hand',
});
const benchLegs: Pose = { thi: -97, shn: 3, ft: 90 };
const floorLegs: Pose = { thi: -125, shn: -50 };

const ohPress = (props: Prop[] = [], held: Prop[] = [], extra: Partial<FormSpec> = {}, start: Pose = { uar: 15, far: 170 }): FormSpec => ({
  pattern: 'ohPress',
  a: { ...start },
  b: { uar: 178, far: 178 },
  props: [...props, ...held],
  muscles: m('shoulder', 'arm'),
  drive: 'hand',
  ...extra,
});

const tetherFloor = (to: 'hand' | 'hand2' = 'hand'): Prop => ({ k: 'tether', from: [8, 'F-4'], rel: 'ank', to });
const tetherFront = (y = 0, x = 110): Prop => ({ k: 'tether', from: [x, y], rel: 'sh', to: 'hand', pulley: true });
const tetherBack = (y = 0, x = -80): Prop => ({ k: 'tether', from: [x, y], rel: 'sh', to: 'hand', pulley: true });

const wide = (x: number) => x;

export const FORM_SPECS: Record<string, FormSpec> = {
  exercisePushup: pushupSpec('pushup'),
  exerciseWidePushup: pushupSpec('pushupWide'),
  exerciseDiamondPushup: pushupSpec('pushupClose'),
  exerciseCloseGripPushup: pushupSpec('pushupClose'),
  exerciseInclinePushup: {
    pattern: 'pushup',
    a: plank(31, { hand: { dx: 0, h: 42 } }),
    b: plank(17, { hand: { dx: 10, h: 42 } }),
    props: [{ k: 'L', rel: 'hand', p: [[-18, 'F-42'], [30, 'F-42']], w: 8 }, { k: 'L', rel: 'hand', p: [[-10, 'F-42'], [-10, 'F']], w: 6 }, { k: 'L', rel: 'hand', p: [[22, 'F-42'], [22, 'F']], w: 6 }],
    muscles: m('chest', 'arm'),
    drive: 'sh',
  },
  exerciseSuperman: {
    pattern: 'prone',
    a: { tor: 90, thi: -90, shn: -90, ft: -90, uar: 90, far: 90 },
    b: { tor: 104, thi: -100, shn: -100, ft: -100, uar: 108, far: 108, nk: -8 },
    pin: 'hip',
    muscles: m('back', 'glute'),
    drive: 'sh',
  },
  exerciseReverseSnowAngel: {
    pattern: 'prone',
    a: { tor: 100, thi: -90, shn: -90, ft: -90, uar: 100, far: 100, nk: -8 },
    b: { tor: 100, thi: -90, shn: -90, ft: -90, uar: -100, far: -100, nk: -8 },
    pin: 'hip',
    muscles: m('back', 'shoulder'),
    drive: 'hand',
  },
  exerciseProneYRaise: {
    pattern: 'prone',
    a: { tor: 90, thi: -90, shn: -90, ft: -90, uar: 90, far: 90 },
    b: { tor: 100, thi: -90, shn: -90, ft: -90, uar: 138, far: 138, nk: -8 },
    pin: 'hip',
    muscles: m('back', 'shoulder'),
    drive: 'hand',
  },
  exerciseBodyweightRow: invRow(),
  exerciseInvertedRow: invRow(),
  exercisePikePushup: {
    pattern: 'pike',
    a: { tor: 28, thi: -42, shn: -42, ft: 30, hand: { dx: 8, h: 6 } },
    b: { tor: 14, thi: -50, shn: -50, ft: 30, hand: { dx: 8, h: 6 }, nk: 14 },
    muscles: m('shoulder', 'arm'),
    drive: 'head',
  },
  exerciseShoulderTap: {
    pattern: 'tap',
    a: plank(19, { hand: { dx: 0, h: 6 }, uar2: 0, far2: 0 }),
    b: plank(19, { hand: { dx: 0, h: 6 }, uar2: 70, far2: 120 }),
    muscles: m('shoulder', 'abs'),
    drive: 'hand',
  },
  exerciseSelfResistedCurl: curlSpec([], { pattern: 'curl' }, { uar2: 30, far2: 100 }, { uar2: 30, far2: 100, far: 150 }),
  exerciseTowelCurl: curlSpec([], { pattern: 'curl' }),
  exerciseBodyweightDip: {
    pattern: 'dip',
    a: { tor: 178, thi: 64, shn: 78, ft: 70, uar2: -40, far2: -4, hand: { dx: -22, h: 34, eb: 'back' } },
    b: { tor: 176, thi: 86, shn: 60, ft: 70, hand: { dx: -22, h: 34, eb: 'back' } },
    props: [{ k: 'L', rel: 'hand', p: [[-14, 'F-34'], [18, 'F-34']], w: 9 }, { k: 'L', rel: 'hand', p: [[-8, 'F-34'], [-8, 'F']], w: 6 }],
    muscles: m('arm', 'chest'),
    drive: 'hip',
  },
  exercisePlank: {
    pattern: 'plank',
    a: plank(9, { uar: 0, far: 90 }),
    b: plank(9, { uar: 0, far: 90 }),
    muscles: m('abs', 'glute'),
    drive: 'hip',
  },
  exerciseSidePlank: {
    pattern: 'sidePlank',
    a: plank(9, { uar: 0, far: 90, tor: 96, thi: -86, shn: -86 }),
    b: plank(9, { uar: 0, far: 90 }),
    muscles: m('abs'),
    drive: 'hip',
  },
  exerciseDeadBug: deadBug(false),
  exerciseWeightedDeadBug: deadBug(true),
  exerciseSquat: squatSpec(),
  exerciseGobletSquat: squatSpec({ pattern: 'squat', props: [dbHeld] }, { uar: 10, far: 150 }, { tor: 160, thi: 82, shn: -18, uar: 10, far: 150 }),
  exerciseDumbbellSumoSquat: squatSpec({ props: [dbHeld] }, { uar: 0, far: 0 }, { tor: 172, thi: 84, shn: -6, uar: 0, far: 0 }),
  exerciseReverseLunge: lunge(false),
  exerciseSplitSquat: lunge(true),
  exerciseDumbbellBulgarianSplitSquat: {
    pattern: 'lunge',
    a: { thi: 40, shn: -15, thi2: -100, shn2: -32, uar: 0, far: 0 },
    b: { thi: 90, shn: 0, thi2: -45, shn2: -170, uar: 0, far: 0 },
    props: [dbHeld, { k: 'L', rel: 'ank2', p: [[-14, 8], [24, 8]], w: 8 }, { k: 'L', rel: 'ank2', p: [[0, 8], [0, 'F']], w: 6 }],
    muscles: m('thigh', 'glute'),
    drive: 'hip',
  },
  exerciseGoodMorning: hingeSpec('goodMorning', [], { uar: 0, far: 0 }),
  exerciseDumbbellGoodMorning: hingeSpec('goodMorning', [dbHeld], { uar: 15, far: 150 }),
  exerciseNordicCurl: {
    pattern: 'nordic',
    a: { tor: 180, thi: 0, shn: -90, ft: -90, uar: 90, far: 90 },
    b: { tor: 108, thi: -72, shn: -90, ft: -90, uar: 90, far: 90 },
    pin: 'knee',
    muscles: m('thigh', 'glute'),
    drive: 'sh',
  },
  exerciseSingleLegRdl: singleRdl(false),
  exerciseSingleLegDumbbellRdl: singleRdl(true),
  exerciseGluteBridge: bridge(false),
  exerciseSingleLegGluteBridge: bridge(true),
  exerciseDonkeyKick: {
    pattern: 'kick',
    a: { tor: 90, thi: 0, shn: -90, ft: -90, uar: 0, far: 0 },
    b: { tor: 90, thi: 0, shn: -90, ft: -90, uar: 0, far: 0, thi2: -102, shn2: 172, ft2: 100 },
    pin: 'knee',
    muscles: m('glute'),
    drive: 'ank2',
  } as unknown as FormSpec,
  exerciseCalfRaise: calf(false, 35),
  exerciseSingleLegCalfRaise: calf(true, 35),
  exerciseCalfPulse: calf(false, 62),
  exerciseStandingDumbbellCalfRaise: calf(false, 35, [dbHeld]),
  exerciseSeatedDumbbellCalfRaise: {
    pattern: 'calf',
    a: { tor: 158, thi: 90, shn: 0, ft: 90, uar: 50, far: 120 },
    b: { tor: 158, thi: 90, shn: 0, ft: 36, uar: 50, far: 120 },
    pin: 'toe',
    props: [...seat, dbHeld],
    muscles: m('calf'),
    drive: 'ank',
  },
  exerciseSeatedCalfRaise: {
    pattern: 'calf',
    a: { tor: 180, thi: 90, shn: 0, ft: 90, uar: 20, far: 60 },
    b: { tor: 180, thi: 90, shn: 0, ft: 36, uar: 20, far: 60 },
    pin: 'toe',
    props: [...seat, { k: 'L', rel: 'knee', p: [[-10, -14], [18, -14]], w: 9 }],
    muscles: m('calf'),
    drive: 'knee',
  },
  exerciseMountain: {
    pattern: 'climber',
    a: plank(19, { hand: { dx: 0, h: 6 }, thi2: -71, shn2: -71 }),
    b: plank(19, { hand: { dx: 0, h: 6 }, thi2: 55, shn2: -70, ft2: 40 }),
    muscles: m('abs', 'thigh'),
    drive: 'knee',
  },

  exerciseDumbbellBenchPress: pressLying('benchPress', 90, benchLegs, lyingBench, [dbHeld], { uar: 245, far: 165 }),
  exerciseCloseGripDumbbellPress: pressLying('benchPress', 90, benchLegs, lyingBench, [dbHeld], { uar: 250, far: 172 }),
  exerciseDumbbellFloorPress: pressLying('benchPress', 90, floorLegs, [], [dbHeld], { uar: 270, far: 180 }),
  exerciseInclineDumbbellPress: pressLying('benchPress', 135, { thi: -97, shn: 3 }, [
    { k: 'L', rel: 'hip', p: [[8, 12], [66, -54]], w: 10 },
    { k: 'L', rel: 'hip', p: [[-30, 15], [30, 15]], w: 9 },
    { k: 'L', rel: 'hip', p: [[-14, 15], [-14, 'F']], w: 6 },
  ], [dbHeld], { uar: 235, far: 170 }),
  exerciseDumbbellFly: pressLying('fly', 90, benchLegs, lyingBench, [dbHeld], { uar: 240, far: 215 }),
  exerciseBench: pressLying('benchPress', 90, benchLegs, lyingBench, [bbHeld], { uar: 245, far: 165 }),
  exerciseCloseGripBench: pressLying('benchPress', 90, benchLegs, lyingBench, [bbHeld], { uar: 250, far: 172 }),
  exerciseInclineBench: pressLying('benchPress', 135, { thi: -97, shn: 3 }, [
    { k: 'L', rel: 'hip', p: [[8, 12], [66, -54]], w: 10 },
    { k: 'L', rel: 'hip', p: [[-30, 15], [30, 15]], w: 9 },
    { k: 'L', rel: 'hip', p: [[-14, 15], [-14, 'F']], w: 6 },
  ], [bbHeld], { uar: 235, far: 170 }),
  exerciseDumbbellSkullCrusher: {
    pattern: 'skull',
    supine: true,
    a: { tor: 90, ...benchLegs, uar: 180, far: 180 },
    b: { tor: 90, ...benchLegs, uar: 180, far: 105 },
    props: [...lyingBench, dbHeld],
    muscles: m('arm'),
    drive: 'hand',
  },
  exerciseOneArmDumbbellRow: {
    pattern: 'row',
    a: { tor: 100, thi: 26, shn: -12, uar: 0, far: 0, uar2: 0, far2: 0 },
    b: { tor: 100, thi: 26, shn: -12, uar: -110, far: -4, uar2: 0, far2: 0 },
    props: [dbHeld, { k: 'L', rel: 'hand2', p: [[-34, 8], [34, 8]], w: 9 }, { k: 'L', rel: 'hand2', p: [[-24, 8], [-24, 'F']], w: 6 }, { k: 'L', rel: 'hand2', p: [[24, 8], [24, 'F']], w: 6 }],
    muscles: m('back', 'arm'),
    drive: 'hand',
  },
  exerciseBentOverDumbbellRow: {
    pattern: 'row',
    a: { tor: 105, thi: 24, shn: -14, uar: 0, far: 0 },
    b: { tor: 105, thi: 24, shn: -14, uar: -105, far: -4 },
    props: [dbHeld],
    muscles: m('back', 'arm'),
    drive: 'hand',
  },
  exerciseKettlebellRow: {
    pattern: 'row',
    a: { tor: 105, thi: 24, shn: -14, uar: 0, far: 0 },
    b: { tor: 105, thi: 24, shn: -14, uar: -105, far: -4 },
    props: [kbHeld],
    muscles: m('back', 'arm'),
    drive: 'hand',
  },
  exerciseRenegadeRow: {
    pattern: 'row',
    a: plank(14, { hand: { dx: 0, h: 14 }, uar2: 0, far2: 0 }),
    b: plank(14, { hand: { dx: 0, h: 14 }, uar2: -100, far2: -4 }),
    props: [{ k: 'held', on: 'hand', kind: 'db' }, { k: 'held', on: 'hand2', kind: 'db' }],
    muscles: m('back', 'abs'),
    drive: 'hand2',
  },
  exerciseDumbbellReverseFly: {
    pattern: 'raise',
    a: { tor: 105, thi: 24, shn: -14, uar: 0, far: 0 },
    b: { tor: 105, thi: 24, shn: -14, uar: -52, far: -66 },
    props: [dbHeld],
    muscles: m('back', 'shoulder'),
    drive: 'hand',
  },
  exerciseDumbbellShoulderPress: ohPress([], [dbHeld]),
  exerciseArnoldPress: ohPress([], [dbHeld], {}, { uar: 38, far: 150 }),
  exerciseBandShoulderPress: ohPress([], [{ k: 'tether', from: [6, 'F-4'], rel: 'ank', to: 'hand' }]),
  exerciseShoulderPress: {
    ...ohPress(
      [
        { k: 'L', rel: 'hip', p: [[-18, 14], [-18, -90]], w: 8 },
        { k: 'L', rel: 'hip', p: [[-30, 15], [30, 15]], w: 9 },
        { k: 'L', rel: 'hip', p: [[-14, 15], [-14, 'F']], w: 6 },
      ],
      [bbHeld],
      {},
      { uar: 15, far: 170 },
    ),
    a: { ...sit, uar: 15, far: 170 },
    b: { ...sit, uar: 178, far: 178 },
  },
  exerciseDumbbellLateralRaise: raise('lateral', [dbHeld], 80, 84),
  exerciseLateralRaise: raise('lateral', [tetherFloor()], 80, 84),
  exerciseDumbbellFrontRaise: raise('front', [dbHeld], 90, 90),
  exerciseDumbbellCurl: curlSpec([dbHeld]),
  exerciseDumbbellHammerCurl: curlSpec([dbHeld]),
  exerciseHammerCurl: curlSpec([dbHeld]),
  exerciseCurl: curlSpec([kbHeld]),
  exerciseBandCurl: curlSpec([tetherFloor()]),
  exerciseCableCurl: curlSpec([{ k: 'tether', from: [46, 'F-4'], rel: 'ank', to: 'hand', pulley: true }]),
  exerciseConcentrationCurl: {
    pattern: 'curl',
    a: { tor: 128, ...sit, uar: 14, far: 6 },
    b: { tor: 128, ...sit, uar: 14, far: 140 },
    props: [dbHeld, ...seat],
    muscles: m('arm'),
    drive: 'hand',
  },
  exerciseInclineDumbbellCurl: {
    pattern: 'curl',
    a: { tor: 218, ...sit, uar: 0, far: 0 },
    b: { tor: 218, ...sit, uar: 0, far: 150 },
    props: [dbHeld, ...seat, { k: 'L', rel: 'hip', p: [[-12, 10], [-62, -56]], w: 10 }],
    muscles: m('arm'),
    drive: 'hand',
  },
  exerciseDumbbellOverheadTriceps: {
    pattern: 'ohTriceps',
    a: { uar: 180, far: -8 },
    b: { uar: 180, far: 180 },
    props: [dbHeld],
    muscles: m('arm'),
    drive: 'hand',
  },
  exerciseOverheadTriceps: {
    pattern: 'ohTriceps',
    a: { uar: 180, far: -8 },
    b: { uar: 180, far: 180 },
    props: [{ k: 'tether', from: [-34, 'F-4'], rel: 'ank', to: 'hand', pulley: true }],
    muscles: m('arm'),
    drive: 'hand',
  },
  exerciseDumbbellKickback: {
    pattern: 'kickback',
    a: { tor: 108, thi: 24, shn: -14, uar: -72, far: 0 },
    b: { tor: 108, thi: 24, shn: -14, uar: -72, far: -72 },
    props: [dbHeld],
    muscles: m('arm'),
    drive: 'hand',
  },
  exerciseBandTriceps: pushdown([{ k: 'tether', from: [12, -76], rel: 'sh', to: 'hand', pulley: true }]),
  exerciseTriceps: pushdown([{ k: 'tether', from: [12, -76], rel: 'sh', to: 'hand', pulley: true }]),
  exerciseDumbbellRussianTwist: {
    pattern: 'twist',
    a: { tor: 205, thi: 120, shn: 120, uar: 70, far: 80 },
    b: { tor: 205, thi: 120, shn: 120, uar: 14, far: 28 },
    pin: 'hip',
    props: [dbHeld],
    muscles: m('abs'),
    drive: 'hand',
  },
  exerciseDumbbellSideBend: {
    pattern: 'sideBend',
    a: { uar: 0, far: 0 },
    b: { tor: 168, uar: 0, far: 0 },
    pin: 'hip',
    props: [dbHeld],
    muscles: m('abs'),
    drive: 'head',
  },
  exerciseDumbbellStepUp: {
    pattern: 'stepUp',
    a: { thi: 62, shn: -4, thi2: -8, shn2: -8, uar: 0, far: 0 },
    b: { thi: 6, shn: 0, thi2: 82, shn2: 8, uar: 0, far: 0 },
    pin: 'ank',
    props: [dbBoth, { k: 'L', rel: 'ank', p: [[-30, 26], [34, 26]], w: 34, role: 'mach' }],
    muscles: m('thigh', 'glute'),
    drive: 'hip',
  },
  exerciseDumbbellRdl: hingeSpec('hinge', [dbHeld], { uar: 0, far: 0 }),
  exerciseDumbbellHipThrust: thrust([dbHeld]),
  exerciseHipThrust: thrust([bbHeld]),
  exerciseDumbbellFarmerCarry: {
    pattern: 'carry',
    a: { thi: 24, shn: 6, thi2: -22, shn2: -34, uar: 0, far: 0 },
    b: { thi: -22, shn: -34, thi2: 24, shn2: 6, uar: 0, far: 0 },
    pin: 'hip',
    props: [dbBoth],
    muscles: m('forearm', 'shoulder'),
    drive: 'hip',
  },
  exerciseDumbbellThruster: {
    pattern: 'thruster',
    a: { tor: 160, thi: 80, shn: -24, uar: 15, far: 170 },
    b: { tor: 180, thi: 0, shn: 0, uar: 178, far: 178 },
    props: [dbHeld],
    muscles: m('thigh', 'shoulder'),
    drive: 'hand',
  },
  exerciseBandChestPress: {
    pattern: 'standPress',
    a: { uar: 10, far: 108 },
    b: { uar: 90, far: 90 },
    props: [{ k: 'tether', from: [-70, 6], rel: 'sh', to: 'hand' }],
    muscles: m('chest', 'arm'),
    drive: 'hand',
  },
  exerciseBandRow: rowStand([{ k: 'tether', from: [110, 0], rel: 'sh', to: 'hand' }]),
  exerciseRow: {
    ...rowStand([{ k: 'tether', from: [118, 0], rel: 'sh', to: 'hand', pulley: true }, ...seat]),
    a: { tor: 178, thi: 78, shn: 76, uar: 88, far: 90 },
    b: { tor: 190, thi: 78, shn: 76, uar: -34, far: 66 },
    pin: 'hip',
  },
  exerciseKettlebellPress: ohPress([], [kbHeld]),
  exerciseRdl: hingeSpec('hinge', [kbHeld], { uar: 0, far: 0 }),
  exerciseKettlebellSwing: {
    pattern: 'swing',
    a: { tor: 110, thi: 14, shn: -12, uar: -18, far: -28 },
    b: { tor: 180, thi: 0, shn: 0, uar: 90, far: 90 },
    props: [kbHeld],
    muscles: m('glute', 'thigh'),
    drive: 'hand',
  },
  exerciseCableFly: {
    pattern: 'cableFly',
    a: { thi: 12, shn: -6, thi2: -12, shn2: -10, uar: -62, far: -52 },
    b: { thi: 12, shn: -6, thi2: -12, shn2: -10, uar: 72, far: 84 },
    props: [{ k: 'tether', from: [-78, -78], rel: 'sh', to: 'hand', pulley: true }],
    muscles: m('chest'),
    drive: 'hand',
  },
  exerciseLatPulldown: {
    pattern: 'pulldown',
    a: { tor: 188, ...sit, uar: 172, far: 178 },
    b: { tor: 196, ...sit, uar: 14, far: 164 },
    props: [...seat, { k: 'L', rel: 'hip', p: [[8, -16], [54, -16]], w: 8 }, { k: 'tether', from: [10, -132], rel: 'sh', to: 'hand', pulley: true }],
    muscles: m('back', 'arm'),
    drive: 'hand',
  },
  exercisePullup: {
    pattern: 'pullup',
    a: { thi: -6, shn: -34, uar: 180, far: 180, lift: 10 },
    b: { thi: -6, shn: -34, uar: -8, far: 176, lift: 66 },
    pin: 'hand',
    props: [{ k: 'C', c: [0, 0], r: 5, rel: 'hand', role: 'mach' }, { k: 'L', rel: 'hand', p: [[0, 0], [38, 0]], w: 5 }, { k: 'L', rel: 'hand', p: [[38, 0], [38, 'F']], w: 6 }],
    muscles: m('back', 'arm'),
    drive: 'hip',
  },
  exerciseFacePull: {
    pattern: 'facePull',
    a: { uar: 90, far: 90 },
    b: { uar: 62, far: 160 },
    props: [{ k: 'tether', from: [118, 0], rel: 'sh', to: 'hand', pulley: true }],
    muscles: m('shoulder', 'back'),
    drive: 'hand',
  },
  exerciseCableCrunch: {
    pattern: 'crunch',
    a: { tor: 180, thi: 0, shn: -90, ft: -90, uar: 100, far: 175 },
    b: { tor: 118, thi: 0, shn: -90, ft: -90, uar: 80, far: 130, nk: 18 },
    pin: 'knee',
    props: [{ k: 'tether', from: [30, -140], rel: 'head', to: 'hand', pulley: true }],
    muscles: m('abs'),
    drive: 'sh',
  },
  exerciseLegPress: {
    pattern: 'legPress',
    supine: true,
    a: { tor: 225, thi: 132, shn: 44 },
    b: { tor: 225, thi: 118, shn: 116 },
    pin: 'hip',
    props: [{ k: 'L', rel: 'hip', p: [[-10, 12], [-70, -48]], w: 10 }, { k: 'L', rel: 'hip', p: [[60, 40], [98, -60]], w: 6 }],
    muscles: m('thigh', 'glute'),
    drive: 'ank',
  },
  exerciseLegCurl: {
    pattern: 'legCurl',
    a: { tor: 90, thi: -90, shn: -90, ft: -90, uar: 90, far: 90 },
    b: { tor: 90, thi: -90, shn: 150, ft: 150, uar: 90, far: 90 },
    pin: 'hip',
    props: [{ k: 'L', rel: 'hip', p: [[-132, 16], [84, 16]], w: 10 }, { k: 'L', rel: 'hip', p: [[-120, 16], [-120, 'F']], w: 6 }, { k: 'L', rel: 'hip', p: [[70, 16], [70, 'F']], w: 6 }],
    muscles: m('thigh'),
    drive: 'ank',
  },
};

function invRow(): FormSpec {
  return {
    pattern: 'invRow',
    supine: true,
    a: { tor: 102, thi: -78, shn: -78, ft: 20, uar: 180, far: 180 },
    b: { tor: 118, thi: -62, shn: -62, ft: 20, uar: 214, far: 130 },
    pin: 'ank',
    props: [{ k: 'C', c: [0, 0], r: 5, rel: 'hand', role: 'mach' }, { k: 'L', rel: 'hand', p: [[0, 0], [40, 0]], w: 5 }, { k: 'L', rel: 'hand', p: [[40, 0], [40, 'F']], w: 6 }],
    muscles: m('back', 'arm'),
    drive: 'sh',
  };
}

function deadBug(weighted: boolean): FormSpec {
  return {
    pattern: 'deadBug',
    supine: true,
    a: { tor: 90, thi: 180, shn: -90, ft: -90, uar: 180, far: 180 },
    b: { tor: 90, thi: 180, shn: -90, ft: -90, uar: 180, far: 180, uar2: 94, far2: 94, thi2: -96, shn2: -96, ft2: -96 },
    props: weighted ? [{ k: 'held', on: 'both', kind: 'db' }] : [],
    pin: 'hip',
    muscles: m('abs'),
    drive: 'ank2',
  } as unknown as FormSpec;
}

function lunge(split: boolean): FormSpec {
  if (split) {
    return {
      pattern: 'lunge',
      a: { thi: 22, shn: -10, thi2: -24, shn2: -26, uar: 0, far: 0 },
      b: { thi: 90, shn: 0, thi2: -38, shn2: -98, uar: 0, far: 0 },
      muscles: m('thigh', 'glute'),
      drive: 'hip',
    };
  }
  return {
    pattern: 'lunge',
    a: { uar: 0, far: 0 },
    b: { thi: 90, shn: 0, thi2: -34, shn2: -100, uar: 0, far: 0 },
    muscles: m('thigh', 'glute'),
    drive: 'hip',
  };
}

function singleRdl(weighted: boolean): FormSpec {
  return {
    pattern: 'hinge',
    a: { uar: 0, far: 0 },
    b: { tor: 95, thi: 8, shn: -6, thi2: -85, shn2: -85, ft2: -85, uar: 0, far: 0 },
    props: weighted ? [{ k: 'held', on: 'hand', kind: 'db' }] : [],
    muscles: m('glute', 'thigh'),
    drive: 'sh',
  };
}

function bridge(single: boolean): FormSpec {
  const raised = single ? { thi2: -122, shn2: -122, ft2: -122 } : {};
  return {
    pattern: 'bridge',
    supine: true,
    a: { tor: 90, thi: -125, shn: -50, ft: 90, uar: -90, far: -90, ...raised },
    b: { tor: 60, thi: -99, shn: -12, ft: 90, uar: -90, far: -90, ...raised },
    pin: 'ank',
    muscles: m('glute', 'thigh'),
    drive: 'hip',
  };
}

function calf(single: boolean, toeAngle: number, props: Prop[] = []): FormSpec {
  const second = single ? { thi2: -8, shn2: -150, ft2: -150 } : {};
  return {
    pattern: 'calf',
    a: { ft: 90, uar: 0, far: 0, ...second },
    b: { ft: toeAngle, uar: 0, far: 0, ...second },
    pin: 'toe',
    props,
    muscles: m('calf'),
    drive: 'ank',
  };
}

function raise(pattern: string, props: Prop[], uar: number, far: number): FormSpec {
  return { pattern, a: { uar: 0, far: 0 }, b: { uar, far }, props, muscles: m('shoulder'), drive: 'hand' };
}

function pushdown(props: Prop[]): FormSpec {
  return { pattern: 'pushdown', a: { uar: 8, far: 100 }, b: { uar: 8, far: 4 }, props, muscles: m('arm'), drive: 'hand' };
}

function rowStand(props: Prop[]): FormSpec {
  return { pattern: 'row', a: { uar: 90, far: 90 }, b: { uar: -38, far: 62 }, props, muscles: m('back', 'arm'), drive: 'hand' };
}

function thrust(props: Prop[]): FormSpec {
  return {
    pattern: 'thrust',
    a: { tor: 225, thi: 118, shn: -8, ft: 90, uar: 40, far: 40 },
    b: { tor: 270, thi: 90, shn: 0, ft: 90, uar: 40, far: 40 },
    pin: 'ank',
    props: [{ k: 'L', rel: 'sh', p: [[-52, 16], [8, 16]], w: 10 }, { k: 'L', rel: 'sh', p: [[-38, 16], [-38, 'F']], w: 6 }, { k: 'held', on: 'hip', kind: 'bb' }, ...props.filter((p) => p.k !== 'held')],
    muscles: m('glute', 'thigh'),
    drive: 'hip',
  };
}

export const FORM_KEYS = Object.keys(FORM_SPECS);
void wide;
void tetherBack;
void tetherFront;
void bench;
