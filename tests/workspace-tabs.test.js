const test = require('node:test');
const assert = require('node:assert/strict');

const { createLandscapeTab, createSystemTab, reorderTabs } = require('../dist/electron/shared');

test('reorderTabs moves a tab without changing the active tab id', () => {
  const tabs = [createLandscapeTab(), createSystemTab('sys-a'), createSystemTab('sys-b')];

  const result = reorderTabs(tabs, 'system:sys-a', 'system:sys-b', 'landscape');

  assert.deepEqual(result.tabs.map((tab) => tab.id), ['system:sys-b', 'landscape', 'system:sys-a']);
  assert.equal(result.activeTabId, 'system:sys-a');
});
