import React from 'react';
import { BarChart3, FileDown, Pencil, Search } from 'lucide-react';
import { GradingSettings, StudentRecord } from '../types/rapot';
import {
  calculateSeleksiLanjutanMetrics,
  DEFAULT_GRADING_SETTINGS,
  formatNumber,
  getLatestGarjasScore,
} from '../utils/calculations';
import { PerformanceCharts } from './PerformanceCharts';

interface SkdAndSelectionViewProps {
  mode: 'skd' | 'seleksi';
  students: StudentRecord[];
  selectedStudent: StudentRecord | null;
  onSelectStudent: (s: StudentRecord) => void;
  gradingSettings?: GradingSettings;
  isParticipantView?: boolean;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  scopeFilter: 'MY_COHORT' | 'ALL';
  onChangeScope: (scope: 'MY_COHORT' | 'ALL') => void;
  myCount: number;
  allCount: number;
  canEditStudent: (s: StudentRecord) => boolean;
  onEditStudent: (s: StudentRecord) => void;
  onOpenReport: (s: StudentRecord) => void;
  onViewChart: (s: StudentRecord) => void;
}

export const SkdAndSelectionView: React.FC<SkdAndSelectionViewProps> = ({
  mode,
  students,
  selectedStudent,
  onSelectStudent,
  gradingSettings = DEFAULT_GRADING_SETTINGS,
  isParticipantView = false,
  searchQuery,
  onChangeSearch,
  scopeFilter,
  onChangeScope,
  myCount,
  allCount,
  canEditStudent,
  onEditStudent,
  onOpenReport,
  onViewChart,
}) => {
  const enriched = students
    .map((s) => {
      const garjas = getLatestGarjasScore(s)?.totalNilai ?? 0;
      const metrics = calculateSeleksiLanjutanMetrics(
        s.akademik.totalSkd,
        garjas,
        s.akademik.wawancara,
        s.akademik.prestasi,
        gradingSettings
      );
      return { student: s, garjas, ...metrics };
    })
    .sort((a, b) =>
      mode === 'skd'
        ? b.student.akademik.totalSkd - a.student.akademik.totalSkd
        : b.totalAkhir - a.totalAkhir
    );

  const lanjutanWeightTotal =
    gradingSettings.seleksiWeights.garjas +
    gradingSettings.seleksiWeights.wawancara +
    gradingSettings.seleksiWeights.prestasi;

  const activeEntry =
    enriched.find((item) => item.student.id === selectedStudent?.id) || enriched[0] || null;

  return (
    <div className="space-y-5">
      {/* Header matching Screenshot */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700">
            Seleksi Sekolah Kedinasan · TNI · POLRI Tahun Anggaran 2026
          </p>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
            {mode === 'skd'
              ? 'HASIL SELEKSI KOMPETENSI DASAR (TWK · TIU · TKP)'
              : 'HASIL SELEKSI KOMPETENSI LANJUTAN & KELULUSAN AKHIR'}
          </h2>
        </div>

        <div className="text-xs text-slate-600 font-mono tabular-nums">
          {mode === 'skd'
            ? `Passing Grade: TWK ≥ ${gradingSettings.skdMinTwk} · TIU ≥ ${gradingSettings.skdMinTiu} · TKP ≥ ${gradingSettings.skdMinTkp}`
            : `Bobot Akhir: ${gradingSettings.seleksiWeights.skd}% SKD + ${lanjutanWeightTotal}% Seleksi Lanjutan`}
        </div>
      </div>

      {/* Controls (hidden for single participant) */}
      {!isParticipantView && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Cari nama atau nomor peserta..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeScope('MY_COHORT')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scopeFilter === 'MY_COHORT'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bimbingan Saya ({myCount})
            </button>
            <button
              type="button"
              onClick={() => onChangeScope('ALL')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scopeFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Pleton ({allCount})
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {mode === 'skd' ? (
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-emerald-700 text-white">
                  <th className="py-2.5 px-3 text-center font-semibold border-r border-emerald-600">No</th>
                  <th className="py-2.5 px-3 text-left font-semibold border-r border-emerald-600">
                    Nomor Peserta
                  </th>
                  <th className="py-2.5 px-4 text-left font-semibold border-r border-emerald-600">
                    Nama
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold border-r border-emerald-600">TWK</th>
                  <th className="py-2.5 px-3 text-right font-semibold border-r border-emerald-600">TIU</th>
                  <th className="py-2.5 px-3 text-right font-semibold border-r border-emerald-600">TKP</th>
                  <th className="py-2.5 px-3 text-right font-semibold border-r border-emerald-600">
                    Total (4)+(5)+(6)
                  </th>
                  <th className="py-2.5 px-3 text-center font-semibold border-r border-emerald-600">
                    Passing Grade
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {enriched.map(({ student: s }, idx) => {
                  const pgPassed =
                    s.akademik.twk >= gradingSettings.skdMinTwk &&
                    s.akademik.tiu >= gradingSettings.skdMinTiu &&
                    s.akademik.tkp >= gradingSettings.skdMinTkp;
                  const editable = canEditStudent(s);
                  const isRowSelected = activeEntry?.student.id === s.id;

                  return (
                    <tr
                      key={s.id}
                      onClick={() => onSelectStudent(s)}
                      className={`cursor-pointer transition-colors ${
                        isRowSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-600">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                        {s.nomorPeserta}
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-slate-900">{s.nama}</p>
                        <p className="text-[11px] text-slate-500">
                          {s.targetProgram} · {s.pleton}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {s.akademik.twk}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {s.akademik.tiu}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {s.akademik.tkp}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {s.akademik.totalSkd}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-center font-semibold ${
                          pgPassed ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {pgPassed ? 'Memenuhi (P)' : 'Tidak Memenuhi'}
                      </td>
                      <td
                        className="py-2.5 px-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewChart(s)}
                            className="p-1.5 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50"
                            title="Buka di Dashboard Grafik"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                          </button>
                          {!isParticipantView && (
                            <button
                              type="button"
                              disabled={!editable}
                              onClick={() => onEditStudent(s)}
                              className="p-1.5 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-30"
                              title="Edit nilai SKD"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenReport(s)}
                            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                            title="Rapot PDF"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-emerald-700 text-white border-b border-emerald-600">
                  <th rowSpan={2} className="py-2.5 px-2.5 text-center font-semibold border-r border-emerald-600">
                    No
                  </th>
                  <th rowSpan={2} className="py-2.5 px-3 text-left font-semibold border-r border-emerald-600">
                    Nomor Peserta
                  </th>
                  <th rowSpan={2} className="py-2.5 px-3 text-left font-semibold border-r border-emerald-600">
                    Nama
                  </th>
                  <th colSpan={4} className="py-1.5 px-2 text-center font-semibold border-r border-emerald-600 border-b border-emerald-600">
                    Seleksi Kompetensi Dasar
                  </th>
                  <th colSpan={6} className="py-1.5 px-2 text-center font-semibold border-r border-emerald-600 border-b border-emerald-600">
                    Seleksi Lanjutan
                  </th>
                  <th rowSpan={2} className="py-2.5 px-3 text-right font-semibold border-r border-emerald-600">
                    Total Akhir
                  </th>
                  <th rowSpan={2} className="py-2.5 px-2.5 text-center font-semibold border-r border-emerald-600">
                    Status
                  </th>
                  <th rowSpan={2} className="py-2.5 px-2.5 text-right font-semibold">
                    Aksi
                  </th>
                </tr>
                <tr className="bg-emerald-800 text-emerald-50 text-[11px]">
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">TWK</th>
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">TIU</th>
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">TKP</th>
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">Total</th>
                  <th className="py-1.5 px-2 text-center border-r border-emerald-700">Kesehatan</th>
                  <th className="py-1.5 px-2 text-center border-r border-emerald-700">Psikotes</th>
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">Garjas</th>
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">Wawancara</th>
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">Prestasi</th>
                  <th className="py-1.5 px-2 text-right border-r border-emerald-700">Bobot Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {enriched.map(({ student: s, garjas, totalSeleksiLanjutan, totalAkhir }, idx) => {
                  const editable = canEditStudent(s);
                  const isRowSelected = activeEntry?.student.id === s.id;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => onSelectStudent(s)}
                      className={`cursor-pointer transition-colors ${
                        isRowSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-2.5 text-center font-mono tabular-nums text-slate-600">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                        {s.nomorPeserta}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {s.nama}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {s.akademik.twk}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {s.akademik.tiu}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {s.akademik.tkp}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums">
                        {s.akademik.totalSkd}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-semibold text-slate-800">
                        {s.akademik.kesehatan}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-semibold text-slate-800">
                        {s.akademik.psikotes}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatNumber(garjas, 3)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatNumber(s.akademik.wawancara, 3)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatNumber(s.akademik.prestasi, 0)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-slate-800">
                        {formatNumber(totalSeleksiLanjutan, 3)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700 tabular-nums">
                        {formatNumber(totalAkhir, 3)}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-center font-mono font-bold ${
                          s.akademik.statusAkhir === 'P/L'
                            ? 'text-emerald-700'
                            : s.akademik.statusAkhir === 'P'
                              ? 'text-blue-700'
                              : 'text-red-600'
                        }`}
                      >
                        {s.akademik.statusAkhir}
                      </td>
                      <td
                        className="py-2.5 px-2.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewChart(s)}
                            className="p-1.5 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50"
                            title="Buka di Dashboard Grafik"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                          </button>
                          {!isParticipantView && (
                            <button
                              type="button"
                              disabled={!editable}
                              onClick={() => onEditStudent(s)}
                              className="p-1.5 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-30"
                              title="Edit nilai seleksi"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenReport(s)}
                            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                            title="Buka Rapot PDF"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Student Academic & Physical Charts */}
      {activeEntry && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* SKD Breakdown vs Passing Grade */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Grafik Skor SKD — {activeEntry.student.nama}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Perbandingan capaian subtes terhadap ambang batas passing grade.
                  </p>
                </div>
                <span className="text-sm font-mono font-bold tabular-nums text-emerald-700">
                  {activeEntry.student.akademik.totalSkd} / 550
                </span>
              </div>

              <div className="space-y-3.5">
                {[
                  {
                    label: 'TWK (Wawasan Kebangsaan)',
                    val: activeEntry.student.akademik.twk,
                    max: 150,
                    min: gradingSettings.skdMinTwk,
                  },
                  {
                    label: 'TIU (Intelegensia Umum)',
                    val: activeEntry.student.akademik.tiu,
                    max: 175,
                    min: gradingSettings.skdMinTiu,
                  },
                  {
                    label: 'TKP (Karakteristik Pribadi)',
                    val: activeEntry.student.akademik.tkp,
                    max: 225,
                    min: gradingSettings.skdMinTkp,
                  },
                ].map((sub) => {
                  const pct = Math.min(100, (sub.val / sub.max) * 100);
                  const minPct = Math.min(100, (sub.min / sub.max) * 100);
                  const passed = sub.val >= sub.min;
                  return (
                    <div key={sub.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{sub.label}</span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            passed ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {sub.val} / {sub.max} (Min {sub.min})
                        </span>
                      </div>
                      <div className="relative h-3 w-full bg-slate-100 rounded-md overflow-hidden">
                        <div
                          className={`h-full rounded-md transition-all ${
                            passed ? 'bg-emerald-600' : 'bg-red-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        <div
                          className="absolute inset-y-0 w-0.5 bg-slate-900"
                          style={{ left: `${minPct}%` }}
                          title={`Ambang batas: ${sub.min}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Seleksi Lanjutan & Komposisi Nilai Akhir */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Grafik Komposisi Nilai Akhir
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Skor komponen dan kontribusi bobot pada kelulusan {activeEntry.student.targetProgram}.
                  </p>
                </div>
                <span className="text-sm font-mono font-bold tabular-nums text-blue-700">
                  {formatNumber(activeEntry.totalAkhir, 2)} ({activeEntry.student.akademik.statusAkhir})
                </span>
              </div>

              <div className="space-y-3.5">
                {[
                  {
                    label: `SKD (${gradingSettings.seleksiWeights.skd}%)`,
                    scorePct: (activeEntry.student.akademik.totalSkd / 550) * 100,
                    displayVal: `${activeEntry.student.akademik.totalSkd} pts`,
                    color: 'bg-blue-700',
                  },
                  {
                    label: `Kesamaptaan Garjas (${gradingSettings.seleksiWeights.garjas}%)`,
                    scorePct: activeEntry.garjas,
                    displayVal: formatNumber(activeEntry.garjas, 2),
                    color: 'bg-emerald-600',
                  },
                  {
                    label: `Wawancara (${gradingSettings.seleksiWeights.wawancara}%)`,
                    scorePct: activeEntry.student.akademik.wawancara,
                    displayVal: formatNumber(activeEntry.student.akademik.wawancara, 2),
                    color: 'bg-amber-600',
                  },
                  {
                    label: `Penilaian Prestasi (${gradingSettings.seleksiWeights.prestasi}%)`,
                    scorePct: activeEntry.student.akademik.prestasi,
                    displayVal: formatNumber(activeEntry.student.akademik.prestasi, 0),
                    color: 'bg-slate-700',
                  },
                ].map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {item.displayVal}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-md overflow-hidden">
                      <div
                        className={`h-full rounded-md ${item.color}`}
                        style={{ width: `${Math.min(100, Math.max(0, item.scorePct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <PerformanceCharts
            students={students}
            selectedStudent={activeEntry.student}
            onSelectStudent={onSelectStudent}
            gradingSettings={gradingSettings}
            hideStudentSelector={isParticipantView}
          />
        </div>
      )}
    </div>
  );
};
