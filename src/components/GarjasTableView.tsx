import React from 'react';
import { BarChart3, FileDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  BrandingSettings,
  GenderCategory,
  GradingSettings,
  MonthKey,
  StudentRecord,
} from '../types/rapot';
import {
  ALL_MONTH_NAMES,
  AVAILABLE_YEARS,
  computeMonthlyRankings,
  DEFAULT_BRANDING,
  DEFAULT_GRADING_SETTINGS,
  formatNumber,
  formatTanggalTes,
  getStudentPeriodMetas,
  parseMonthKey,
  toMonthKey,
} from '../utils/calculations';
import { InstitutionLogo } from './InstitutionLogo';
import { PerformanceCharts } from './PerformanceCharts';

interface GarjasTableViewProps {
  kategori: GenderCategory;
  students: StudentRecord[];
  allStudents: StudentRecord[];
  selectedStudent: StudentRecord | null;
  onSelectStudent: (s: StudentRecord) => void;
  branding?: BrandingSettings;
  gradingSettings?: GradingSettings;
  activeMonth: MonthKey;
  onChangeMonth: (m: MonthKey) => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  scopeFilter: 'MY_COHORT' | 'ALL';
  onChangeScope: (scope: 'MY_COHORT' | 'ALL') => void;
  myCount: number;
  allCount: number;
  canEditStudent: (s: StudentRecord) => boolean;
  onEditStudent: (s: StudentRecord) => void;
  onDeleteStudent: (s: StudentRecord) => void;
  onOpenReport: (s: StudentRecord) => void;
  onViewChart: (s: StudentRecord) => void;
  onAddStudent: () => void;
  onExportCategoryPdf: (categoryStudents: StudentRecord[], monthLabel: string) => void;
}

export const GarjasTableView: React.FC<GarjasTableViewProps> = ({
  kategori,
  students,
  allStudents,
  selectedStudent,
  onSelectStudent,
  branding = DEFAULT_BRANDING,
  gradingSettings = DEFAULT_GRADING_SETTINGS,
  activeMonth,
  onChangeMonth,
  searchQuery,
  onChangeSearch,
  scopeFilter,
  onChangeScope,
  myCount,
  allCount,
  canEditStudent,
  onEditStudent,
  onDeleteStudent,
  onOpenReport,
  onViewChart,
  onAddStudent,
  onExportCategoryPdf,
}) => {
  const monthObj = parseMonthKey(activeMonth);
  const periodTabs = (() => {
    const list = getStudentPeriodMetas(allStudents, true);
    if (!list.some((p) => p.key === activeMonth)) {
      list.push(monthObj);
      list.sort((a, b) => a.sortValue - b.sortValue);
    }
    return list;
  })();
  const rankings = computeMonthlyRankings(allStudents, activeMonth);

  const categoryStudents = students
    .filter((s) => s.kategori === kategori)
    .sort((a, b) => {
      const scoreA = a.garjas[activeMonth]?.totalNilai ?? -1;
      const scoreB = b.garjas[activeMonth]?.totalNilai ?? -1;
      return scoreB - scoreA;
    });

  const activeCategoryStudent =
    categoryStudents.find((s) => s.id === selectedStudent?.id) || categoryStudents[0] || null;

  const pullLabel = kategori === 'PUTRI' ? 'CHINNING' : 'PULL UP';

  return (
    <div className="space-y-5">
      {/* Official PDF-style Title Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <InstitutionLogo
            logoDataUrl={branding.logoDataUrl}
            institutionName={branding.institutionName}
            className="w-11 h-11 shrink-0"
          />
          <div>
            <p className="text-xs font-semibold text-blue-700">
              {branding.institutionName} · Kategori {kategori}
            </p>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              HASIL NILAI TES KESAMAPTAAN JASMANI BULAN {monthObj.label.toUpperCase()}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onExportCategoryPdf(categoryStudents, `${monthObj.label} (${kategori})`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Unduh PDF {kategori === 'PUTRA' ? 'Putra' : 'Putri'}
          </button>
          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Siswa
          </button>
        </div>
      </div>

      {/* Filter & Month Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder={`Cari siswa ${kategori.toLowerCase()}...`}
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-52 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih bulan tampilan tabel"
              value={monthObj.monthIndex}
              onChange={(e) => onChangeMonth(toMonthKey(monthObj.year, Number(e.target.value)))}
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {ALL_MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="Pilih tahun tampilan tabel"
              value={monthObj.year}
              onChange={(e) => onChangeMonth(toMonthKey(Number(e.target.value), monthObj.monthIndex))}
              className="px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {AVAILABLE_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
            {periodTabs.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => onChangeMonth(m.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeMonth === m.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>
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

      {/* Exact PDF-aligned Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white border-b border-slate-700">
                <th rowSpan={2} className="py-2.5 px-3 text-center font-semibold border-r border-slate-700 w-16">
                  RANKING
                </th>
                <th rowSpan={2} className="py-2.5 px-4 text-left font-semibold border-r border-slate-700">
                  NAMA
                </th>
                <th className="py-2 px-2.5 text-center font-semibold border-r border-slate-700">
                  LARI
                </th>
                <th className="py-2 px-2.5 text-center font-semibold border-r border-slate-700">
                  {pullLabel}
                </th>
                <th className="py-2 px-2.5 text-center font-semibold border-r border-slate-700">
                  PUSH UP
                </th>
                <th className="py-2 px-2.5 text-center font-semibold border-r border-slate-700">
                  SIT UP
                </th>
                <th className="py-2 px-2.5 text-center font-semibold border-r border-slate-700">
                  SHUTTLE RUN
                </th>
                <th rowSpan={2} className="py-2.5 px-3 text-right font-semibold border-r border-slate-700">
                  BATERAI A
                </th>
                <th rowSpan={2} className="py-2.5 px-3 text-right font-semibold border-r border-slate-700">
                  BATERAI B
                </th>
                <th rowSpan={2} className="py-2.5 px-3 text-right font-semibold border-r border-slate-700">
                  TOTAL NILAI
                </th>
                <th rowSpan={2} className="py-2.5 px-3 text-right font-semibold">
                  AKSI
                </th>
              </tr>
              <tr className="bg-slate-800 text-slate-300 text-[10px]">
                <th className="py-1 px-2 text-center border-r border-slate-700">NILAI</th>
                <th className="py-1 px-2 text-center border-r border-slate-700">NILAI</th>
                <th className="py-1 px-2 text-center border-r border-slate-700">NILAI</th>
                <th className="py-1 px-2 text-center border-r border-slate-700">NILAI</th>
                <th className="py-1 px-2 text-center border-r border-slate-700">NILAI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {categoryStudents.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-500">
                    Belum ada data siswa {kategori.toLowerCase()} pada filter saat ini.
                  </td>
                </tr>
              ) : (
                categoryStudents.map((s, idx) => {
                  const g = s.garjas[activeMonth];
                  const rank = rankings[s.id] || g?.ranking || idx + 1;
                  const editable = canEditStudent(s);
                  const isRowSelected = activeCategoryStudent?.id === s.id;

                  return (
                    <tr
                      key={s.id}
                      onClick={() => onSelectStudent(s)}
                      className={`cursor-pointer transition-colors ${
                        isRowSelected
                          ? 'bg-blue-50/70'
                          : idx % 2 === 1
                            ? 'bg-slate-50/70 hover:bg-blue-50/40'
                            : 'hover:bg-blue-50/40'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800 tabular-nums border-r border-slate-100">
                        {g ? rank : '-'}
                      </td>
                      <td className="py-2.5 px-4 border-r border-slate-100">
                        <p className="font-semibold text-slate-900">{s.nama}</p>
                        <p className="text-[11px] text-slate-500">
                          {s.pleton} · {s.pelatihNama}
                          {g ? ` · Tes: ${formatTanggalTes(g.tanggalTes, activeMonth)}` : ''}
                        </p>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-100">
                        {g ? formatNumber(g.lari, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-100">
                        {g ? formatNumber(g.pullUpOrChinning, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-100">
                        {g ? formatNumber(g.pushUp, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-100">
                        {g ? formatNumber(g.sitUp, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-100">
                        {g ? formatNumber(g.shuttleRun, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium border-r border-slate-100">
                        {g ? formatNumber(g.bateraiA, 2) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium border-r border-slate-100">
                        {g ? formatNumber(g.bateraiB, 2) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-blue-700 border-r border-slate-100">
                        {g ? formatNumber(g.totalNilai, 3) : '-'}
                      </td>
                      <td
                        className="py-2.5 px-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewChart(s)}
                            title="Buka di Dashboard Grafik"
                            className="p-1.5 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => onEditStudent(s)}
                            title={editable ? 'Edit nilai' : 'Terkunci: Di bawah pelatih lain'}
                            className="p-1.5 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenReport(s)}
                            title="Lihat Rapot PDF"
                            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => onDeleteStudent(s)}
                            title={editable ? 'Hapus siswa' : 'Terkunci'}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Student Performance Chart for this Category */}
      {categoryStudents.length > 0 && (
        <PerformanceCharts
          students={categoryStudents}
          selectedStudent={activeCategoryStudent}
          onSelectStudent={onSelectStudent}
          gradingSettings={gradingSettings}
          activeMonth={activeMonth}
          onSelectMonth={onChangeMonth}
        />
      )}
    </div>
  );
};
