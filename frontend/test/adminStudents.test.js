import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/pages/admin/AdminStudents.jsx', import.meta.url), 'utf8');

test('student initials stay centered despite the student name span styles', () => {
  const css = readFileSync(new URL('../src/pages/admin/admin-students.css', import.meta.url), 'utf8');
  const rule = css.match(/\.admin-student-name > \.admin-student-avatar-fallback\s*\{([^}]+)\}/)?.[1];
  assert.ok(rule);
  assert.match(rule, /display: grid/);
  assert.match(rule, /place-items: center/);
  assert.match(rule, /margin: 0/);
  assert.match(rule, /line-height: 1/);
});

test('admin students fetches registered data instead of defaulting to an empty prop', () => {
  assert.match(source, /students: suppliedStudents = null/);
  assert.match(source, /api\('admin\/students', null, 'GET'\)/);
  assert.match(source, /setRemoteStudents\(result\.students \?\? result\.items \?\? \[\]\)/);
  assert.match(source, /suppliedStudents \?\? remoteStudents \?\? emptyStudents/);
  assert.match(source, /return \(\) => \{ active = false; \}/);
});

test('student list distinguishes loading, failure, empty accounts and filtered results', () => {
  assert.match(source, /Memuat data mahasiswa/);
  assert.match(source, /Data mahasiswa gagal dimuat/);
  assert.match(source, /setRefresh\(value => value \+ 1\)/);
  assert.match(source, /Belum ada akun mahasiswa yang terdaftar/);
  assert.match(source, /Tidak ada hasil pencarian/);
  assert.match(source, /available \? summary\[card.key\] : null/);
  assert.match(source, /student.program \|\| '—'/);
  assert.doesNotMatch(source, /setelah terhubung ke sumber data/);
});
