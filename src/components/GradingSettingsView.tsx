import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { GradingSettings } from '../types/rapot';
import { DEFAULT_GRADING_SETTINGS } from '../utils/calculations';

interface GradingSettingsViewProps {
  settings: GradingSettings;
  canEdit: boolean;
  onSaveSettings: (next: GradingSettings) => Promise<void>;
}

export const GradingSettingsView: React.FC<GradingSettingsViewProps> = ({
  settings,
  canEdit,
  onSaveSettings,
}) => {
  const [form, setForm] = useState<GradingSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setIsSaving(true);
    try {
      await onSaveSettings(form);
    } finally {
      setIsSaving(false);
    }
  };

  const totalSeleksiWeight =
    form.seleksiWeights.skd +
    form.seleksiWeights.garjas +
    form.seleksiWeights.wawancara +
    form.seleksiWeights.prestasi;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!canEdit && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Mode lihat saja. Hanya Kepala Lembaga atau Pembina Akademik yang dapat mengubah bobot dan ambang batas penilaian.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Garjas Weights & Passing Threshold */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              1. Bobot & Ambang Batas Garjas
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mengatur proporsi Baterai A (Lari) dan Baterai B (Pull Up/Chinning, Push Up, Sit Up, Shuttle Run) serta garis target pada grafik.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Lulus Garjas
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.garjasPassingScore}
                onChange={(e) =>
                  setForm({ ...form, garjasPassingScore: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bobot Baterai A (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.bateraiAWeight}
                onChange={(e) => {
                  const val = Math.min(100, Math.max(0, Number(e.target.value)));
                  setForm({ ...form, bateraiAWeight: val, bateraiBWeight: 100 - val });
                }}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bobot Baterai B (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.bateraiBWeight}
                onChange={(e) => {
                  const val = Math.min(100, Math.max(0, Number(e.target.value)));
                  setForm({ ...form, bateraiBWeight: val, bateraiAWeight: 100 - val });
                }}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* SKD Passing Grades */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              2. Ambang Batas Passing Grade SKD
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Nilai minimal TWK, TIU, dan TKP untuk menentukan status kelulusan P/L dan P.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minimal TWK
              </label>
              <input
                type="number"
                min={0}
                max={150}
                disabled={!canEdit}
                value={form.skdMinTwk}
                onChange={(e) => setForm({ ...form, skdMinTwk: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minimal TIU
              </label>
              <input
                type="number"
                min={0}
                max={175}
                disabled={!canEdit}
                value={form.skdMinTiu}
                onChange={(e) => setForm({ ...form, skdMinTiu: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minimal TKP
              </label>
              <input
                type="number"
                min={0}
                max={225}
                disabled={!canEdit}
                value={form.skdMinTkp}
                onChange={(e) => setForm({ ...form, skdMinTkp: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Seleksi Lanjutan Weights */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                3. Bobot Seleksi Kompetensi Lanjutan (%)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Standar Kedinasan: 60% SKD + 15% Garjas + 15% Wawancara + 10% Prestasi.
              </p>
            </div>
            <span
              className={`text-xs font-mono font-bold tabular-nums ${
                totalSeleksiWeight === 100 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              Total: {totalSeleksiWeight}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SKD (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.seleksiWeights.skd}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seleksiWeights: { ...form.seleksiWeights, skd: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Garjas (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.seleksiWeights.garjas}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seleksiWeights: { ...form.seleksiWeights, garjas: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Wawancara (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.seleksiWeights.wawancara}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seleksiWeights: { ...form.seleksiWeights, wawancara: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prestasi (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.seleksiWeights.prestasi}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seleksiWeights: { ...form.seleksiWeights, prestasi: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Predicates */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">4. Batas Predikat Nilai Rapot</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Rentang konversi nilai Garjas menjadi predikat pada rapot akhir semester.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-700 mb-1">
                Baik Sekali (≥)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.predicates.bs}
                onChange={(e) =>
                  setForm({
                    ...form,
                    predicates: { ...form.predicates, bs: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-700 mb-1">Baik (≥)</label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.predicates.b}
                onChange={(e) =>
                  setForm({
                    ...form,
                    predicates: { ...form.predicates, b: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-amber-700 mb-1">Cukup (≥)</label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                value={form.predicates.c}
                onChange={(e) =>
                  setForm({
                    ...form,
                    predicates: { ...form.predicates, c: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>
      </div>

      {canEdit && (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setForm(DEFAULT_GRADING_SETTINGS)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Kembalikan ke Standar Bintang Cendekia
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? 'Menyimpan & Menghitung Ulang...' : 'Simpan Pengaturan Nilai'}
          </button>
        </div>
      )}
    </form>
  );
};
