import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, Link2, Plus, RefreshCw, Search, X } from 'lucide-react';
import { DriveSpreadsheetFile } from '../types/rapot';

interface SheetPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFetchSpreadsheets: () => Promise<DriveSpreadsheetFile[]>;
  onSelectSpreadsheet: (spreadsheetId: string) => Promise<void>;
  onCreateNewSpreadsheet: () => void;
  currentSpreadsheetId: string | null;
}

export const SheetPickerModal: React.FC<SheetPickerModalProps> = ({
  isOpen,
  onClose,
  onFetchSpreadsheets,
  onSelectSpreadsheet,
  onCreateNewSpreadsheet,
  currentSpreadsheetId,
}) => {
  const [files, setFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  const loadFiles = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await onFetchSpreadsheets();
      setFiles(list);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat daftar Google Sheets dari Drive.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadFiles();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const extractSheetId = (input: string): string => {
    const trimmed = input.trim();
    const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : trimmed;
  };

  const handleManualConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSheetId(manualInput);
    if (!id) return;
    setIsConnecting(true);
    setError(null);
    try {
      await onSelectSpreadsheet(id);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Tidak dapat mengakses spreadsheet tersebut.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handlePickFile = async (id: string) => {
    setIsConnecting(true);
    setError(null);
    try {
      await onSelectSpreadsheet(id);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal menghubungkan spreadsheet.');
    } finally {
      setIsConnecting(false);
    }
  };

  const filtered = files.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-picker-title"
    >
      <div className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 id="sheet-picker-title" className="text-base font-bold text-slate-900">
              Hubungkan File Google Sheets Pelatih
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih file spreadsheet dari Google Drive Anda atau buat template baru Bintang Cendekia.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Create new sheet CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Belum punya sheet khusus Bintang Cendekia?
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Buat otomatis file Google Sheets dengan tab Data Siswa, Garjas Bulanan (rumus otomatis), dan Hak Akses Pelatih.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateNewSpreadsheet();
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Buat Sheet Baru
            </button>
          </div>

          {/* Paste URL / ID */}
          <form onSubmit={handleManualConnect} className="space-y-2">
            <label htmlFor="manual-sheet-url" className="block text-xs font-semibold text-slate-700">
              Atau Tempel URL / ID Google Sheet
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="manual-sheet-url"
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="submit"
                disabled={!manualInput.trim() || isConnecting}
                className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Hubungkan
              </button>
            </div>
          </form>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Drive file list */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari file Google Sheets di Drive..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="button"
                onClick={loadFiles}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                Muat Ulang
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {isLoading ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Memuat daftar Google Sheets dari akun Anda...
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Tidak ada spreadsheet yang cocok ditemukan di Google Drive Anda.
                </div>
              ) : (
                filtered.map((file) => {
                  const isCurrent = file.id === currentSpreadsheetId;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      disabled={isConnecting}
                      onClick={() => handlePickFile(file.id)}
                      className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                          <p className="text-xs text-slate-400 font-mono truncate">
                            {file.modifiedTime
                              ? `Diubah ${new Date(file.modifiedTime).toLocaleDateString('id-ID')}`
                              : file.id}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-blue-700 ml-4 whitespace-nowrap shrink-0">
                        {isCurrent ? 'Terhubung' : 'Pilih'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
