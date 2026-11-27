import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GradingSettings, MonthKey, StudentRecord } from '../types/rapot';
import {
  DEFAULT_GRADING_SETTINGS,
  formatNumber,
  formatTanggalTes,
  getGarjasDelta,
  getLatestGarjasScore,
  getPredicate,
  getStudentPeriodMetas,
  parseMonthKey,
} from '../utils/calculations';

interface PerformanceChartsProps {
  students: StudentRecord[];
  selectedStudent: StudentRecord | null;
  onSelectStudent: (student: StudentRecord) => void;
  gradingSettings?: GradingSettings;
  activeMonth?: MonthKey;
  onSelectMonth?: (m: MonthKey) => void;
  hideStudentSelector?: boolean;
}

export const PerformanceCharts: React.FC<PerformanceChartsProps> = ({
  students,
  selectedStudent,
  onSelectStudent,
  gradingSettings = DEFAULT_GRADING_SETTINGS,
  activeMonth,
  onSelectMonth,
  hideStudentSelector = false,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<MonthKey | null>(null);
  const [chartMode, setChartMode] = useState<'student' | 'cohort'>('student');
  const isSingleStudentCohort = students.length <= 1;

  const activeTarget = selectedStudent || students[0] || null;
  const activeIdx = activeTarget ? students.findIndex((s) => s.id === activeTarget.id) : -1;

  const handlePrevStudent = () => {
    if (students.length === 0) return;
    const nextIdx = activeIdx <= 0 ? students.length - 1 : activeIdx - 1;
    onSelectStudent(students[nextIdx]);
    setChartMode('student');
  };

  const handleNextStudent = () => {
    if (students.length === 0) return;
    const nextIdx = activeIdx >= students.length - 1 ? 0 : activeIdx + 1;
    onSelectStudent(students[nextIdx]);
    setChartMode('student');
  };

  const periodMetas = useMemo(() => {
    return getStudentPeriodMetas(students, true);
  }, [students]);

  const monthlyStats = useMemo(() => {
    return periodMetas.map((m) => {
      const entries = students.map((s) => s.garjas[m.key]).filter(Boolean);
      const count = entries.length;
      if (count === 0) {
        return {
          key: m.key,
          label: m.shortLabel,
          fullLabel: m.label,
          count: 0,
          avgTotal: null as number | null,
          avgA: null as number | null,
          avgB: null as number | null,
        };
      }
      const sumTotal = entries.reduce((acc, g) => acc + g!.totalNilai, 0);
      const sumA = entries.reduce((acc, g) => acc + g!.bateraiA, 0);
      const sumB = entries.reduce((acc, g) => acc + g!.bateraiB, 0);
      return {
        key: m.key,
        label: m.shortLabel,
        fullLabel: m.label,
        count,
        avgTotal: sumTotal / count,
        avgA: sumA / count,
        avgB: sumB / count,
      };
    });
  }, [students, periodMetas]);

  const componentBreakdown = useMemo(() => {
    const latestEntries = students
      .map((s) => getLatestGarjasScore(s))
      .filter((g): g is NonNullable<typeof g> => Boolean(g));
    const count = latestEntries.length || 1;

    const avg = {
      lari: latestEntries.reduce((a, g) => a + g.lari, 0) / count,
      pull: latestEntries.reduce((a, g) => a + g.pullUpOrChinning, 0) / count,
      push: latestEntries.reduce((a, g) => a + g.pushUp, 0) / count,
      sit: latestEntries.reduce((a, g) => a + g.sitUp, 0) / count,
      shuttle: latestEntries.reduce((a, g) => a + g.shuttleRun, 0) / count,
    };

    const monthSpecificScore = activeMonth ? activeTarget?.garjas[activeMonth] ?? null : null;
    const stScore = monthSpecificScore || (activeTarget ? getLatestGarjasScore(activeTarget) : null);
    const refVal = gradingSettings.garjasPassingScore;

    return [
      {
        key: 'lari',
        label: 'Lari',
        fullLabel: 'Lari 12 Menit (Bat. A)',
        cohort: isSingleStudentCohort ? refVal : avg.lari,
        student: stScore?.lari ?? 0,
      },
      {
        key: 'pull',
        label: activeTarget?.kategori === 'PUTRI' ? 'Chinning' : 'Pull Up',
        fullLabel: activeTarget?.kategori === 'PUTRI' ? 'Chinning' : 'Pull Up / Chinning',
        cohort: isSingleStudentCohort ? refVal : avg.pull,
        student: stScore?.pullUpOrChinning ?? 0,
      },
      {
        key: 'push',
        label: 'Push Up',
        fullLabel: 'Push Up',
        cohort: isSingleStudentCohort ? refVal : avg.push,
        student: stScore?.pushUp ?? 0,
      },
      {
        key: 'sit',
        label: 'Sit Up',
        fullLabel: 'Sit Up',
        cohort: isSingleStudentCohort ? refVal : avg.sit,
        student: stScore?.sitUp ?? 0,
      },
      {
        key: 'shuttle',
        label: 'Shuttle',
        fullLabel: 'Shuttle Run',
        cohort: isSingleStudentCohort ? refVal : avg.shuttle,
        student: stScore?.shuttleRun ?? 0,
      },
    ];
  }, [students, activeTarget, activeMonth, isSingleStudentCohort, gradingSettings.garjasPassingScore]);

  // SVG Trend Chart Geometry
  const svgW = 560;
  const svgH = 235;
  const padL = 40;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;

  const seriesData = monthlyStats.map((ms, idx) => {
    const stGarjas = activeTarget?.garjas[ms.key] ?? null;
    const primaryVal =
      chartMode === 'student' && activeTarget ? stGarjas?.totalNilai ?? null : ms.avgTotal;
    const batA = chartMode === 'student' && activeTarget ? stGarjas?.bateraiA ?? null : ms.avgA;
    const batB = chartMode === 'student' && activeTarget ? stGarjas?.bateraiB ?? null : ms.avgB;
    const x =
      monthlyStats.length > 1
        ? padL + (idx / (monthlyStats.length - 1)) * innerW
        : padL + innerW / 2;
    return {
      ...ms,
      x,
      primaryVal,
      batA,
      batB,
    };
  });

  const toY = (val: number) => padT + innerH - (Math.min(100, Math.max(0, val)) / 100) * innerH;
  const buildPolyline = (points: { x: number; y: number | null }[]) =>
    points
      .filter((p): p is { x: number; y: number } => p.y !== null)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');

  const primaryPoints = seriesData.map((d) => ({
    x: d.x,
    y: d.primaryVal !== null ? toY(d.primaryVal) : null,
  }));
  const batAPoints = seriesData.map((d) => ({
    x: d.x,
    y: d.batA !== null ? toY(d.batA) : null,
  }));
  const batBPoints = seriesData.map((d) => ({
    x: d.x,
    y: d.batB !== null ? toY(d.batB) : null,
  }));

  const validPrimary = primaryPoints.filter((p): p is { x: number; y: number } => p.y !== null);
  const areaPath =
    validPrimary.length > 1
      ? `M ${validPrimary[0].x},${padT + innerH} ` +
        validPrimary.map((p) => `L ${p.x},${p.y}`).join(' ') +
        ` L ${validPrimary[validPrimary.length - 1].x},${padT + innerH} Z`
      : '';

  const activeHover =
    seriesData.find((d) => d.key === (hoveredMonth || activeMonth)) ||
    [...seriesData].reverse().find((d) => d.primaryVal !== null) ||
    seriesData[0];

  const activeMonthMeta = activeMonth ? parseMonthKey(activeMonth) : null;
  const activeMonthScore = activeMonth && activeTarget ? activeTarget.garjas[activeMonth] ?? null : null;

  const passingTarget = gradingSettings.garjasPassingScore;

  // Radar Chart Geometry (5 axes)
  const rCx = 120;
  const rCy = 112;
  const rMax = 76;
  const getRadarPoint = (index: number, value: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5;
    const radius = (Math.min(100, Math.max(0, value)) / 100) * rMax;
    return {
      x: rCx + radius * Math.cos(angle),
      y: rCy + radius * Math.sin(angle),
      labelX: rCx + (rMax + 22) * Math.cos(angle),
      labelY: rCy + (rMax + 18) * Math.sin(angle),
    };
  };

  const studentRadarPolygon = componentBreakdown
    .map((c, idx) => {
      const pt = getRadarPoint(idx, c.student);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const cohortRadarPolygon = componentBreakdown
    .map((c, idx) => {
      const pt = getRadarPoint(idx, c.cohort);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const latestActiveScore = activeTarget ? getLatestGarjasScore(activeTarget) : null;
  const activeDelta = activeTarget ? getGarjasDelta(activeTarget) : null;
  const activePred = latestActiveScore
    ? getPredicate(latestActiveScore.totalNilai, gradingSettings)
    : null;

  return (
    <div className="space-y-6">
      {/* Dedicated Per-Student Selector Bar */}
      {students.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          {hideStudentSelector || isSingleStudentCohort ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Grafik Progres:</span>
              <span className="font-bold text-slate-900">{activeTarget?.nama}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600">{activeTarget?.pleton}</span>
              {activeMonthMeta && activeMonthScore && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600 font-mono tabular-nums">
                    Tes: {formatTanggalTes(activeMonthScore.tanggalTes, activeMonthMeta.key)}
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">Grafik Siswa:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevStudent}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  title="Siswa sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <select
                  aria-label="Pilih siswa untuk grafik"
                  value={activeTarget?.id || ''}
                  onChange={(e) => {
                    const found = students.find((s) => s.id === e.target.value);
                    if (found) {
                      onSelectStudent(found);
                      setChartMode('student');
                    }
                  }}
                  className="text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 min-w-[220px] focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.kategori} · {s.pleton})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleNextStudent}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  title="Siswa berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeTarget && (
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <span className="text-slate-600 font-sans">
                Predikat:{' '}
                <strong
                  className={
                    activePred?.tone === 'emerald'
                      ? 'text-emerald-700'
                      : activePred?.tone === 'blue'
                        ? 'text-blue-700'
                        : activePred?.tone === 'amber'
                          ? 'text-amber-700'
                          : 'text-red-600'
                  }
                >
                  {activePred?.label || '-'}
                </strong>
              </span>
              <span className="text-blue-700 font-bold">
                Garjas: {latestActiveScore ? formatNumber(latestActiveScore.totalNilai, 2) : '-'}
              </span>
              {activeDelta !== null && (
                <span className={activeDelta >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                  Tren: {activeDelta >= 0 ? '+' : ''}
                  {formatNumber(activeDelta, 2)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 cols: Monthly Garjas Trend */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Grafik Tren Perkembangan Nilai Garjas
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {chartMode === 'student' && activeTarget
                  ? `Progres bulanan ${activeTarget.nama} (${activeTarget.kategori})`
                  : `Rata-rata ${students.length} siswa bimbingan (${
                      monthlyStats[0]?.label || 'Sep 26'
                    } – ${monthlyStats[monthlyStats.length - 1]?.label || 'Des 26'})`}
              </p>
            </div>

            {!isSingleStudentCohort && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChartMode('student')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    chartMode === 'student'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Grafik Siswa
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('cohort')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    chartMode === 'cohort'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Rata-rata Kelas
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-3.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-lg mb-3 text-xs">
            <span className="font-semibold text-slate-800">{activeHover.fullLabel}</span>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <span className="text-blue-700 font-semibold">
                Total: {activeHover.primaryVal !== null ? formatNumber(activeHover.primaryVal, 2) : '-'}
              </span>
              <span className="text-amber-700">
                Bat. A: {activeHover.batA !== null ? formatNumber(activeHover.batA, 2) : '-'}
              </span>
              <span className="text-emerald-700">
                Bat. B: {activeHover.batB !== null ? formatNumber(activeHover.batB, 2) : '-'}
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto min-w-[420px]"
              role="img"
              aria-label="Grafik tren nilai kesamaptaan jasmani"
            >
              <defs>
                <linearGradient id="garjasAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 25, 50, 75, 100].map((val) => {
                const y = toY(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono tabular-nums"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              <line
                x1={padL}
                y1={toY(passingTarget)}
                x2={svgW - padR}
                y2={toY(passingTarget)}
                stroke="#16A34A"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={svgW - padR}
                y={toY(passingTarget) - 5}
                textAnchor="end"
                className="fill-emerald-700 text-[9px] font-medium"
              >
                Target Lulus ({passingTarget})
              </text>

              {areaPath && <path d={areaPath} fill="url(#garjasAreaGrad)" />}

              <polyline
                fill="none"
                stroke="#D97706"
                strokeWidth="1.75"
                strokeDasharray="3 3"
                points={buildPolyline(batAPoints)}
              />

              <polyline
                fill="none"
                stroke="#16A34A"
                strokeWidth="1.75"
                points={buildPolyline(batBPoints)}
              />

              <polyline
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={buildPolyline(primaryPoints)}
              />

              {seriesData.map((d) => {
                const py = d.primaryVal !== null ? toY(d.primaryVal) : null;
                const isHovered = activeHover.key === d.key;
                return (
                  <g
                    key={d.key}
                    onMouseEnter={() => setHoveredMonth(d.key)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onClick={() => onSelectMonth?.(d.key)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <line
                        x1={d.x}
                        y1={padT}
                        x2={d.x}
                        y2={padT + innerH}
                        stroke="#CBD5E1"
                        strokeWidth="1"
                      />
                    )}
                    {d.batA !== null && <circle cx={d.x} cy={toY(d.batA)} r={3} fill="#D97706" />}
                    {d.batB !== null && <circle cx={d.x} cy={toY(d.batB)} r={3} fill="#16A34A" />}
                    {py !== null && (
                      <>
                        <circle
                          cx={d.x}
                          cy={py}
                          r={isHovered ? 5.5 : 4.5}
                          fill="#1D4ED8"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text
                          x={d.x}
                          y={py - 10}
                          textAnchor="middle"
                          className="fill-slate-900 text-[10px] font-mono font-semibold tabular-nums"
                        >
                          {formatNumber(d.primaryVal, 1)}
                        </text>
                      </>
                    )}
                    <text
                      x={d.x}
                      y={svgH - 10}
                      textAnchor="middle"
                      className={`text-[11px] font-medium ${
                        isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                      }`}
                    >
                      {d.label}
                    </text>
                    <rect
                      x={d.x - 45}
                      y={padT}
                      width={90}
                      height={innerH + padB}
                      fill="transparent"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-700 inline-block" /> Total Nilai Garjas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Baterai B
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" />{' '}
              Baterai A (Lari)
            </span>
          </div>
        </div>

        {/* Right 5 cols: Radar Spider Chart + Component Bars */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Grafik Radar 5 Komponen Siswa
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeTarget
                ? `Profil fisik ${activeTarget.nama}${
                    activeMonthMeta && activeMonthScore ? ` (${activeMonthMeta.label})` : ''
                  } dibanding ${
                    isSingleStudentCohort
                      ? `target lulus (${gradingSettings.garjasPassingScore})`
                      : 'rata-rata kelas'
                  }`
                : 'Profil komponen tes terakhir'}
            </p>

            {/* Pentagon Spider Chart */}
            <div className="mt-2 flex justify-center">
              <svg viewBox="0 0 240 220" className="w-56 h-52">
                {[25, 50, 75, 100].map((level) => {
                  const ringPts = [0, 1, 2, 3, 4]
                    .map((idx) => {
                      const pt = getRadarPoint(idx, level);
                      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={level}
                      points={ringPts}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                  );
                })}
                {[0, 1, 2, 3, 4].map((idx) => {
                  const pt = getRadarPoint(idx, 100);
                  return (
                    <g key={idx}>
                      <line
                        x1={rCx}
                        y1={rCy}
                        x2={pt.x}
                        y2={pt.y}
                        stroke="#E2E8F0"
                        strokeWidth="1"
                      />
                      <text
                        x={pt.labelX}
                        y={pt.labelY + 3}
                        textAnchor="middle"
                        className="fill-slate-600 text-[9px] font-semibold"
                      >
                        {componentBreakdown[idx].label}
                      </text>
                    </g>
                  );
                })}
                {/* Cohort Radar */}
                <polygon
                  points={cohortRadarPolygon}
                  fill="#94A3B8"
                  fillOpacity="0.16"
                  stroke="#64748B"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                />
                {/* Student Radar */}
                <polygon
                  points={studentRadarPolygon}
                  fill="#1D4ED8"
                  fillOpacity="0.22"
                  stroke="#1D4ED8"
                  strokeWidth="2"
                />
              </svg>
            </div>

            <div className="mt-2 space-y-2.5">
              {componentBreakdown.map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.fullLabel}</span>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="font-semibold text-blue-700">
                        {formatNumber(item.student, 0)}
                      </span>
                      <span className="text-slate-400">
                        {isSingleStudentCohort ? 'Target' : 'Kelas'}: {formatNumber(item.cohort, 1)}
                      </span>
                    </div>
                  </div>
                  <div className="relative h-2 w-full bg-slate-100 rounded-md overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-slate-300 rounded-md"
                      style={{ width: `${Math.min(100, item.cohort)}%` }}
                    />
                    <div
                      className="relative h-full bg-blue-700/90 rounded-md"
                      style={{ width: `${Math.min(100, item.student)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-blue-700 rounded-sm inline-block" />{' '}
              {isSingleStudentCohort ? 'Nilai Saya' : 'Siswa Terpilih'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-slate-400 rounded-sm inline-block" />{' '}
              {isSingleStudentCohort ? `Target (${gradingSettings.garjasPassingScore})` : 'Rata-rata Kelas'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
