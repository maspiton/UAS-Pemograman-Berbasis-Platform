import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PROGRAMS, FACULTY_PROGRAMS, mergePrograms, normalizeFaculty, programsForFaculty } from '../src/utils/academicPrograms.js';

test('new profile with empty faculty has no programs until the faculty is explicitly selected', () => {
  const faculty = '';
  const studyProgram = '';
  assert.deepEqual(programsForFaculty(faculty), []);
  assert.equal(Object.keys(FACULTY_PROGRAMS).length, 1);
  const selectedFaculty = Object.keys(FACULTY_PROGRAMS)[0];
  assert.equal(normalizeFaculty(selectedFaculty), selectedFaculty);
  assert.deepEqual(programsForFaculty(selectedFaculty), ALL_PROGRAMS);
  assert.equal(studyProgram, '');
});

test('admin program filters share the complete deduplicated study program list', () => {
  assert.equal(ALL_PROGRAMS.length, 10);
  assert.equal(new Set(ALL_PROGRAMS).size, 10);
  assert.deepEqual(mergePrograms(['Sistem Informasi', 'Program lama']), [...new Set([...ALL_PROGRAMS, 'Program lama'])].sort((a, b) => a.localeCompare(b, 'id')));
});
