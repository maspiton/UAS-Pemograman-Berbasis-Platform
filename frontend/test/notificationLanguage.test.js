import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationText, notificationMessage, notificationStatus } from '../src/utils/notificationLanguage.js';

test('notification controls and statuses support Indonesian and English', () => {
  assert.equal(notificationText('en', 'mark'), 'Mark All as Read');
  assert.equal(notificationText('id', 'unread'), 'Belum dibaca');
  assert.equal(notificationStatus('id', 'Verified'), 'Terverifikasi');
  assert.equal(notificationStatus('en', 'Pending'), 'Awaiting review');
});

test('notification summaries describe decisions without translating student content', () => {
  const item = { achievementName: 'Lomba Karya Ilmiah', category: 'verified', status: 'Verified' };
  assert.match(notificationMessage('en', item), /Lomba Karya Ilmiah/);
  assert.match(notificationMessage('en', item), /approved by the admin/);
  assert.match(notificationMessage('id', { ...item, category: 'rejected' }), /ditolak oleh admin/);
  assert.match(notificationMessage('en', { ...item, category: 'status', status: 'Pending' }), /Awaiting review/);
});
