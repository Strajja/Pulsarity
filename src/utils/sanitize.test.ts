import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeHtml,
  ensureDataNodeIds,
  extractLocalNodeContext,
  isSafeAttributeUrl,
} from './sanitize';

test('sanitizeHtml strips script tags, iframes, and inline event handlers', () => {
  const dirty = `<div onclick="alert(1)" onmouseover='evil()' onfocus=boom() data-node-id="a1"><script>evil()</script><iframe srcdoc="<script>x()</script>"></iframe><p>Hello</p></div>`;
  const clean = sanitizeHtml(dirty);
  assert.equal(/<script/i.test(clean), false);
  assert.equal(/<iframe/i.test(clean), false);
  assert.equal(/\bon[a-z]+\s*=/i.test(clean), false);
  assert.equal(/srcdoc/i.test(clean), false);
  assert.equal(clean.includes('Hello'), true);
});

test('sanitizeHtml blocks javascript:, vbscript:, and executable data: URLs', () => {
  const dirty = [
    `<a href="javascript:alert(1)">js</a>`,
    `<a href="java&#x09;script:alert(2)">obf</a>`,
    `<a href="vbscript:msgbox(1)">vb</a>`,
    `<a href="data:text/html,<script>alert(3)</script>">data-html</a>`,
    `<img src="data:image/svg+xml,<svg onload=alert(4)></svg>" alt="bad-svg" />`,
    `<img src="data:image/png;base64,iVBORw0KGgo=" alt="safe-png" />`,
    `<img src="data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>')}" alt="safe-svg" />`,
    `<img src="data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(5)</script></svg>')}" alt="xss-svg" />`,
  ].join('');
  const clean = sanitizeHtml(dirty);

  assert.equal(/javascript:/i.test(clean), false);
  assert.equal(/vbscript:/i.test(clean), false);
  assert.equal(/data:text\/html/i.test(clean), false);
  assert.equal(/onload=/i.test(clean), false);
  assert.equal(/<script/i.test(clean), false);
  assert.equal(clean.includes('alt="safe-png"'), true);
  assert.equal(clean.includes('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(clean.includes('alt="safe-svg"'), true);
  assert.equal(clean.includes('data:image/svg+xml;utf8,'), true);
  // Only the safe SVG data URI should remain
  const svgDataMatches = clean.match(/data:image\/svg\+xml/gi) || [];
  assert.equal(svgDataMatches.length, 1);

  assert.equal(isSafeAttributeUrl('href', 'data:image/png;base64,AAAA', 'a'), false);
  assert.equal(isSafeAttributeUrl('src', 'https://example.com/pic.png', 'img'), true);
});

test('sanitizeHtml blocks unsafe SVG script and foreignObject elements', () => {
  const dirty = `<svg viewBox="0 0 100 100"><script>alert(1)</script><foreignObject width="50" height="50"><div>injected</div></foreignObject><circle cx="10" cy="10" r="5" /></svg>`;
  const clean = sanitizeHtml(dirty);
  assert.equal(/<script/i.test(clean), false);
  assert.equal(/foreignobject/i.test(clean), false);
  assert.equal(clean.includes('<circle'), true);
});

test('ensureDataNodeIds recursively assigns unique data-node-id attributes and deduplicates collisions', () => {
  const input = `<section data-node-id="dup"><div data-node-id="dup"><h1>Title</h1><p>Body</p><img src="a.png" alt="a" /></div></section>`;
  const tagged = ensureDataNodeIds(input);
  const matches = tagged.match(/data-node-id="([^"]+)"/g) || [];
  assert.equal(matches.length, 5);
  assert.equal(new Set(matches).size, 5);
  // Ensure self-closing img remains valid HTML (data-node-id placed before />)
  assert.equal(/\/\s+data-node-id=/.test(tagged), false);
});

test('extractLocalNodeContext returns only the selected block and lightweight parent context', () => {
  const page = [
    `<main class="layout-shell">`,
    `<header class="site-nav"><span data-node-id="logo-1">Pulsarity</span></header>`,
    `<section class="hero-band px-8" data-node-id="hero-1">`,
    `<div class="inner" data-node-id="inner-1">`,
    `<div class="nested" data-node-id="nested-1"><p data-node-id="copy-1">Hello world</p></div>`,
    `</div>`,
    `</section>`,
    `<footer class="site-footer" data-node-id="foot-1">Footer</footer>`,
    `</main>`,
  ].join('');

  const ctx = extractLocalNodeContext(page, 'inner-1');
  assert.ok(ctx);
  assert.equal(ctx.nodeId, 'inner-1');
  assert.equal(ctx.tagName, 'div');
  assert.equal(ctx.parentTag, 'section');
  assert.equal(ctx.parentClassName, 'hero-band px-8');
  assert.equal(ctx.outerHtml.includes('data-node-id="nested-1"'), true);
  assert.equal(ctx.outerHtml.includes('data-node-id="copy-1"'), true);
  // Must NOT leak sibling/unrelated page sections
  assert.equal(ctx.outerHtml.includes('site-nav'), false);
  assert.equal(ctx.outerHtml.includes('site-footer'), false);

  assert.equal(extractLocalNodeContext(page, 'does-not-exist'), null);
});
