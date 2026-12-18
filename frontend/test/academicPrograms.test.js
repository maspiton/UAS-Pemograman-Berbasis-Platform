import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PROGRAMS, mergePrograms } from '../src/utils/academicPrograms.js';

test('admin program filters share the complete deduplicated study program list', () => {
  assert.equal(ALL_PROGRAMS.length, 10);
  assert.equal(new Set(ALL_PROGRAMS).size, 10);
  assert.deepEqual(mergePrograms(['Sistem Informasi', 'Program lama']), [...new Set([...ALL_PROGRAMS, 'Program lama'])].sort((a, b) => a.localeCompare(b, 'id')));
});
