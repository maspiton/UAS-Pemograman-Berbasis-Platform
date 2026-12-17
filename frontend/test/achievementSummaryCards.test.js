import { test } from 'node:test';
import assert from 'node:assert/strict';
import { achievementSummaryCards } from '../src/components/achievements/achievementSummaryCards.js';
import { achievementText } from '../src/utils/achievementLanguage.js';

test('achievement overview has exactly four cards with the requested color distribution', () => {
  assert.deepEqual(achievementSummaryCards.map(({ key, tone }) => ({ key, tone })), [
    { key: 'total', tone: 'dark' },
    { key: 'verified', tone: 'lime' },
    { key: 'pending', tone: 'white' },
    { key: 'rejected', tone: 'dark' },
  ]);
});

test('all overview cards have icons and translated labels and notes', () => {
  for (const { label, note, Icon } of achievementSummaryCards) {
    assert.ok(Icon);
    assert.notEqual(achievementText('en', label), label);
    assert.notEqual(achievementText('en', note), note);
  }
});
