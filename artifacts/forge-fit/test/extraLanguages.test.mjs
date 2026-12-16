import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXTRA_LANGUAGES, isExtraLanguage } from '../lib/i18nExtra.ts';
import { languageFromLocale, detectDeviceVariant } from '../lib/deviceLanguage.ts';

const load = (code) => JSON.parse(readFileSync(new URL(`../lib/i18n-extra/${code}.json`, import.meta.url), 'utf8'));

test('every extra language translates the same keys and keeps placeholders', () => {
  const base = load('pt');
  const keys = Object.keys(base).sort();
  assert.ok(keys.length > 900);
  for (const code of EXTRA_LANGUAGES) {
    const catalog = load(code);
    assert.deepEqual(Object.keys(catalog).sort(), keys, code);
    for (const key of keys) {
      assert.ok(typeof catalog[key] === 'string' && catalog[key].trim().length > 0, `${code}.${key} is empty`);
      const holes = (s) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(',');
      assert.equal(holes(catalog[key]), holes(base[key]), `${code}.${key} placeholders`);
    }
  }
});

test('extra languages are recognised and unknown ones are not', () => {
  assert.equal(isExtraLanguage('ja'), true);
  assert.equal(isExtraLanguage('xx'), false);
  assert.equal(languageFromLocale('pt-BR'), 'en');
  assert.equal(languageFromLocale('tr-TR'), 'tr');
  assert.equal(typeof detectDeviceVariant(), 'object');
});
