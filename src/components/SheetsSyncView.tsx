import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { CoachAccessRule, SheetSyncState, StudentRecord } from '../types/rapot';

interface SheetsSyncViewProps {
  hasGoogleToken: boolean;
  googleEmail: string | null;
  sheetState: SheetSyncState;
  students: StudentRecord[];
  coaches: CoachAccessRule[];
  onConnectGoogle: () => void;
  onOpenPicker: () => void;
  onCreateNewSheet: () => void;
  onPullSheet: () => void;
  onPushSheet: () => void;
}

export const SheetsSyncView: React.FC<SheetsSyncViewProps> = ({
  hasGoogleToken,
  googleEmail,
  sheetState,
  students,
  coaches,
  onConnectGoogle,
  onOpenPicker,
  onCreateNewSheet,
  onPullSheet,
  onPushSheet,
}) => {
  const garjasEntriesCount = students.reduce(
    (acc, s) => acc + Object.keys(s.garjas).length,
    0
  );

  return (
    <div className="space-y-6">
      {/* Google Workspace Auth Connection */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">
            Status Koneksi Akun Google Workspace
          </h2>
          {hasGoogleToken ? (
            <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Terhubung dengan akun Google: <span className="font-mono">{googleEmail}</span>
            </p>
          ) : (
            <p className="text-xs text-slate-600">
              Anda masuk menggunakan sesi Multi-User lokal. Hubungkan akun Google Anda untuk
              menyinkronkan spreadsheet, menyimpan PDF ke Drive, dan mengirim rapot via Gmail.
            </p>
          )}
        </div>

        {!hasGoogleToken && (
          <button
            type="button"
            onClick={onConnectGoogle}
            className="gsi-material-button shrink-0"
          >
            <div className="gsi-material-button-state" />
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">Sign in with Google</span>
            </div>
          </button>
        )}
      </div>

      {/* Connected Sheet Details & Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {sheetState.spreadsheetTitle || 'Belum Ada File Spreadsheet Terhubung'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">
                {sheetState.spreadsheetId
                  ? `ID: ${sheetState.spreadsheetId}`
                  : 'Pilih file yang sudah ada di Google Drive atau buat template Bintang Cendekia.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {sheetState.spreadsheetUrl && (
              <a
                href={sheetState.spreadsheetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Buka di Google Sheets <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onOpenPicker}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Pilih dari Drive
            </button>
            <button
              type="button"
              onClick={onCreateNewSheet}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Buat Sheet Baru
            </button>
          </div>
        </div>

        {sheetState.spreadsheetId && (
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-600">
              Terakhir disinkronkan:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {sheetState.lastSyncedAt || '-'}
              </span>{' '}
              · Perubahan tertunda:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {sheetState.pendingChanges}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onPullSheet}
                disabled={sheetState.isSyncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sheetState.isSyncing ? 'animate-spin' : ''}`} />
                Tarik Data dari Sheet
              </button>
              <button
                type="button"
                onClick={onPushSheet}
                disabled={sheetState.isSyncing}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Simpan & Sinkronkan ke Sheet
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Structure Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          Struktur Tab Google Sheets Bintang Cendekia
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="font-mono font-bold text-slate-900">Rekap_Rapot_Akhir</p>
            <p className="text-slate-600">Ringkasan Garjas Sep–Des, Total SKD, dan Status P/L.</p>
            <p className="font-mono text-blue-700 pt-1 tabular-nums">{students.length} baris</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="font-mono font-bold text-slate-900">Data_Siswa_Bimbingan</p>
            <p className="text-slate-600">Biodata, TWK/TIU/TKP, Kesehatan, Psikotes, Catatan.</p>
            <p className="font-mono text-blue-700 pt-1 tabular-nums">{students.length} baris</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="font-mono font-bold text-slate-900">Garjas_Bulanan</p>
            <p className="text-slate-600">Detail Lari, Pull Up/Chinning, Push/Sit Up, Shuttle Run.</p>
            <p className="font-mono text-blue-700 pt-1 tabular-nums">{garjasEntriesCount} entri</p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="font-mono font-bold text-slate-900">Hak_Akses_Pelatih</p>
            <p className="text-slate-600">Daftar email pelatih dan penugasan pleton bimbingan.</p>
            <p className="font-mono text-blue-700 pt-1 tabular-nums">{coaches.length} akun</p>
          </div>
        </div>
      </div>
    </div>
  );
};
