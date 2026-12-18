export const activityCopy = {
  id: {
    remove: 'Hapus', removing: 'Menghapus...', cancel: 'Batal', removeTitle: 'Hapus aktivitas dari tampilan?', removeNote: 'Catatan ini tidak akan muncul lagi untuk admin. Bukti audit tetap tersimpan; akun dan data terkait tidak dihapus.', removed: 'Aktivitas berhasil dihapus dari tampilan.', removeError: 'Aktivitas gagal dihapus. Silakan coba lagi.',
    title: 'Riwayat Aktivitas', intro: 'Pantau tindakan pengguna dan keputusan admin dalam satu catatan audit.', language: 'Ubah bahasa', total: 'Total aktivitas', login: 'Aktivitas login', create: 'Penambahan data', changes: 'Perubahan & penghapusan', decisions: 'Verifikasi & penolakan', filter: 'Cari dan saring aktivitas', search: 'Cari pengguna, tindakan, atau data', type: 'Jenis aktivitas', user: 'Pengguna', start: 'Mulai tanggal', end: 'Sampai tanggal', all: 'Semua', apply: 'Terapkan filter', reset: 'Atur ulang', table: 'Catatan aktivitas', userCol: 'Pengguna', role: 'Peran', action: 'Aktivitas', detail: 'Detail tindakan', related: 'Data terkait', time: 'Waktu aktivitas', view: 'Lihat detail', actionsCol: 'Aksi', empty: 'Tidak ada aktivitas yang cocok.', loading: 'Memuat riwayat aktivitas...', error: 'Riwayat aktivitas tidak dapat dimuat.', retry: 'Coba lagi', close: 'Tutup', details: 'Detail aktivitas', before: 'Sebelum perubahan', after: 'Sesudah perubahan', noChange: 'Tidak ada ringkasan perubahan.', userId: 'ID pengguna', identifier: 'Identitas', closeDetail: 'Tutup detail', previous: 'Halaman sebelumnya', next: 'Halaman berikutnya', showing: 'Menampilkan', of: 'dari', page: 'Halaman', invalidDate: 'Tanggal akhir harus sama atau setelah tanggal mulai.', actions: { login: 'Login', create: 'Tambah data', update: 'Ubah data', delete: 'Hapus data', verify: 'Verifikasi prestasi', reject: 'Tolak prestasi' }, actionLabels: { achievementCreate: 'Tambah prestasi', accountCreate: 'Registrasi akun', activityCreate: 'Tambah kegiatan', organizationCreate: 'Tambah organisasi', dataCreate: 'Tambah data', profileUpdate: 'Ubah profil', achievementUpdate: 'Ubah prestasi', adminLogin: 'Login ke portal admin', studentLogin: 'Login ke portal mahasiswa', systemLogin: 'Login ke sistem', adminPortal: 'Portal admin', studentPortal: 'Portal mahasiswa' }, roles: { admin: 'Admin', mahasiswa: 'Mahasiswa' }, summary: 'Ringkasan', record: 'Catatan', affected: 'Prestasi terdampak', portalAccess: 'Akses portal', relatedRecord: 'Data terkait',
  },
  en: {
    remove: 'Delete', removing: 'Deleting...', cancel: 'Cancel', removeTitle: 'Remove activity from the list?', removeNote: 'This record will no longer appear for administrators. Audit evidence is retained; related accounts and data are not deleted.', removed: 'Activity removed from the list.', removeError: 'Activity could not be removed. Please try again.',
    title: 'Activity History', intro: 'Monitor user actions and admin decisions in one audit record.', language: 'Change language', total: 'Total activity', login: 'Login activity', create: 'Data additions', changes: 'Changes & deletions', decisions: 'Verification & rejection', filter: 'Search and filter activity', search: 'Search user, action, or data', type: 'Activity type', user: 'User', start: 'Start date', end: 'End date', all: 'All', apply: 'Apply filters', reset: 'Reset filters', table: 'Activity records', userCol: 'User', role: 'Role', action: 'Activity', detail: 'Action detail', related: 'Related data', time: 'Activity time', view: 'View detail', actionsCol: 'Actions', empty: 'No matching activity.', loading: 'Loading activity history...', error: 'Activity history could not be loaded.', retry: 'Try again', close: 'Close', details: 'Activity detail', before: 'Before change', after: 'After change', noChange: 'No change summary available.', userId: 'User ID', identifier: 'Identifier', closeDetail: 'Close detail', previous: 'Previous page', next: 'Next page', showing: 'Showing', of: 'of', page: 'Page', invalidDate: 'End date must be on or after start date.', actions: { login: 'Login', create: 'Add data', update: 'Change data', delete: 'Delete data', verify: 'Verify achievement', reject: 'Reject achievement' }, actionLabels: { achievementCreate: 'Add achievement', accountCreate: 'Register account', activityCreate: 'Add activity', organizationCreate: 'Add organization', dataCreate: 'Add data', profileUpdate: 'Change profile', achievementUpdate: 'Change achievement', adminLogin: 'Signed in to admin portal', studentLogin: 'Signed in to student portal', systemLogin: 'Signed in to system', adminPortal: 'Admin portal', studentPortal: 'Student portal' }, roles: { admin: 'Admin', mahasiswa: 'Student' }, summary: 'Summary', record: 'Record', affected: 'Affected achievement', portalAccess: 'Portal access', relatedRecord: 'Related record',
  },
};

export const activityActionKeys = ['login', 'create', 'update', 'delete', 'verify', 'reject'];

export const activityActionTone = action => ({
  login: 'slate',
  create: 'blue',
  update: 'blue',
  verify: 'green',
  delete: 'red',
  reject: 'red',
}[action] || 'slate');

const entityTypeText = item => String(item?.entityType ?? item?.entity_type ?? item?.targetType ?? item?.target_type ?? item?.module ?? '').toLowerCase();
const roleText = item => String(item?.userRole ?? item?.user_role ?? '').toLowerCase();

export function activityActionLabel(copy, action, entityName = '', item = {}) {
  if (action === 'login') {
    const role = roleText(item);
    if (role === 'admin') return copy.actionLabels.adminLogin;
    if (role === 'mahasiswa' || role === 'student') return copy.actionLabels.studentLogin;
    return copy.actionLabels.systemLogin;
  }
  const type = entityTypeText(item);
  const entity = String(entityName || '').toLowerCase();
  const context = type || entity;
  if (action === 'create') {
    if (context.includes('akun') || context.includes('account') || context.includes('registr') || context.includes('user')) return copy.actionLabels.accountCreate;
    if (context.includes('organisasi') || context.includes('organization')) return copy.actionLabels.organizationCreate;
    if (context.includes('kegiatan') || context.includes('activity') || context.includes('pelatihan') || context.includes('training') || context.includes('seminar')) return copy.actionLabels.activityCreate;
    if (context.includes('prestasi') || context.includes('achievement')) return copy.actionLabels.achievementCreate;
    return copy.actionLabels.dataCreate;
  }
  if (action === 'update' && context.includes('profil')) return copy.actionLabels.profileUpdate;
  if (action === 'update' && (context.includes('prestasi') || context.includes('achievement'))) return copy.actionLabels.achievementUpdate;
  return copy.actions[action] || action;
}

const achievementAction = item => ['create', 'update', 'delete', 'verify', 'reject'].includes(item.action)
  && (item.action === 'verify' || item.action === 'reject' || /prestasi|achievement/i.test(String(item.entityName || item.entityType || '')));

export function activityContextLabel(copy, item) {
  if (item.action === 'login') return copy.portalAccess;
  return achievementAction(item) ? copy.affected : copy.relatedRecord;
}

export function activityRelatedLabel(copy, item) {
  if (item.action === 'login') {
    const role = roleText(item);
    if (role === 'admin') return copy.actionLabels.adminPortal;
    if (role === 'mahasiswa' || role === 'student') return copy.actionLabels.studentPortal;
    return '—';
  }
  const data = item.afterData || item.beforeData || {};
  return data.name || data.achievementName || item.entityName || '—';
}
