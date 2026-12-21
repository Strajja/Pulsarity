import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHtml, ensureDataNodeIds } from './sanitize';

test('sanitizeHtml strips script tags and inline event handlers', () => {
  const dirty = `<div onclick="alert(1)" data-node-id="a1"><script>evil()</script><p>Hello</p></div>`;
  const clean = sanitizeHtml(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('Hello'), true);
});

test('ensureDataNodeIds assigns unique data-node-id attributes', () => {
  const input = `<section><h1>Title</h1><p>Body</p></section>`;
  const tagged = ensureDataNodeIds(input);
  assert.ok(tagged.includes('data-node-id="'));
  const matches = tagged.match(/data-node-id="[^"]+"/g) || [];
  assert.equal(matches.length, 3);
  assert.equal(new Set(matches).size, 3);
});
