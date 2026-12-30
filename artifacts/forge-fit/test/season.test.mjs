import test from 'node:test';
import assert from 'node:assert/strict';
import { isWinterSeason, seasonGreeting } from '../lib/season.ts';
import { snowShape } from '../lib/snowShape.ts';

test('the winter look runs from 1 December to 2 January', () => {
  assert.equal(isWinterSeason(new Date(2026, 10, 30)), false);
  assert.equal(isWinterSeason(new Date(2026, 11, 1)), true);
  assert.equal(isWinterSeason(new Date(2026, 11, 31)), true);
  assert.equal(isWinterSeason(new Date(2027, 0, 2)), true);
  assert.equal(isWinterSeason(new Date(2027, 0, 3)), false);
});

test('the seasonal greeting follows the date and falls back to English', () => {
  assert.equal(seasonGreeting('tr', new Date(2026, 5, 1)), null);
  assert.match(seasonGreeting('tr', new Date(2026, 11, 24)), /Noel/);
  assert.match(seasonGreeting('en', new Date(2026, 11, 31)), /new year/i);
  assert.match(seasonGreeting('tr', new Date(2027, 0, 1)), /Mutlu yıllar/);
});

test('snow shapes are deterministic and stay inside their box', () => {
  const a = snowShape(300, 26, 7, 12);
  const b = snowShape(300, 26, 7, 12);
  assert.equal(a.d, b.d);
  assert.notEqual(a.d, snowShape(300, 26, 8, 12).d);
  assert.ok(a.d.startsWith('M '));
  const nums = a.d.match(/-?\d+\.\d/g).map(Number);
  assert.ok(Math.min(...nums) >= 0 && Math.max(...nums) <= 300);
  a.sparkles.forEach((s) => assert.ok(s.x >= 0 && s.x <= 300));
});

test('countdown counts whole days to 1 January and hides outside December', async () => {
  const { daysToNewYear, countdownCopy } = await import('../lib/season.ts');
  assert.equal(daysToNewYear(new Date(2026, 11, 16)), 16);
  assert.equal(daysToNewYear(new Date(2026, 11, 31)), 1);
  assert.equal(daysToNewYear(new Date(2027, 0, 1)), null);
  assert.equal(countdownCopy('tr', new Date(2026, 11, 31)).title, 'Yeni yıla 1 gün');
  assert.equal(countdownCopy('en', new Date(2026, 11, 20)).title, '12 days to the new year');
});

test('santa gift percentages', async () => {
  const g = await import('../lib/santaGift.ts');
  assert.equal(g.percentOff(g.REGULAR_MONTHLY, g.GIFT_MONTHLY), 43);
  assert.equal(g.percentOff(g.REGULAR_ANNUAL, g.GIFT_ANNUAL), 40);
  assert.equal(g.percentOff(5, 5), 0);
  assert.equal(g.giftCopy('tr').skip, 'Şimdi değil');
});

test('regular price stand-in for a gift price', async () => {
  const g = await import('../lib/santaGift.ts');
  assert.equal(g.regularPriceFor(3.99, 'monthly'), 6.99);
  assert.equal(g.regularPriceFor(29.99, 'annual'), 49.99);
});

test('the gift price is recognised in the currency of the store', async () => {
  const { isGiftPrice } = await import('../lib/santaGift.ts');
  const gift = { USD: 3.99, EUR: 3.99, GBP: 3.49, TRY: 244.99, JPY: 600, PLN: 17.99 };
  const regular = { USD: 6.99, EUR: 6.99, GBP: 6.99, TRY: 429.99, JPY: 1100, PLN: 32.99 };
  for (const [currencyCode, price] of Object.entries(gift)) assert.equal(isGiftPrice({ price, currencyCode }), true, `gift ${currencyCode}`);
  for (const [currencyCode, price] of Object.entries(regular)) assert.equal(isGiftPrice({ price, currencyCode }), false, `regular ${currencyCode}`);
  assert.equal(isGiftPrice(undefined), false);
  assert.equal(isGiftPrice({ price: 0, currencyCode: 'TRY' }), false);
});

test('extra languages get their own winter copy', async () => {
  const extra = await import('../lib/i18nExtra.ts');
  const { giftCopy } = await import('../lib/santaGift.ts');
  const { countdownCopy, seasonGreeting } = await import('../lib/season.ts');
  for (const code of extra.EXTRA_LANGUAGES) {
    extra.setActiveExtraLanguage(code);
    const copy = giftCopy('en');
    assert.notEqual(copy.title, 'Santa has a gift for you', code);
    assert.ok(copy.headline.includes('{p}'), code);
    assert.ok(copy.seeFeatures && copy.close && copy.featuresTitle, code);
    assert.notEqual(countdownCopy('en', new Date(2026, 11, 20)).title, '12 days to the new year', code);
    assert.notEqual(seasonGreeting('en', new Date(2026, 11, 20)), 'Winter energy is with you today.', code);
  }
  extra.setActiveExtraLanguage(null);
  assert.equal(giftCopy('en').title, 'Santa has a gift for you');
});

test('monthly price as a local food', async () => {
  const f = await import('../lib/foodPrice.ts');
  assert.equal(f.regionFromLocale('tr-TR'), 'TR');
  assert.equal(f.regionFromLocale('en'), null);
  assert.equal(f.foodComparison({ region: 'TR', currency: 'TRY', price: 330, language: 'tr' }), '≈ 1,5 döner fiyatı');
  assert.equal(f.foodComparison({ region: 'TR', currency: 'TRY', price: 150, language: 'tr' }), 'Bir döner fiyatından az');
  assert.equal(f.foodComparison({ region: 'TR', currency: 'USD', price: 3.99, language: 'tr' }), null);
  assert.ok(f.foodComparison({ region: 'DE', currency: 'USD', price: 3.99, language: 'de', converted: true }).includes('Currywurst'));
  assert.equal(f.foodComparison({ region: 'XX', currency: 'USD', price: 3.99, language: 'en' }), null);
});

test('region guess falls back to the app language', async () => {
  const f = await import('../lib/foodPrice.ts');
  assert.equal(f.guessRegion('tr', 'tr'), 'TR');
  assert.equal(f.guessRegion('en-GB', 'en'), 'GB');
  assert.equal(f.guessRegion('de', 'de'), 'DE');
});

test('the winter look can be turned off', async () => {
  const s = await import('../lib/season.ts');
  const day = new Date(2026, 11, 20);
  s.setWinterEnabled(true);
  assert.equal(s.isWinterSeason(day), true);
  assert.ok(s.countdownCopy('en', day));
  s.setWinterEnabled(false);
  assert.equal(s.isWinterSeason(day), false);
  assert.equal(s.isWinterDates(day), true);
  assert.equal(s.countdownCopy('en', day), null);
  assert.equal(s.seasonGreeting('en', day), null);
  s.setWinterEnabled(true);
  assert.equal(s.winterSettingCopy('tr').title, 'Kış modu');
});
