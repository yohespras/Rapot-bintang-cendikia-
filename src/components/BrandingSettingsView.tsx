import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Save } from 'lucide-react';
import { BrandingSettings } from '../types/rapot';
import { InstitutionLogo } from './InstitutionLogo';

interface BrandingSettingsViewProps {
  branding: BrandingSettings;
  canEdit: boolean;
  onSaveBranding: (next: BrandingSettings) => Promise<void>;
}

export const BrandingSettingsView: React.FC<BrandingSettingsViewProps> = ({
  branding,
  canEdit,
  onSaveBranding,
}) => {
  const [institutionName, setInstitutionName] = useState(branding.institutionName);
  const [subtitle, setSubtitle] = useState(branding.subtitle);
  const [address, setAddress] = useState(branding.address);
  const [headName, setHeadName] = useState(branding.headName);
  const [headTitle, setHeadTitle] = useState(branding.headTitle);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(branding.logoDataUrl);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setInstitutionName(branding.institutionName);
    setSubtitle(branding.subtitle);
    setAddress(branding.address);
    setHeadName(branding.headName);
    setHeadTitle(branding.headTitle);
    setLogoDataUrl(branding.logoDataUrl);
  }, [branding]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Gunakan file gambar berformat PNG, JPG, atau WEBP.');
      return;
    }
    if (file.size > 1_800_000) {
      setUploadError('Ukuran file logo maksimal 1.8 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoDataUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setIsSaving(true);
    try {
      await onSaveBranding({
        institutionName: institutionName.trim() || 'Bintang Cendekia',
        subtitle: subtitle.trim(),
        address: address.trim(),
        headName: headName.trim(),
        headTitle: headTitle.trim(),
        logoDataUrl,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">Pengaturan Nama & Logo Lembaga</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Perubahan nama, tagline, kepala lembaga, dan logo akan tampil di halaman login,
            sidebar, pratinjau rapot, dan dokumen PDF resmi.
          </p>
        </div>

        {!canEdit && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            Mode lihat saja. Hanya Kepala Lembaga yang dapat mengubah identitas dan logo lembaga.
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Bimbingan / Lembaga
            </label>
            <input
              type="text"
              required
              disabled={!canEdit}
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subjudul / Program Unggulan
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat / Keterangan Tambahan
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kepala Lembaga (Tanda Tangan PDF)
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={headName}
                onChange={(e) => setHeadName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jabatan Penandatangan
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={headTitle}
                onChange={(e) => setHeadTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:bg-slate-50"
              />
            </div>
          </div>

          {/* Logo Upload */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Logo Lembaga (PNG / JPG / WEBP)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center p-1.5">
                <InstitutionLogo
                  logoDataUrl={logoDataUrl}
                  institutionName={institutionName}
                  className="w-12 h-12"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Unggah Logo Baru
                </button>
                {logoDataUrl && (
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setLogoDataUrl(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-600 border border-slate-200 rounded-lg disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset ke Emblem Default
                  </button>
                )}
              </div>
            </div>
            {uploadError && <p className="text-xs text-red-600 mt-2">{uploadError}</p>}
          </div>
        </div>

        {canEdit && (
          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Menyimpan...' : 'Simpan Pengaturan Nama & Logo'}
            </button>
          </div>
        )}
      </form>

      {/* Live Preview Kop Surat */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Pratinjau Kop Rapot & Sidebar</h3>
        <div className="p-5 border border-slate-200 rounded-xl bg-slate-50 space-y-5">
          <div className="flex items-center gap-3.5 pb-4 border-b-2 border-slate-900">
            <InstitutionLogo
              logoDataUrl={logoDataUrl}
              institutionName={institutionName}
              className="w-12 h-12"
            />
            <div>
              <p className="text-[11px] font-semibold text-blue-700">{subtitle}</p>
              <p className="text-sm font-extrabold text-slate-900 uppercase">
                {institutionName}
              </p>
              <p className="text-[11px] text-slate-500">{address}</p>
            </div>
          </div>

          <div className="pt-2 text-xs text-right">
            <p className="text-slate-500">{headTitle},</p>
            <div className="h-8" />
            <p className="font-bold text-slate-900 underline underline-offset-4">{headName}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
