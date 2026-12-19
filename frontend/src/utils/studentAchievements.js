export const achievementCategories = ['Akademik', 'Non-akademik', 'Penelitian', 'Kompetisi', 'Organisasi', 'Pelatihan', 'Pengabdian masyarakat'];
export const achievementLevels = ['Universitas', 'Regional', 'Nasional', 'Internasional'];

const achievementStatusLabels = {
  Pending: 'Menunggu verifikasi',
  Verified: 'Terverifikasi',
  Rejected: 'Ditolak',
};

export function achievementStatusLabel(status) {
  return achievementStatusLabels[status] || status;
}

export const emptyAchievement = {
  name: '', category: '', level: '', organizer: '', activityDate: '', award: '',
  description: '', certificate: null, photos: [],
};

export function achievementPayload(value = {}) {
  return Object.fromEntries(Object.keys(emptyAchievement).map((key) => [key, value[key] ?? emptyAchievement[key]]));
}

export function validateAchievement(value) {
  const errors = {};
  if ((value.name || '').trim().length < 3 || value.name.length > 180) errors.name = 'Nama prestasi harus 3–180 karakter.';
  if (!achievementCategories.includes(value.category)) errors.category = 'Pilih kategori.';
  if (!achievementLevels.includes(value.level)) errors.level = 'Pilih tingkat kompetisi.';
  if ((value.organizer || '').trim().length < 2 || value.organizer.length > 180) errors.organizer = 'Penyelenggara harus 2–180 karakter.';
  const date = new Date(`${value.activityDate}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.activityDate) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value.activityDate || value.activityDate < '1900-01-01' || value.activityDate > new Date().toISOString().slice(0, 10)) errors.activityDate = 'Masukkan tanggal kegiatan yang valid.';
  if (!(value.award || '').trim() || value.award.length > 120) errors.award = 'Penghargaan wajib diisi (maksimal 120 karakter).';
  if ((value.description || '').length > 3000) errors.description = 'Deskripsi maksimal 3000 karakter.';
  return errors;
}

export async function readAchievementFile(file, photo = false) {
  const allowed = photo ? ['image/jpeg', 'image/png', 'image/webp'] : ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) throw new Error('Format berkas tidak didukung.');
  if (!file.size || file.size > 2 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 2 MB.');
  if (file.name.length > 180 || /[\\/\x00-\x1f]/.test(file.name)) throw new Error('Nama berkas tidak valid.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Berkas tidak dapat dibaca.'));
    reader.onload = () => resolve({ name: file.name, type: file.type, data: String(reader.result).split(',')[1] });
    reader.readAsDataURL(file);
  });
}

export function achievementFileBlob(file) {
  if (!file || !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Unsupported attachment');
  const bytes = Uint8Array.from(atob(file.data), (character) => character.charCodeAt(0));
  if (!bytes.length) throw new Error('Empty attachment');
  return new Blob([bytes], { type: file.type });
}

export function downloadAchievementFile(file) {
  const url = URL.createObjectURL(achievementFileBlob(file));
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}

export function achievementPageNumbers(page, pages) {
  if (pages <= 1) return [1];
  const values = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  if (start > 2) values.push('…');
  for (let number = start; number <= end; number++) values.push(number);
  if (end < pages - 1) values.push('…');
  values.push(pages);
  return values;
}

export function formatAchievementDate(value, language, style = 'short') {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric', month: style === 'long' ? 'long' : 'short', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}
