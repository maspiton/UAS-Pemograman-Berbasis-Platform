import { test } from 'node:test';
import assert from 'node:assert/strict';
import { studentMenuGroups } from '../src/utils/studentNavigation.js';

test('student navigation contains the requested grouped menu in order', () => {
  assert.deepEqual(studentMenuGroups.map(group => group.label), ['Utama', 'Rekam Jejak', 'Portofolio', 'Akun']);
  assert.deepEqual(studentMenuGroups.flatMap(group => group.items.map(item => item.label)), [
    'Dashboard', 'Profil Saya', 'Prestasi Saya', 'Pengalaman Organisasi',
    'Pelatihan & Seminar', 'Portofolio Digital', 'Portofolio Favorit', 'Notifikasi', 'Pengaturan',
  ]);
});

test('student menu identifiers are unique and every item has an icon', () => {
  const items = studentMenuGroups.flatMap(group => group.items);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  assert.ok(items.every(item => item.icon));
  assert.equal(items[0].id, 'dashboard');
});
