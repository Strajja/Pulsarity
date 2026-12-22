import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isNodeSelectedMessage,
  isSyncInspectMessage,
  isTrustedIframeMessageEvent,
  isValidNodeId,
  isValidTagName,
  MAX_BREADCRUMB_ITEMS,
  MAX_NODE_ID_LENGTH,
  MSG_NODE_SELECTED,
  MSG_SYNC_INSPECT,
} from './postMessage';

test('isValidNodeId and isValidTagName enforce format and length limits', () => {
  assert.equal(isValidNodeId('n-section-12'), true);
  assert.equal(isValidNodeId('hero_cta:2'), true);
  assert.equal(isValidNodeId(''), false);
  assert.equal(isValidNodeId('', true), true);
  assert.equal(isValidNodeId('a'.repeat(MAX_NODE_ID_LENGTH + 1)), false);
  assert.equal(isValidNodeId('bad" onclick="alert(1)'), false);

  assert.equal(isValidTagName('div'), true);
  assert.equal(isValidTagName('custom-card'), true);
  assert.equal(isValidTagName('DIV'), false);
  assert.equal(isValidTagName('1bad'), false);
  assert.equal(isValidTagName('a'.repeat(40)), false);
});

test('isNodeSelectedMessage validates exact shape, tagName, and breadcrumb limits', () => {
  const valid = {
    type: MSG_NODE_SELECTED,
    nodeId: 'n-btn-4',
    tagName: 'button',
    breadcrumb: ['section.hero', 'div.actions', 'button'],
  };
  assert.equal(isNodeSelectedMessage(valid), true);

  assert.equal(isNodeSelectedMessage(null), false);
  assert.equal(isNodeSelectedMessage({ ...valid, type: 'OTHER' }), false);
  assert.equal(isNodeSelectedMessage({ ...valid, tagName: 'DIV' }), false);
  assert.equal(isNodeSelectedMessage({ ...valid, tagName: '' }), false);
  assert.equal(isNodeSelectedMessage({ ...valid, nodeId: 'x'.repeat(MAX_NODE_ID_LENGTH + 1) }), false);
  assert.equal(isNodeSelectedMessage({ ...valid, nodeId: 'bad selector]' }), false);
  assert.equal(isNodeSelectedMessage({ ...valid, breadcrumb: 'not-an-array' }), false);
  assert.equal(
    isNodeSelectedMessage({
      ...valid,
      breadcrumb: Array.from({ length: MAX_BREADCRUMB_ITEMS + 1 }, (_, i) => `div-${i}`),
    }),
    false
  );
  assert.equal(isNodeSelectedMessage({ ...valid, breadcrumb: ['x'.repeat(100)] }), false);
  // Rejects legacy `tag` field without `tagName`
  assert.equal(
    isNodeSelectedMessage({ type: MSG_NODE_SELECTED, nodeId: 'n-1', tag: 'div', breadcrumb: [] }),
    false
  );
});

test('isSyncInspectMessage validates inspect sync payload', () => {
  assert.equal(
    isSyncInspectMessage({ type: MSG_SYNC_INSPECT, inspectEnabled: true, selectedNodeId: 'n-div-1' }),
    true
  );
  assert.equal(
    isSyncInspectMessage({ type: MSG_SYNC_INSPECT, inspectEnabled: false, selectedNodeId: '' }),
    true
  );
  assert.equal(
    isSyncInspectMessage({ type: MSG_SYNC_INSPECT, inspectEnabled: 'yes', selectedNodeId: 'n-1' }),
    false
  );
  assert.equal(
    isSyncInspectMessage({ type: MSG_SYNC_INSPECT, inspectEnabled: true, selectedNodeId: 'bad"id' }),
    false
  );
});

test('isTrustedIframeMessageEvent enforces event.source and safe origin checks', () => {
  const iframeWin = { name: 'sandbox-iframe' };
  const otherWin = { name: 'attacker-window' };
  const parentOrigin = 'http://localhost:3000';
  const validData = {
    type: MSG_NODE_SELECTED,
    nodeId: 'n-h1-2',
    tagName: 'h1',
    breadcrumb: ['section', 'h1'],
  };

  // Trusted sandboxed srcdoc iframe sends origin === 'null'
  assert.equal(
    isTrustedIframeMessageEvent(
      { source: iframeWin, origin: 'null', data: validData },
      iframeWin,
      parentOrigin
    ),
    true
  );

  // Trusted same-origin frame
  assert.equal(
    isTrustedIframeMessageEvent(
      { source: iframeWin, origin: parentOrigin, data: validData },
      iframeWin,
      parentOrigin
    ),
    true
  );

  // Wrong source window rejected even with origin 'null'
  assert.equal(
    isTrustedIframeMessageEvent(
      { source: otherWin, origin: 'null', data: validData },
      iframeWin,
      parentOrigin
    ),
    false
  );

  // Missing iframe ref rejected
  assert.equal(
    isTrustedIframeMessageEvent(
      { source: iframeWin, origin: 'null', data: validData },
      null,
      parentOrigin
    ),
    false
  );

  // Foreign origin rejected even if source matches
  assert.equal(
    isTrustedIframeMessageEvent(
      { source: iframeWin, origin: 'https://evil.example', data: validData },
      iframeWin,
      parentOrigin
    ),
    false
  );
});
