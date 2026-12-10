export const verificationStatuses = [
  { id: 'verified', label: 'Terverifikasi', description: 'Prestasi yang telah disetujui.', color: '#a3e635' },
  { id: 'pending', label: 'Menunggu verifikasi', description: 'Prestasi yang masih dalam peninjauan.', color: '#9ca3af' },
  { id: 'rejected', label: 'Ditolak', description: 'Prestasi yang perlu diperiksa kembali.', color: '#1f2937' },
];

// Summarize the authenticated student's records without modifying the source data.
export function summarizeDashboard({ achievements = [], organizations = [], trainings = [], activities = [] } = {}) {
  const organizationCount = Array.isArray(organizations) ? organizations.length : Number(organizations) || 0;
  const trainingCount = Array.isArray(trainings) ? trainings.length : Number(trainings) || 0;
  const statuses = { verified: 0, pending: 0, rejected: 0 };
  const years = new Map();
  const categories = new Map();
  for (const achievement of achievements) {
    const status = String(achievement.status || '').toLowerCase();
    if (Object.hasOwn(statuses, status)) statuses[status]++;
    const year = Number(achievement.year ?? achievement.activityDate?.slice(0, 4));
    if (Number.isInteger(year) && year > 0) years.set(year, (years.get(year) || 0) + 1);
    const category = achievement.category?.trim() || 'Tanpa kategori';
    categories.set(category, (categories.get(category) || 0) + 1);
  }
  return {
    total: achievements.length, ...statuses,
    organizations: organizationCount, trainings: trainingCount,
    years: [...years].sort(([a], [b]) => a - b).map(([label, value]) => ({ label: String(label), value })),
    categories: [...categories].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })),
    activities: [...activities].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
  };
}
