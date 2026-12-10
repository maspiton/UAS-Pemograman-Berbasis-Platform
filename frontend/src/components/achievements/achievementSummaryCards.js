import { BadgeCheck, Clock3, Trophy, XCircle } from 'lucide-react';

export const achievementSummaryCards = [
  { key: 'total', label: 'Total prestasi', note: 'Seluruh pencapaian tercatat', tone: 'dark', Icon: Trophy },
  { key: 'verified', label: 'Terverifikasi', note: 'Prestasi yang telah disetujui', tone: 'lime', Icon: BadgeCheck },
  { key: 'pending', label: 'Menunggu verifikasi', note: 'Dalam proses pemeriksaan', tone: 'white', Icon: Clock3 },
  { key: 'rejected', label: 'Ditolak', note: 'Periksa alasan pada detail', tone: 'dark', Icon: XCircle },
];
