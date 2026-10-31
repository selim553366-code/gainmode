"use no memo";

import React from 'react';
import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';
import type { ColorProp } from 'react-native-android-widget';
import type { GainModeWidgetName, WidgetModel } from './widgetModels';
import { widgetCopy } from './widgetCopy';

const referenceCards = {
  breathe: require('../assets/images/widgets/breathe.png'),
  startWorkout: require('../assets/images/widgets/start-workout.png'),
  stronger: require('../assets/images/widgets/stronger.png'),
  goodNight: require('../assets/images/widgets/good-night.png'),
};
const referenceMascots = {
  progress: require('../assets/images/widgets/mascots/progress.png'),
  streak: require('../assets/images/widgets/mascots/streak.png'),
  goal: require('../assets/images/widgets/mascots/goal.png'),
};
const blue = '#267BEB';
const ink = '#102C59';
const muted = '#54719A';
const pale = '#EAF3FF';
const darkBlue = '#173F91';

function Label({ text, size = 12, color = ink as ColorProp, bold = false, maxLines }: { text: string; size?: number; color?: ColorProp; bold?: boolean; maxLines?: number }) {
  return <TextWidget text={text} maxLines={maxLines} truncate="END" style={{ fontSize: size, fontWeight: bold ? '700' : '500', color, adjustsFontSizeToFit: true }} />;
}

function Base({ children, route, dark = false, radius = 24 }: { children: React.ReactNode; route: string; dark?: boolean; radius?: number }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: `forge-fit://${route}` }}
      style={{
        width: 'match_parent',
        height: 'match_parent',
        padding: 16,
        borderRadius: radius,
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: dark ? darkBlue : pale,
      }}
    >
      {children}
    </FlexWidget>
  );
}

function ReferenceMascot({ image, width, height }: { image: number; width: number; height: number }) {
  return <ImageWidget image={image} imageWidth={width} imageHeight={height} resizeMode="contain" style={{ width, height }} />;
}

function ImageCard({ image, width, height, route, accessibilityLabel }: { image: number; width: number; height: number; route: string; accessibilityLabel: string }) {
  return <ImageWidget
    image={image}
    imageWidth={width}
    imageHeight={height}
    resizeMode="contain"
    clickAction="OPEN_URI"
    clickActionData={{ uri: `forge-fit://${route}` }}
    accessibilityLabel={accessibilityLabel}
    style={{ width: 'match_parent', height: 'match_parent' }}
  />;
}

function ProgressTrack({ percent, dark = false }: { percent: number; dark?: boolean }) {
  const filled = Math.max(0, Math.min(100, percent));
  return <FlexWidget style={{ width: 'match_parent', height: 8, borderRadius: 5, flexDirection: 'row', backgroundColor: dark ? '#FFFFFF45' : '#C9DDF7' }}>
    {filled > 0 ? <FlexWidget style={{ flex: filled, height: 8, borderRadius: 5, backgroundColor: dark ? '#37A8FF' : blue }} /> : null}
    {filled < 100 ? <FlexWidget style={{ flex: Math.max(0.01, 100 - filled), height: 8 }} /> : null}
  </FlexWidget>;
}

function WeekTracker({ model }: { model: WidgetModel }) {
  const days = model.streakWeek.map((day) => ({
    ...day,
    label: new Date(`${day.date}T12:00:00`).toLocaleDateString(model.language, { weekday: 'narrow' }),
  }));
  return <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
    {days.map((day, index) => <FlexWidget key={`${day.date}-${index}`} style={{ flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
      <Label text={day.label} size={10} color={muted} bold />
      <Label text={day.isCompleted ? '●' : '○'} size={20} color={day.isCompleted ? blue : '#A6BCD8'} bold />
    </FlexWidget>)}
  </FlexWidget>;
}

export function WidgetCard({ name, model }: { name: GainModeWidgetName; model: WidgetModel }) {
  const t = widgetCopy[model.language];
  const workoutName = model.nextWorkoutName || t.restDay;
  switch (name) {
    case 'TodayProgress':
      return <Base route="progress-charts" radius={28}>
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <ReferenceMascot image={referenceMascots.progress} width={92} height={105} />
          <FlexWidget style={{ flex: 1, flexDirection: 'column', justifyContent: 'space-between' }}>
            <Label text={t.progress} size={13} color={muted} bold />
            <Label text={`${Math.round(model.workoutProgress * 100)}%`} size={38} bold />
            <ProgressTrack percent={model.workoutProgress * 100} />
            <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Label text={`${model.activeCalories} ${t.calories}`} size={11} bold />
              <Label text={`${model.activeMinutes} ${t.minutes}`} size={11} bold />
            </FlexWidget>
          </FlexWidget>
        </FlexWidget>
      </Base>;
    case 'Breathe':
      return <ImageCard image={referenceCards.breathe} width={315} height={361} route="breathe" accessibilityLabel={t.open} />;
    case 'Streak':
      return <Base route="streak" dark radius={28}>
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
          <Label text="🔥" size={25} />
          <Label text={String(model.currentStreak)} size={42} color="#FFFFFF" bold />
          <Label text={t.streak} size={14} color="#FFFFFF" bold />
          <ReferenceMascot image={referenceMascots.streak} width={108} height={58} />
        </FlexWidget>
      </Base>;
    case 'StartWorkout':
      return <ImageCard image={referenceCards.startWorkout} width={420} height={168} route="plan" accessibilityLabel={t.open} />;
    case 'WeeklyConsistency':
      return <Base route="streak" radius={28}>
        <Label text={t.week} size={13} color={muted} bold />
        <WeekTracker model={model} />
        <Label text={`${model.currentStreak} ${t.days}`} size={13} bold />
      </Base>;
    case 'Motivation':
      return <ImageCard image={referenceCards.stronger} width={497} height={184} route="coach" accessibilityLabel={t.open} />;
    case 'NextGoal':
      return <Base route="badge-wall" dark radius={28}>
        <Label text={t.nextGoal} size={13} color="#DCEAFF" bold />
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
            <Label text={model.nextBadgeTitle || t.nextGoal} size={15} color="#FFFFFF" bold maxLines={2} />
            <Label text={`${Math.round(model.nextBadgeProgress * 100)}%`} size={30} color="#FFFFFF" bold />
          </FlexWidget>
          <ReferenceMascot image={referenceMascots.goal} width={105} height={90} />
        </FlexWidget>
        <ProgressTrack percent={model.nextBadgeProgress * 100} dark />
      </Base>;
    case 'Performance':
      return <Base route="progress-charts" radius={28}>
        <Label text={model.performanceChange === null ? '—' : `${model.performanceChange > 0 ? '+' : ''}${model.performanceChange}%`} size={30} bold />
        <Label text={t.performance} size={12} color={muted} bold />
        <FlexWidget style={{ width: 'match_parent', height: 54, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' }}>
          {model.performanceBars.map((minutes, index) => <FlexWidget key={`${index}-${minutes}`} style={{ flex: 1, height: Math.min(48, Math.max(6, minutes / 2)), borderRadius: 6, backgroundColor: minutes > 0 ? blue : '#C7D7EF' }} />)}
        </FlexWidget>
        <Label text={`${model.currentWeekMinutes} ${t.minutes}`} size={10} color={muted} />
      </Base>;
    case 'GoodNight':
      return <ImageCard image={referenceCards.goodNight} width={445} height={280} route="breathe" accessibilityLabel={t.open} />;
  }
}
