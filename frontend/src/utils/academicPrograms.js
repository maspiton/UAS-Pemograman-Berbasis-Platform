export const FACULTY_PROGRAMS = {
  'Fakultas Sains dan Teknologi': [
    'Agribisnis', 'Matematika', 'Fisika', 'Kimia', 'Biologi',
    'Sistem Informasi', 'Teknik Informatika', 'Teknik Pertambangan',
    'Magister Agribisnis', 'Magister Teknologi Informasi',
  ],
};

export const FACULTY_ALIASES = { 'Sains dan Teknologi': 'Fakultas Sains dan Teknologi' };

export const ALL_PROGRAMS = [...new Set(Object.values(FACULTY_PROGRAMS).flat())];

export function mergePrograms(...values) {
  return [...new Set([...ALL_PROGRAMS, ...values.flat().filter(value => typeof value === 'string' && value.trim())])].sort((a, b) => a.localeCompare(b, 'id'));
}
export const normalizeFaculty = value => FACULTY_ALIASES[value] || value || '';
export const programsForFaculty = faculty => FACULTY_PROGRAMS[normalizeFaculty(faculty)] || [];
