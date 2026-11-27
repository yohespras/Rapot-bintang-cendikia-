import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GenderCategory, GradingSettings, MonthKey, StudentRecord } from '../types/rapot';
import {
  ALL_MONTH_NAMES,
  AVAILABLE_YEARS,
  calculateGarjasScore,
  calculateSkdStatus,
  DEFAULT_GRADING_SETTINGS,
  formatNumber,
  formatTanggalTes,
  getLatestGarjasScore,
  getStudentPeriodMetas,
  parseMonthKey,
  toMonthKey,
} from '../utils/calculations';

interface ScoreInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentRecord | null; // null means Add New Student
  defaultMonth: MonthKey;
  coachEmail: string;
  coachName: string;
  availablePletons: string[];
  gradingSettings?: GradingSettings;
  onSave: (updated: StudentRecord, isNew: boolean) => void;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export const ScoreInputModal: React.FC<ScoreInputModalProps> = ({
  isOpen,
  onClose,
  student,
  defaultMonth,
  coachEmail,
  coachName,
  availablePletons,
  gradingSettings = DEFAULT_GRADING_SETTINGS,
  onSave,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<MonthKey>(defaultMonth);
  const [tanggalTes, setTanggalTes] = useState<string>(parseMonthKey(defaultMonth).defaultDate);
  const [nama, setNama] = useState('');
  const [nomorPeserta, setNomorPeserta] = useState('');
  const [kategori, setKategori] = useState<GenderCategory>('PUTRA');
  const [targetProgram, setTargetProgram] = useState<'TNI' | 'POLRI' | 'KEDINASAN'>('KEDINASAN');
  const [pleton, setPleton] = useState(availablePletons[0] || 'Pleton Garuda (Putra)');
  const [emailSiswa, setEmailSiswa] = useState('');

  // Garjas inputs for selectedMonth
  const [lari, setLari] = useState(60);
  const [pullUpOrChinning, setPullUpOrChinning] = useState(60);
  const [pushUp, setPushUp] = useState(80);
  const [sitUp, setSitUp] = useState(80);
  const [shuttleRun, setShuttleRun] = useState(50);

  // Academic SKD inputs
  const [twk, setTwk] = useState(95);
  const [tiu, setTiu] = useState(105);
  const [tkp, setTkp] = useState(190);
  const [kesehatan, setKesehatan] = useState<'MS' | 'TMS'>('MS');
  const [psikotes, setPsikotes] = useState<'MS' | 'TMS'>('MS');
  const [wawancara, setWawancara] = useState(75);
  const [prestasi, setPrestasi] = useState(70);
  const [catatanPelatih, setCatatanPelatih] = useState('');

  const loadMonthScores = (s: StudentRecord | null, m: MonthKey, preserveDate?: string) => {
    const monthMeta = parseMonthKey(m);
    const g = s?.garjas[m];
    setTanggalTes(preserveDate || g?.tanggalTes || monthMeta.defaultDate);
    if (g) {
      setLari(g.lari);
      setPullUpOrChinning(g.pullUpOrChinning);
      setPushUp(g.pushUp);
      setSitUp(g.sitUp);
      setShuttleRun(g.shuttleRun);
    } else if (s) {
      const latest = getLatestGarjasScore(s);
      setLari(latest?.lari ?? 50);
      setPullUpOrChinning(latest?.pullUpOrChinning ?? 50);
      setPushUp(latest?.pushUp ?? 70);
      setSitUp(latest?.sitUp ?? 70);
      setShuttleRun(latest?.shuttleRun ?? 40);
    } else {
      setLari(60);
      setPullUpOrChinning(60);
      setPushUp(80);
      setSitUp(80);
      setShuttleRun(50);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setSelectedMonth(defaultMonth);
    if (student) {
      setNama(student.nama);
      setNomorPeserta(student.nomorPeserta);
      setKategori(student.kategori);
      setTargetProgram(student.targetProgram);
      setPleton(student.pleton);
      setEmailSiswa(student.emailSiswa);
      setTwk(student.akademik.twk);
      setTiu(student.akademik.tiu);
      setTkp(student.akademik.tkp);
      setKesehatan(student.akademik.kesehatan);
      setPsikotes(student.akademik.psikotes);
      setWawancara(student.akademik.wawancara);
      setPrestasi(student.akademik.prestasi);
      setCatatanPelatih(student.catatanPelatih);
      loadMonthScores(student, defaultMonth);
    } else {
      setNama('');
      setNomorPeserta(`2630095181${Math.floor(100000 + Math.random() * 899999)}`);
      setKategori('PUTRA');
      setTargetProgram('KEDINASAN');
      setPleton(availablePletons[0] || 'Pleton Garuda (Putra)');
      setEmailSiswa('');
      setTwk(95);
      setTiu(105);
      setTkp(190);
      setKesehatan('MS');
      setPsikotes('MS');
      setWawancara(75);
      setPrestasi(70);
      setCatatanPelatih('');
      loadMonthScores(null, defaultMonth);
    }
  }, [isOpen, student, defaultMonth]);

  if (!isOpen) return null;

  const handleMonthSwitch = (m: MonthKey, preserveDate?: string) => {
    setSelectedMonth(m);
    loadMonthScores(student, m, preserveDate);
  };

  const handleDateInputChange = (iso: string) => {
    setTanggalTes(iso);
    const parts = iso.split('-').map(Number);
    if (
      parts.length === 3 &&
      parts[0] >= AVAILABLE_YEARS[0] &&
      parts[0] <= AVAILABLE_YEARS[AVAILABLE_YEARS.length - 1] &&
      parts[1] >= 1 &&
      parts[1] <= 12
    ) {
      const nextKey = toMonthKey(parts[0], parts[1] - 1);
      if (nextKey !== selectedMonth) {
        handleMonthSwitch(nextKey, iso);
      }
    }
  };

  const monthMeta = parseMonthKey(selectedMonth);
  const minYear = AVAILABLE_YEARS[0];
  const maxYear = AVAILABLE_YEARS[AVAILABLE_YEARS.length - 1];
  const canStepPrev = monthMeta.year > minYear || monthMeta.monthIndex > 0;
  const canStepNext = monthMeta.year < maxYear || monthMeta.monthIndex < 11;

  const stepCalendarMonth = (delta: -1 | 1) => {
    let nextYear = monthMeta.year;
    let nextMonthIdx = monthMeta.monthIndex + delta;
    if (nextMonthIdx < 0) {
      nextMonthIdx = 11;
      nextYear -= 1;
    } else if (nextMonthIdx > 11) {
      nextMonthIdx = 0;
      nextYear += 1;
    }
    if (nextYear < minYear || nextYear > maxYear) return;
    handleMonthSwitch(toMonthKey(nextYear, nextMonthIdx));
  };

  const quickPeriodMetas = (() => {
    const list = getStudentPeriodMetas(student ? [student] : [], true);
    if (!list.some((p) => p.key === selectedMonth)) {
      list.push(monthMeta);
      list.sort((a, b) => a.sortValue - b.sortValue);
    }
    return list;
  })();

  const firstWeekday = (new Date(monthMeta.year, monthMeta.monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(monthMeta.year, monthMeta.monthIndex + 1, 0).getDate();
  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const liveGarjas = calculateGarjasScore(
    {
      lari,
      pullUpOrChinning,
      pushUp,
      sitUp,
      shuttleRun,
      ranking: student?.garjas[selectedMonth]?.ranking,
      tanggalTes,
    },
    gradingSettings
  );

  const liveSkd = calculateSkdStatus(
    twk,
    tiu,
    tkp,
    liveGarjas.totalNilai,
    kesehatan,
    psikotes,
    gradingSettings
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;

    const updatedRecord: StudentRecord = {
      id: student?.id || `bc-${Date.now().toString(36)}`,
      nomorPeserta: nomorPeserta.trim() || '-',
      nama: nama.trim(),
      kategori,
      targetProgram,
      pleton: pleton.trim() || 'Pleton Garuda (Putra)',
      pelatihEmail: student?.pelatihEmail || coachEmail,
      pelatihNama: student?.pelatihNama || coachName,
      emailSiswa: emailSiswa.trim(),
      garjas: {
        ...(student?.garjas || {}),
        [selectedMonth]: liveGarjas,
      },
      akademik: {
        twk,
        tiu,
        tkp,
        totalSkd: liveSkd.totalSkd,
        kesehatan,
        psikotes,
        wawancara,
        prestasi,
        statusAkhir: liveSkd.statusAkhir,
      },
      catatanPelatih: catatanPelatih.trim(),
    };

    onSave(updatedRecord, !student);
    onClose();
  };

  const pullLabel = kategori === 'PUTRI' ? 'Chinning' : 'Pull Up';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="score-modal-title"
    >
      <div className="w-full max-w-3xl rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 id="score-modal-title" className="text-base font-bold text-slate-900">
              {student ? `Input & Edit Nilai — ${student.nama}` : 'Tambah Siswa Bimbingan Baru'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Bobot aktif: Baterai A {gradingSettings.bateraiAWeight}% · Baterai B{' '}
              {gradingSettings.bateraiBWeight}% · Target Garjas ≥ {gradingSettings.garjasPassingScore}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto app-scrollbar">
          {/* Biodata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap Siswa
              </label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Sadewa M. A."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Peserta
              </label>
              <input
                type="text"
                value={nomorPeserta}
                onChange={(e) => setNomorPeserta(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as GenderCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="PUTRA">PUTRA (Pull Up)</option>
                <option value="PUTRI">PUTRI (Chinning)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Program & Pleton
              </label>
              <div className="flex gap-2">
                <select
                  value={targetProgram}
                  onChange={(e) => setTargetProgram(e.target.value as any)}
                  className="w-32 px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="KEDINASAN">KEDINASAN</option>
                  <option value="POLRI">POLRI</option>
                  <option value="TNI">TNI</option>
                </select>
                <input
                  type="text"
                  value={pleton}
                  onChange={(e) => setPleton(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Siswa / Orang Tua (untuk pengiriman rapot Gmail)
              </label>
              <input
                type="email"
                value={emailSiswa}
                onChange={(e) => setEmailSiswa(e.target.value)}
                placeholder="siswa@email.com"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Calendar & Garjas Monthly Section */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Kalender Pelaksanaan & Nilai Garjas
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih bulan, tahun, dan tanggal pelaksanaan tes untuk mencatat nilai siswa.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Pilih bulan input nilai"
                  value={monthMeta.monthIndex}
                  onChange={(e) =>
                    handleMonthSwitch(toMonthKey(monthMeta.year, Number(e.target.value)))
                  }
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {ALL_MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Pilih tahun input nilai"
                  value={monthMeta.year}
                  onChange={(e) =>
                    handleMonthSwitch(toMonthKey(Number(e.target.value), monthMeta.monthIndex))
                  }
                  className="px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {AVAILABLE_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {quickPeriodMetas.map((m) => {
                const hasData = Boolean(student?.garjas[m.key]);
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => handleMonthSwitch(m.key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      selectedMonth === m.key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{m.shortLabel}</span>
                    {hasData && <Check className="w-3 h-3 text-emerald-600" />}
                  </button>
                );
              })}
            </div>

            {/* Interactive Monthly Calendar + Inputs */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 5 cols: Interactive Calendar */}
              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    disabled={!canStepPrev}
                    onClick={() => stepCalendarMonth(-1)}
                    className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    aria-label="Bulan sebelumnya"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-blue-700" />
                    {monthMeta.label}
                  </span>
                  <button
                    type="button"
                    disabled={!canStepNext}
                    onClick={() => stepCalendarMonth(1)}
                    className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAYS.map((wd) => (
                    <span key={wd} className="text-[10px] font-semibold text-slate-500 py-1">
                      {wd}
                    </span>
                  ))}
                  {calendarCells.map((day, idx) => {
                    if (day === null) {
                      return <span key={`empty-${idx}`} className="h-7" />;
                    }
                    const iso = `${monthMeta.year}-${String(monthMeta.monthIndex + 1).padStart(
                      2,
                      '0'
                    )}-${String(day).padStart(2, '0')}`;
                    const isSelectedDate = tanggalTes === iso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setTanggalTes(iso)}
                        className={`h-7 rounded-md text-[11px] font-mono tabular-nums transition-colors ${
                          isSelectedDate
                            ? 'bg-blue-700 text-white font-bold'
                            : 'bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200/70'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                  <label htmlFor="modal-test-date" className="text-[11px] font-medium text-slate-600">
                    Tanggal Tes:
                  </label>
                  <input
                    id="modal-test-date"
                    type="date"
                    min={`${minYear}-01-01`}
                    max={`${maxYear}-12-31`}
                    value={tanggalTes}
                    onChange={(e) => handleDateInputChange(e.target.value)}
                    className="px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* Right 7 cols: Garjas Component Fields + Live Calculation */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Input Nilai {monthMeta.label}
                    </span>
                    <span className="font-mono tabular-nums text-blue-700 font-semibold">
                      {formatTanggalTes(tanggalTes, selectedMonth)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      { label: 'Lari (Bat. A)', val: lari, set: setLari },
                      { label: pullLabel, val: pullUpOrChinning, set: setPullUpOrChinning },
                      { label: 'Push Up', val: pushUp, set: setPushUp },
                      { label: 'Sit Up', val: sitUp, set: setSitUp },
                      { label: 'Shuttle Run', val: shuttleRun, set: setShuttleRun },
                    ].map((field) => (
                      <div key={field.label}>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {field.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          value={field.val}
                          onChange={(e) => field.set(Number(e.target.value))}
                          className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Calculation Strip */}
                <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <div>
                    <span className="text-slate-500">Baterai A</span>
                    <p className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {formatNumber(liveGarjas.bateraiA, 2)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Baterai B</span>
                    <p className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {formatNumber(liveGarjas.bateraiB, 2)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Nilai Garjas</span>
                    <p className="text-base font-bold font-mono tabular-nums text-blue-700">
                      {formatNumber(liveGarjas.totalNilai, 3)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Academic SKD Section */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                Seleksi Kompetensi Dasar (SKD) & Lanjutan
              </h4>
              <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                Total SKD: {liveSkd.totalSkd} · Status: {liveSkd.statusAkhir}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">TWK (0–150)</label>
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={twk}
                  onChange={(e) => setTwk(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">TIU (0–175)</label>
                <input
                  type="number"
                  min={0}
                  max={175}
                  value={tiu}
                  onChange={(e) => setTiu(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">TKP (0–225)</label>
                <input
                  type="number"
                  min={0}
                  max={225}
                  value={tkp}
                  onChange={(e) => setTkp(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Wawancara</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={wawancara}
                  onChange={(e) => setWawancara(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kesehatan</label>
                <select
                  value={kesehatan}
                  onChange={(e) => setKesehatan(e.target.value as 'MS' | 'TMS')}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="MS">MS (Memenuhi Syarat)</option>
                  <option value="TMS">TMS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Psikotes</label>
                <select
                  value={psikotes}
                  onChange={(e) => setPsikotes(e.target.value as 'MS' | 'TMS')}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="MS">MS (Memenuhi Syarat)</option>
                  <option value="TMS">TMS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Prestasi</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={prestasi}
                  onChange={(e) => setPrestasi(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan & Rekomendasi Pelatih
              </label>
              <textarea
                rows={2}
                value={catatanPelatih}
                onChange={(e) => setCatatanPelatih(e.target.value)}
                placeholder="Tuliskan evaluasi perkembangan fisik dan rekomendasi latihan siswa..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Simpan Perubahan Nilai
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
