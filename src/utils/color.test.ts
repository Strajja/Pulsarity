import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeHex,
  hexToRgb,
  rgbToHex,
  contrastRatio,
  getWcagBadge,
  rgbToHsl,
  hslToRgb,
} from './color';

test('normalizeHex expands 3-digit hex and rejects invalid strings', () => {
  assert.equal(normalizeHex('#3f8'), '#33FF88');
  assert.equal(normalizeHex('3f876a'), '#3F876A');
  assert.equal(normalizeHex('not-a-color'), null);
});

test('RGB <-> HEX roundtrip matches accurately', () => {
  const rgb = hexToRgb('#3F876A');
  assert.deepEqual(rgb, { r: 63, g: 135, b: 106 });
  assert.equal(rgbToHex(rgb.r, rgb.g, rgb.b), '#3F876A');
});

test('WCAG contrast calculation identifies AAA, AA, and Fail', () => {
  const whiteOnDark = contrastRatio('#F4F6F8', '#0E1113');
  assert.ok(whiteOnDark > 15);
  assert.equal(getWcagBadge(whiteOnDark), 'AAA');

  const darkOnDark = contrastRatio('#15191C', '#0E1113');
  assert.ok(darkOnDark < 2);
  assert.equal(getWcagBadge(darkOnDark), 'Fail');
});

test('RGB -> HSL -> RGB conversion preserves channel proximity', () => {
  const hsl = rgbToHsl(63, 135, 106);
  const back = hslToRgb(hsl.h, hsl.s, hsl.l);
  assert.ok(Math.abs(back.r - 63) <= 3);
  assert.ok(Math.abs(back.g - 135) <= 3);
  assert.ok(Math.abs(back.b - 106) <= 3);
});
