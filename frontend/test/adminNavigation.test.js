import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adminMenuGroups, adminText } from '../src/utils/adminNavigation.js';

test('admin navigation contains the requested grouped menu in order', () => {
  assert.deepEqual(adminMenuGroups.map(group => group.label), ['Utama', 'Manajemen Data', 'Laporan & Portofolio', 'Aktivitas & Akun']);
  assert.deepEqual(adminMenuGroups.flatMap(group => group.items.map(item => item.label)), [
    'Dashboard', 'Data Mahasiswa', 'Data Prestasi', 'Verifikasi Prestasi',
    'Data Organisasi', 'Data Pelatihan & Seminar', 'Statistik & Laporan',
    'Portofolio Favorit', 'Riwayat Aktivitas', 'Pengaturan',
  ]);
});

test('admin menu identifiers are unique and all labels support English', () => {
  const items = adminMenuGroups.flatMap(group => group.items);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  assert.ok(items.every(item => item.icon && item.en));
  assert.ok(adminMenuGroups.every(group => group.en));
  assert.equal(items[0].id, 'dashboard');
  assert.equal(adminText('id', 'Pengaturan', 'Settings'), 'Pengaturan');
  assert.equal(adminText('en', 'Pengaturan', 'Settings'), 'Settings');
});
