import { translate } from './i18n.js';

const english = {
  'Profil Saya': 'My Profile',
  'Kelola identitas dan informasi akademik Anda.': 'Manage your personal and academic information.',
  'Informasi pribadi': 'Personal information', 'Informasi akademik': 'Academic information',
  'Informasi pendukung': 'Additional information',
  'Kontak dan cerita singkat tentang diri Anda.': 'Contact details and a short introduction.',
  'Nama lengkap': 'Full name', 'Email': 'Email', 'NIM': 'Student ID',
  'Program studi': 'Study program', 'Fakultas': 'Faculty', 'Pilih fakultas': 'Choose a faculty', 'Pilih program studi': 'Choose a study program',
  'Nomor telepon': 'Phone number', 'Alamat': 'Address', 'Tentang saya': 'About me',
  'Belum diisi': 'Not provided', 'belum diisi': 'not provided', 'Mahasiswa': 'Student',
  'Program studi belum diisi': 'Study program not provided', 'Fakultas belum diisi': 'Faculty not provided',
  'Foto profil': 'Profile photo', 'Inisial nama mahasiswa': 'Student initials',
  'Ubah foto profil': 'Change profile photo', 'Pilih foto profil': 'Choose profile photo',
  'Hapus foto profil': 'Remove profile photo',
  'JPG, PNG, atau WebP. Maksimal 5 MB.': 'JPG, PNG, or WebP. Maximum 5 MB.',
  'Memproses foto...': 'Processing photo...', 'Memuat profil Anda...': 'Loading your profile...',
  'Edit Profil': 'Edit Profile', 'Simpan Perubahan': 'Save Changes', 'Batal': 'Cancel', 'Menyimpan...': 'Saving...',
  'Periksa informasi Anda sebelum menyimpan perubahan.': 'Review your information before saving changes.',
  'Pastikan informasi profil Anda selalu diperbarui.': 'Keep your profile information up to date.',
  'Profil belum disimpan. Periksa kembali kolom yang ditandai.': 'Profile not saved. Review the highlighted fields.',
  'Profil berhasil diperbarui.': 'Your profile has been updated.',
  'Nama harus terdiri dari 2–100 karakter.': 'Name must contain 2–100 characters.',
  'NIM harus terdiri dari 5–25 digit angka.': 'Student ID must contain 5–25 digits.',
  'Masukkan email yang valid.': 'Enter a valid email address.',
  'Masukkan nomor telepon yang valid.': 'Enter a valid phone number.',
  'Pilih foto JPG, PNG, atau WebP.': 'Choose a JPG, PNG, or WebP photo.',
  'Ukuran foto maksimal 5 MB.': 'The maximum photo size is 5 MB.',
  'Foto tidak dapat diproses. Pilih foto lain.': 'Unable to process this photo. Choose another photo.',
  'Foto tidak dapat dibaca.': 'Unable to read this photo.',
  'Profil tidak dapat dimuat. Silakan coba lagi.': 'Unable to load your profile. Please try again.',
  'Profil belum disimpan. Silakan coba lagi.': 'Profile not saved. Please try again.',
};

export function profileText(language, text) {
  if (language !== 'en' || !text) return text;
  const limit = /^Gunakan maksimal (\d+) karakter\.$/.exec(text);
  return english[text] || (limit ? `Use no more than ${limit[1]} characters.` : translate(language, text));
}
