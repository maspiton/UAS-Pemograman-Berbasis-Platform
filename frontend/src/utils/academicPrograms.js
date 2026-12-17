export const FACULTY_PROGRAMS = {
  'Fakultas Sains dan Teknologi': [
    'Agribisnis', 'Matematika', 'Fisika', 'Kimia', 'Biologi',
    'Sistem Informasi', 'Teknik Informatika', 'Teknik Pertambangan',
    'Magister Agribisnis', 'Magister Teknologi Informasi',
  ],
};

export const FACULTY_ALIASES = { 'Sains dan Teknologi': 'Fakultas Sains dan Teknologi' };
export const normalizeFaculty = value => FACULTY_ALIASES[value] || value || '';
export const programsForFaculty = faculty => FACULTY_PROGRAMS[normalizeFaculty(faculty)] || [];
