export type GenderCategory = 'PUTRA' | 'PUTRI';

export type MonthKey = string; // 'september' | 'oktober' | 'november' | 'desember' (2026) or 'YYYY-MM'

export type CoachRole = 'KEPALA_LEMBAGA' | 'PELATIH_JASMANI' | 'PELATIH_AKADEMIK' | 'PESERTA';

export interface GarjasScore {
  lari: number; // Baterai A
  pullUpOrChinning: number; // Pull Up (Putra) / Chinning (Putri)
  pushUp: number;
  sitUp: number;
  shuttleRun: number;
  bateraiA: number;
  bateraiB: number;
  totalNilai: number;
  ranking?: number;
  tanggalTes?: string; // ISO YYYY-MM-DD from trainer/admin calendar
}

export interface AcademicScore {
  twk: number; // Tes Wawasan Kebangsaan
  tiu: number; // Tes Intelegensia Umum
  tkp: number; // Tes Karakteristik Pribadi
  totalSkd: number; // (7) = TWK + TIU + TKP
  kesehatan: 'MS' | 'TMS'; // (8)
  psikotes: 'MS' | 'TMS'; // (9)
  wawancara: number; // (11)
  prestasi: number; // (12)
  statusAkhir: 'P/L' | 'P' | 'TL'; // (15)
}

export interface StudentRecord {
  id: string;
  nomorPeserta: string;
  nama: string;
  kategori: GenderCategory;
  targetProgram: 'TNI' | 'POLRI' | 'KEDINASAN';
  pleton: string;
  pelatihEmail: string;
  pelatihNama: string;
  emailSiswa: string;
  garjas: Partial<Record<MonthKey, GarjasScore>>;
  akademik: AcademicScore;
  catatanPelatih: string;
}

export interface UserAccount {
  id: string;
  username: string;
  nama: string;
  email: string;
  jabatan: string;
  role: CoachRole;
  pletonAssigned: string[];
  kategoriFokus: 'PUTRA' | 'PUTRI' | 'SEMUA';
  studentId?: string;
  isDemo?: boolean;
  createdAt?: string;
}

export interface CoachAccessRule {
  id: string;
  username?: string;
  email: string;
  nama: string;
  role: CoachRole;
  pletonAssigned: string[];
  kategoriFokus: 'PUTRA' | 'PUTRI' | 'SEMUA';
  jabatan?: string;
  sheetId?: string;
  sheetName?: string;
}

export interface BrandingSettings {
  institutionName: string;
  subtitle: string;
  address: string;
  headName: string;
  headTitle: string;
  logoDataUrl: string | null;
}

export interface GradingSettings {
  garjasPassingScore: number;
  bateraiAWeight: number; // percentage e.g. 50
  bateraiBWeight: number; // percentage e.g. 50
  skdMinTwk: number;
  skdMinTiu: number;
  skdMinTkp: number;
  seleksiWeights: {
    skd: number; // percentage e.g. 60
    garjas: number; // percentage e.g. 15
    wawancara: number; // percentage e.g. 15
    prestasi: number; // percentage e.g. 10
  };
  predicates: {
    bs: number; // >= 80
    b: number; // >= 65
    c: number; // >= 50
  };
}

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetSyncState {
  spreadsheetId: string | null;
  spreadsheetTitle: string | null;
  spreadsheetUrl: string | null;
  lastSyncedAt: string | null;
  pendingChanges: number;
  isSyncing: boolean;
  error: string | null;
}

export interface ConfirmDialogConfig {
  isOpen: boolean;
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  variant?: 'primary' | 'danger';
  onConfirm: () => Promise<void> | void;
}
