import React from 'react';
import { FileDown, HardDriveUpload, Mail } from 'lucide-react';
import { BrandingSettings, GradingSettings, StudentRecord } from '../types/rapot';
import {
  formatNumber,
  getGarjasDelta,
  getLatestGarjasScore,
  getPredicate,
  getStudentPeriodMetas,
} from '../utils/calculations';
import { InstitutionLogo } from './InstitutionLogo';

interface ReportCardPreviewProps {
  students: StudentRecord[];
  selectedStudent: StudentRecord | null;
  branding: BrandingSettings;
  gradingSettings: GradingSettings;
  isParticipantView?: boolean;
  onSelectStudent: (student: StudentRecord) => void;
  onDownloadPdf: (student: StudentRecord) => void;
  onSavePdfToDrive: (student: StudentRecord) => void;
  onOpenEmailModal: (student: StudentRecord) => void;
}

export const ReportCardPreview: React.FC<ReportCardPreviewProps> = ({
  students,
  selectedStudent,
  branding,
  gradingSettings,
  isParticipantView = false,
  onSelectStudent,
  onDownloadPdf,
  onSavePdfToDrive,
  onOpenEmailModal,
}) => {
  const student = selectedStudent || students[0] || null;

  if (!student) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <p className="text-sm font-medium text-slate-700">
          Belum ada siswa dalam daftar bimbingan Anda.
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Tambahkan siswa atau hubungkan Google Sheet untuk melihat rapot akhir semester.
        </p>
      </div>
    );
  }

  const latest = getLatestGarjasScore(student);
  const delta = getGarjasDelta(student);
  const pred = latest ? getPredicate(latest.totalNilai, gradingSettings) : null;
  const pullLabel = student.kategori === 'PUTRI' ? 'Chinning' : 'Pull Up';

  const periodMetas = getStudentPeriodMetas([student], true);
  const activeMonths = periodMetas.filter((m) => Boolean(student.garjas[m.key]));
  const chartW = 540;
  const chartH = 150;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 26;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const toY = (v: number) => padT + innerH - (Math.min(100, Math.max(0, v)) / 100) * innerH;

  const points = activeMonths.map((m, idx) => {
    const g = student.garjas[m.key]!;
    const x =
      activeMonths.length > 1
        ? padL + (idx / (activeMonths.length - 1)) * innerW
        : padL + innerW / 2;
    return {
      label: m.shortLabel,
      x,
      total: g.totalNilai,
      y: toY(g.totalNilai),
      batB: g.bateraiB,
      yB: toY(g.bateraiB),
    };
  });

  const dateStr = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        {isParticipantView ? (
          <div>
            <p className="text-xs font-medium text-slate-500">Rapot Resmi Peserta</p>
            <p className="text-sm font-bold text-slate-900">
              {student.nama} · <span className="font-mono text-slate-600">{student.nomorPeserta}</span>
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <label htmlFor="rapot-student-select" className="text-xs font-semibold text-slate-700">
              Siswa Bimbingan:
            </label>
            <select
              id="rapot-student-select"
              value={student.id}
              onChange={(e) => {
                const found = students.find((s) => s.id === e.target.value);
                if (found) onSelectStudent(found);
              }}
              className="text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama} — {s.pleton}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {!isParticipantView && (
            <>
              <button
                type="button"
                onClick={() => onOpenEmailModal(student)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                Kirim via Gmail
              </button>
              <button
                type="button"
                onClick={() => onSavePdfToDrive(student)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <HardDriveUpload className="w-3.5 h-3.5" />
                Simpan ke Drive
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onDownloadPdf(student)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Unduh PDF Rapot
          </button>
        </div>
      </div>

      {/* Official Document Sheet Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 max-w-4xl mx-auto">
        {/* Letterhead */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b-2 border-slate-900">
          <InstitutionLogo
            logoDataUrl={branding.logoDataUrl}
            institutionName={branding.institutionName}
            className="w-14 h-14 shrink-0"
          />
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-blue-700 tracking-wide">
              {branding.subtitle}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight uppercase">
              {branding.institutionName}
            </h2>
            <p className="text-xs text-slate-600">
              Laporan Hasil Evaluasi Akhir Semester — Kesamaptaan Jasmani & Seleksi Kompetensi
            </p>
          </div>
        </div>

        {/* Student Biodata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 py-5 border-b border-slate-200 text-xs">
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Nama Peserta Didik</span>
            <span className="font-bold text-slate-900">{student.nama}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Program Target</span>
            <span className="font-semibold text-slate-900">{student.targetProgram}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Nomor Peserta</span>
            <span className="font-mono tabular-nums text-slate-800">{student.nomorPeserta}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Pelatih Pembina</span>
            <span className="font-semibold text-slate-900">{student.pelatihNama}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Kategori / Pleton</span>
            <span className="text-slate-800">
              {student.kategori} · {student.pleton}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Predikat Akhir Garjas</span>
            <span
              className={`font-semibold ${
                pred?.tone === 'emerald'
                  ? 'text-emerald-700'
                  : pred?.tone === 'blue'
                    ? 'text-blue-700'
                    : pred?.tone === 'amber'
                      ? 'text-amber-700'
                      : 'text-red-700'
              }`}
            >
              {pred ? `${pred.label} (${formatNumber(latest?.totalNilai, 2)})` : '-'}
            </span>
          </div>
        </div>

        {/* Section A: Garjas Table */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              A. Rekapitulasi Nilai Kesamaptaan Jasmani (Garjas)
            </h3>
            {delta !== null && (
              <span
                className={`text-xs font-mono font-semibold tabular-nums ${
                  delta >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                Tren: {delta >= 0 ? '+' : ''}
                {formatNumber(delta, 2)} poin
              </span>
            )}
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="py-2.5 px-3 text-left font-semibold">Periode</th>
                  <th className="py-2.5 px-2.5 text-right font-semibold">Lari</th>
                  <th className="py-2.5 px-2.5 text-right font-semibold">{pullLabel}</th>
                  <th className="py-2.5 px-2.5 text-right font-semibold">Push Up</th>
                  <th className="py-2.5 px-2.5 text-right font-semibold">Sit Up</th>
                  <th className="py-2.5 px-2.5 text-right font-semibold">Shuttle</th>
                  <th className="py-2.5 px-2.5 text-right font-semibold">Bat. A</th>
                  <th className="py-2.5 px-2.5 text-right font-semibold">Bat. B</th>
                  <th className="py-2.5 px-3 text-right font-semibold">Total Nilai</th>
                  <th className="py-2.5 px-3 text-right font-semibold">Rank</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {periodMetas.map((m) => {
                  const g = student.garjas[m.key];
                  return (
                    <tr key={m.key} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-medium text-slate-900">{m.label}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {g ? formatNumber(g.lari, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {g ? formatNumber(g.pullUpOrChinning, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {g ? formatNumber(g.pushUp, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {g ? formatNumber(g.sitUp, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {g ? formatNumber(g.shuttleRun, 0) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {g ? formatNumber(g.bateraiA, 2) : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {g ? formatNumber(g.bateraiB, 2) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700 tabular-nums">
                        {g ? formatNumber(g.totalNilai, 3) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {g?.ranking ? `#${g.ranking}` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section B: Embedded SVG Progression Chart */}
        <div className="mt-6 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">
            B. Grafik Perkembangan Performa Garjas
          </h3>
          <div className="border border-slate-200 bg-slate-50/70 rounded-lg p-3">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto max-h-44">
              {[0, 25, 50, 75, 100].map((v) => (
                <g key={v}>
                  <line
                    x1={padL}
                    y1={toY(v)}
                    x2={chartW - padR}
                    y2={toY(v)}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 6}
                    y={toY(v) + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[9px] font-mono tabular-nums"
                  >
                    {v}
                  </text>
                </g>
              ))}
              <line
                x1={padL}
                y1={toY(gradingSettings.garjasPassingScore)}
                x2={chartW - padR}
                y2={toY(gradingSettings.garjasPassingScore)}
                stroke="#16A34A"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              {points.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="1.5"
                    points={points.map((p) => `${p.x},${p.yB}`).join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#1D4ED8"
                    strokeWidth="2.2"
                    points={points.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                </>
              )}
              {points.map((p) => (
                <g key={p.label}>
                  <circle cx={p.x} cy={p.y} r="4" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
                  <text
                    x={p.x}
                    y={p.y - 8}
                    textAnchor="middle"
                    className="fill-slate-900 text-[10px] font-mono font-bold tabular-nums"
                  >
                    {formatNumber(p.total, 2)}
                  </text>
                  <text
                    x={p.x}
                    y={chartH - 6}
                    textAnchor="middle"
                    className="fill-slate-600 text-[10px] font-medium"
                  >
                    {p.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Section C: SKD & Seleksi Lanjutan */}
        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            C. Hasil Seleksi Kompetensi Dasar (SKD) & Seleksi Lanjutan
          </h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="py-2 px-3 text-right font-semibold">TWK</th>
                  <th className="py-2 px-3 text-right font-semibold">TIU</th>
                  <th className="py-2 px-3 text-right font-semibold">TKP</th>
                  <th className="py-2 px-3 text-right font-semibold">Total SKD</th>
                  <th className="py-2 px-3 text-center font-semibold">Kesehatan</th>
                  <th className="py-2 px-3 text-center font-semibold">Psikotes</th>
                  <th className="py-2 px-3 text-right font-semibold">Wawancara</th>
                  <th className="py-2 px-3 text-right font-semibold">Prestasi</th>
                  <th className="py-2 px-3 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{student.akademik.twk}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{student.akademik.tiu}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{student.akademik.tkp}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                    {student.akademik.totalSkd}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-800">
                    {student.akademik.kesehatan}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-800">
                    {student.akademik.psikotes}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatNumber(student.akademik.wawancara, 2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatNumber(student.akademik.prestasi, 1)}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-center font-mono font-bold ${
                      student.akademik.statusAkhir === 'P/L'
                        ? 'text-emerald-700'
                        : student.akademik.statusAkhir === 'P'
                          ? 'text-blue-700'
                          : 'text-red-600'
                    }`}
                  >
                    {student.akademik.statusAkhir}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Section D: Coach Remarks */}
        <div className="mt-6 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">D. Catatan & Rekomendasi Pembina</h3>
          <div className="p-4 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed bg-slate-50/40">
            {student.catatanPelatih || 'Terus tingkatkan kedisiplinan latihan jasmani dan tryout SKD.'}
          </div>
        </div>

        {/* Signature Block */}
        <div className="mt-10 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs text-slate-800">
          <div>
            <p className="text-slate-500">Mengetahui,</p>
            <p className="font-medium">Pelatih Pembina</p>
            <div className="h-14" />
            <p className="font-bold text-slate-900">{student.pelatihNama}</p>
            <p className="text-slate-500 font-mono text-[11px]">{student.pelatihEmail}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-slate-500">Dikeluarkan pada {dateStr}</p>
            <p className="font-medium">{branding.headTitle}</p>
            <div className="h-14" />
            <p className="font-bold text-slate-900 underline underline-offset-4">
              {branding.headName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
