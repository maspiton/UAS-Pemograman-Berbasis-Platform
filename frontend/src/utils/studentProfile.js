export const emptyProfile = { name: '', nim: '', email: '', studyProgram: '', faculty: '', phone: '', address: '', bio: '', photo: '' };

export function validateProfile(values) {
  const errors = {};
  if (values.name.trim().length < 2 || values.name.length > 100) errors.name = 'Nama harus terdiri dari 2–100 karakter.';
  if (!/^\d{5,25}$/.test(values.nim)) errors.nim = 'NIM harus terdiri dari 5–25 digit angka.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.email.length > 254) errors.email = 'Masukkan email yang valid.';
  for (const [field, limit] of Object.entries({ studyProgram: 120, faculty: 120, phone: 25, address: 300, bio: 500 })) {
    if (values[field].length > limit) errors[field] = `Gunakan maksimal ${limit} karakter.`;
  }
  if (values.phone && !/^[+\d\s()-]{6,25}$/.test(values.phone)) errors.phone = 'Masukkan nomor telepon yang valid.';
  return errors;
}

export async function prepareProfilePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Pilih foto JPG, PNG, atau WebP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran foto maksimal 5 MB.');
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    const side = Math.min(image.width, image.height);
    canvas.getContext('2d').drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 400, 400);
    const result = canvas.toDataURL('image/webp', .82);
    if (!result.startsWith('data:image/webp;') || result.length > 700000) throw new Error('Foto tidak dapat diproses. Pilih foto lain.');
    return result;
  } finally { image.close(); }
}
