import {
  BrandingSettings,
  GarjasScore,
  GradingSettings,
  MonthKey,
  StudentRecord,
} from '../types/rapot';

export const DEFAULT_BRANDING: BrandingSettings = {
  institutionName: 'Bintang Cendekia',
  subtitle: 'Bimbingan Belajar TNI · POLRI · Sekolah Kedinasan',
  address: 'Pusat Pembinaan Jasmani & Akademik Terpadu',
  headName: 'KRT. WIJANARKO YUDHA PRADANA, S.Psi., M.Pd.',
  headTitle: 'Kepala Lembaga Bintang Cendekia',
  logoDataUrl: null,
};

export const DEFAULT_GRADING_SETTINGS: GradingSettings = {
  garjasPassingScore: 65,
  bateraiAWeight: 50,
  bateraiBWeight: 50,
  skdMinTwk: 65,
  skdMinTiu: 80,
  skdMinTkp: 156,
  seleksiWeights: {
    skd: 60,
    garjas: 15,
    wawancara: 15,
    prestasi: 10,
  },
  predicates: {
    bs: 80,
    b: 65,
    c: 50,
  },
};

export const ALL_MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const ALL_MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export const AVAILABLE_YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

export interface PeriodMeta {
  key: MonthKey;
  label: string;
  shortLabel: string;
  yearLabel: string;
  year: number;
  monthIndex: number; // 0-indexed JS month
  defaultDate: string;
  sortValue: number;
}

const LEGACY_2026_MAP: Record<string, number> = {
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
};

export function toMonthKey(year: number, monthIndex: number): MonthKey {
  if (year === 2026) {
    if (monthIndex === 8) return 'september';
    if (monthIndex === 9) return 'oktober';
    if (monthIndex === 10) return 'november';
    if (monthIndex === 11) return 'desember';
  }
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function parseMonthKey(key: MonthKey): PeriodMeta {
  const lower = key.toLowerCase();
  let year = 2026;
  let monthIndex = 10;

  if (lower in LEGACY_2026_MAP) {
    year = 2026;
    monthIndex = LEGACY_2026_MAP[lower];
  } else {
    const match = /^(\d{4})-(\d{2})$/.exec(key);
    if (match) {
      year = Number(match[1]);
      monthIndex = Math.max(0, Math.min(11, Number(match[2]) - 1));
    }
  }

  const monthName = ALL_MONTH_NAMES[monthIndex] || 'November';
  const shortName = ALL_MONTH_SHORT[monthIndex] || 'Nov';
  const defaultDay = monthIndex === 8 ? 18 : monthIndex === 9 ? 16 : monthIndex === 10 ? 20 : 15;
  const defaultDate = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(defaultDay).padStart(2, '0')}`;

  return {
    key,
    label: `${monthName} ${year}`,
    shortLabel: `${shortName} ${String(year).slice(-2)}`,
    yearLabel: monthName,
    year,
    monthIndex,
    defaultDate,
    sortValue: year * 12 + monthIndex,
  };
}

export const MONTHS: PeriodMeta[] = [
  parseMonthKey('september'),
  parseMonthKey('oktober'),
  parseMonthKey('november'),
  parseMonthKey('desember'),
];

export function getStudentPeriodMetas(
  students: StudentRecord[],
  includeBaseFour = true
): PeriodMeta[] {
  const keys = new Set<MonthKey>();
  if (includeBaseFour) {
    MONTHS.forEach((m) => keys.add(m.key));
  }
  for (const s of students) {
    for (const k of Object.keys(s.garjas || {})) {
      if (s.garjas[k]) keys.add(k);
    }
  }
  return Array.from(keys)
    .map((k) => parseMonthKey(k))
    .sort((a, b) => a.sortValue - b.sortValue);
}

export function formatTanggalTes(isoDate?: string, fallbackMonthKey?: MonthKey): string {
  const target =
    isoDate || (fallbackMonthKey ? parseMonthKey(fallbackMonthKey).defaultDate : undefined);
  if (!target) return '-';
  const parts = target.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return target;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function roundScore(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function calculateGarjasScore(
  input: {
    lari: number;
    pullUpOrChinning: number;
    pushUp: number;
    sitUp: number;
    shuttleRun: number;
    ranking?: number;
    tanggalTes?: string;
  },
  settings: GradingSettings = DEFAULT_GRADING_SETTINGS
): GarjasScore {
  const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
  const lari = clamp(input.lari);
  const pullUpOrChinning = clamp(input.pullUpOrChinning);
  const pushUp = clamp(input.pushUp);
  const sitUp = clamp(input.sitUp);
  const shuttleRun = clamp(input.shuttleRun);

  const bateraiA = roundScore(lari);
  const bateraiB = roundScore((pullUpOrChinning + pushUp + sitUp + shuttleRun) / 4);
  const wA = settings.bateraiAWeight / 100;
  const wB = settings.bateraiBWeight / 100;
  const weightSum = wA + wB || 1;
  const totalNilai = roundScore((bateraiA * wA + bateraiB * wB) / weightSum);

  return {
    lari,
    pullUpOrChinning,
    pushUp,
    sitUp,
    shuttleRun,
    bateraiA,
    bateraiB,
    totalNilai,
    ranking: input.ranking,
    ...(input.tanggalTes ? { tanggalTes: input.tanggalTes } : {}),
  };
}

export function recalculateAllStudentsWithSettings(
  students: StudentRecord[],
  settings: GradingSettings
): StudentRecord[] {
  return students.map((s) => {
    const newGarjas: StudentRecord['garjas'] = {};
    for (const key of Object.keys(s.garjas || {})) {
      const g = s.garjas[key];
      if (g) {
        newGarjas[key] = calculateGarjasScore(
          {
            lari: g.lari,
            pullUpOrChinning: g.pullUpOrChinning,
            pushUp: g.pushUp,
            sitUp: g.sitUp,
            shuttleRun: g.shuttleRun,
            ranking: g.ranking,
            tanggalTes: g.tanggalTes,
          },
          settings
        );
      }
    }
    const sortedKeys = Object.keys(newGarjas).sort(
      (a, b) => parseMonthKey(a).sortValue - parseMonthKey(b).sortValue
    );
    const latestG = sortedKeys.length > 0 ? newGarjas[sortedKeys[sortedKeys.length - 1]] : undefined;
    const skdRes = calculateSkdStatus(
      s.akademik.twk,
      s.akademik.tiu,
      s.akademik.tkp,
      latestG?.totalNilai ?? 0,
      s.akademik.kesehatan,
      s.akademik.psikotes,
      settings
    );
    return {
      ...s,
      garjas: newGarjas,
      akademik: {
        ...s.akademik,
        totalSkd: skdRes.totalSkd,
        statusAkhir: skdRes.statusAkhir,
      },
    };
  });
}

export function getLatestGarjasMonth(student: StudentRecord): MonthKey {
  const sortedKeys = Object.keys(student.garjas || {})
    .filter((k) => Boolean(student.garjas[k]))
    .sort((a, b) => parseMonthKey(a).sortValue - parseMonthKey(b).sortValue);
  if (sortedKeys.length > 0) return sortedKeys[sortedKeys.length - 1];
  return 'november';
}

export function getLatestGarjasScore(student: StudentRecord): GarjasScore | null {
  const month = getLatestGarjasMonth(student);
  return student.garjas[month] ?? null;
}

export function getGarjasDelta(student: StudentRecord): number | null {
  const sortedKeys = Object.keys(student.garjas || {})
    .filter((k) => Boolean(student.garjas[k]))
    .sort((a, b) => parseMonthKey(a).sortValue - parseMonthKey(b).sortValue);
  if (sortedKeys.length === 0) return null;
  const first = student.garjas[sortedKeys[0]]?.totalNilai;
  const latest = student.garjas[sortedKeys[sortedKeys.length - 1]]?.totalNilai;
  if (first === undefined || latest === undefined) return null;
  if (sortedKeys.length === 1) return 0;
  return roundScore(latest - first);
}

export function getPredicate(
  score: number,
  settings: GradingSettings = DEFAULT_GRADING_SETTINGS
): {
  code: 'BS' | 'B' | 'C' | 'K';
  label: string;
  tone: 'emerald' | 'blue' | 'amber' | 'red';
} {
  if (score >= settings.predicates.bs) return { code: 'BS', label: 'Baik Sekali', tone: 'emerald' };
  if (score >= settings.predicates.b) return { code: 'B', label: 'Baik', tone: 'blue' };
  if (score >= settings.predicates.c) return { code: 'C', label: 'Cukup', tone: 'amber' };
  return { code: 'K', label: 'Perlu Pembinaan', tone: 'red' };
}

export function computeMonthlyRankings(
  students: StudentRecord[],
  month: MonthKey
): Record<string, number> {
  const ranks: Record<string, number> = {};
  for (const kategori of ['PUTRA', 'PUTRI'] as const) {
    const withScore = students
      .filter((s) => s.kategori === kategori && s.garjas[month])
      .sort((a, b) => (b.garjas[month]?.totalNilai ?? 0) - (a.garjas[month]?.totalNilai ?? 0));
    withScore.forEach((s, idx) => {
      ranks[s.id] = idx + 1;
    });
  }
  return ranks;
}

export function calculateSkdStatus(
  twk: number,
  tiu: number,
  tkp: number,
  garjasTotal: number,
  kesehatan: 'MS' | 'TMS',
  psikotes: 'MS' | 'TMS',
  settings: GradingSettings = DEFAULT_GRADING_SETTINGS
): { totalSkd: number; statusAkhir: 'P/L' | 'P' | 'TL' } {
  const totalSkd = twk + tiu + tkp;
  const passedSkd =
    twk >= settings.skdMinTwk && tiu >= settings.skdMinTiu && tkp >= settings.skdMinTkp;
  const passedPhysical =
    kesehatan === 'MS' && psikotes === 'MS' && garjasTotal >= settings.garjasPassingScore;
  if (passedSkd && passedPhysical) {
    return { totalSkd, statusAkhir: 'P/L' };
  }
  if (passedSkd) {
    return { totalSkd, statusAkhir: 'P' };
  }
  return { totalSkd, statusAkhir: 'TL' };
}

export function calculateSeleksiLanjutanMetrics(
  totalSkd: number,
  garjasScore: number,
  wawancara: number,
  prestasi: number,
  settings: GradingSettings = DEFAULT_GRADING_SETTINGS
): {
  bobotSkd: number;
  totalSeleksiLanjutan: number;
  totalAkhir: number;
} {
  const wSkd = settings.seleksiWeights.skd / 100;
  const wGarjas = settings.seleksiWeights.garjas / 100;
  const wWawancara = settings.seleksiWeights.wawancara / 100;
  const wPrestasi = settings.seleksiWeights.prestasi / 100;

  const bobotSkd = roundScore(wSkd * ((totalSkd * 100) / 550));
  const totalSeleksiLanjutan = roundScore(
    wGarjas * garjasScore + wWawancara * wawancara + wPrestasi * prestasi
  );
  const totalAkhir = roundScore(bobotSkd + totalSeleksiLanjutan);
  return { bobotSkd, totalSeleksiLanjutan, totalAkhir };
}

export function formatNumber(val: number | undefined | null, decimals = 2): string {
  if (val === undefined || val === null || Number.isNaN(val)) return '-';
  const fixed = Number(val.toFixed(decimals));
  return fixed.toString();
}
