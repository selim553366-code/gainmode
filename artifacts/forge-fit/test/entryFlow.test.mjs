import assert from 'node:assert/strict';
import test from 'node:test';
import { getEntryRoute, requiresSubscriptionGate } from '../lib/entryFlow.ts';
import { isExpoGoRuntime } from '../lib/expoGoRuntime.ts';

const baseState = {
  onboardingComplete: false,
  introSeen: false,
  isPremium: false,
  subscriptionPurchaseEnabled: true,
  isExpoGo: false,
  coachIntroPending: false,
};

test('Expo Go is detected by its runtime version when ownership metadata is absent', () => {
  assert.equal(isExpoGoRuntime({
    appOwnership: null,
    executionEnvironment: 'storeClient',
    expoVersion: '58.0.0',
  }), true);
});

test('a development client is not treated as Expo Go', () => {
  assert.equal(isExpoGoRuntime({
    appOwnership: null,
    executionEnvironment: 'storeClient',
    expoVersion: null,
  }), false);
});

test('a clean install starts with onboarding before any paywall or tabs', () => {
  assert.equal(getEntryRoute(baseState), 'onboarding');
});

test('completed onboarding shows the intro exactly once', () => {
  assert.equal(getEntryRoute({ ...baseState, onboardingComplete: true }), 'intro');
});

test('a non-premium user reaches the Premium offer after the intro', () => {
  assert.equal(getEntryRoute({ ...baseState, onboardingComplete: true, introSeen: true }), 'premium');
});

test('Expo Go bypasses every app-entry subscription gate', () => {
  assert.equal(requiresSubscriptionGate({
    isPremium: false,
    subscriptionPurchaseEnabled: true,
    isExpoGo: true,
  }), false);
});

test('native store builds keep the subscription gate for non-premium users', () => {
  assert.equal(requiresSubscriptionGate({
    isPremium: false,
    subscriptionPurchaseEnabled: true,
    isExpoGo: false,
  }), true);
});

test('Expo Go users can continue after the intro without a subscription', () => {
  assert.equal(getEntryRoute({
    ...baseState,
    onboardingComplete: true,
    introSeen: true,
    isExpoGo: true,
  }), 'tabs');
});

test('Expo Go still shows the coach introduction when it is pending', () => {
  assert.equal(getEntryRoute({
    ...baseState,
    onboardingComplete: true,
    introSeen: true,
    isExpoGo: true,
    coachIntroPending: true,
  }), 'coach');
});

test('Premium users go to Coach first when the coach intro is pending', () => {
  assert.equal(getEntryRoute({
    ...baseState,
    onboardingComplete: true,
    introSeen: true,
    isPremium: true,
    coachIntroPending: true,
  }), 'coach');
});

test('a completed user without a pending coach intro goes to the tabs', () => {
  assert.equal(getEntryRoute({
    ...baseState,
    onboardingComplete: true,
    introSeen: true,
    isPremium: true,
  }), 'tabs');
});