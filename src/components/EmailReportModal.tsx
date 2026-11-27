import React, { useEffect, useState } from 'react';
import { Mail, X } from 'lucide-react';
import { StudentRecord } from '../types/rapot';
import { formatNumber, getLatestGarjasScore, getPredicate } from '../utils/calculations';

interface EmailReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentRecord | null;
  onRequestSend: (payload: { to: string; subject: string; note: string }) => void;
}

export const EmailReportModal: React.FC<EmailReportModalProps> = ({
  isOpen,
  onClose,
  student,
  onRequestSend,
}) => {
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (isOpen && student) {
      setToEmail(student.emailSiswa || '');
      setSubject(`Rapot Digital Akhir Semester Bintang Cendekia — ${student.nama}`);
      setNote(
        student.catatanPelatih ||
          'Terlampir laporan hasil evaluasi Kesamaptaan Jasmani (Garjas) dan Seleksi Kompetensi Dasar (SKD) semester ini.'
      );
    }
  }, [isOpen, student]);

  if (!isOpen || !student) return null;

  const latest = getLatestGarjasScore(student);
  const pred = latest ? getPredicate(latest.totalNilai) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toEmail.trim()) return;
    onRequestSend({
      to: toEmail.trim(),
      subject: subject.trim(),
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-blue-700" />
            <h3 id="email-modal-title" className="text-base font-bold text-slate-900">
              Kirim Rapot PDF via Gmail
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-slate-900">
              {student.nama} · {student.kategori} · {student.pleton}
            </p>
            <p className="font-mono tabular-nums">
              Garjas Terakhir: {latest ? formatNumber(latest.totalNilai, 2) : '-'} (
              {pred?.label || '-'}) · Total SKD: {student.akademik.totalSkd} · Status:{' '}
              {student.akademik.statusAkhir}
            </p>
            <p className="text-slate-500">Lampiran otomatis: File PDF Rapot Akhir Semester</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Tujuan (Siswa / Orang Tua)
            </label>
            <input
              type="email"
              required
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              placeholder="nama@gmail.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subjek Email
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pesan Tambahan Pelatih
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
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
              Lanjutkan Kirim Email
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
