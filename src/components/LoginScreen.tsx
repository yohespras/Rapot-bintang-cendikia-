import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User as UserIcon } from 'lucide-react';
import { BrandingSettings } from '../types/rapot';
import { InstitutionLogo } from './InstitutionLogo';

interface LoginScreenProps {
  branding: BrandingSettings;
  requiresInitialSetup: boolean;
  isSubmitting: boolean;
  error: string | null;
  onLogin: (username: string, password: string) => void;
  onSetupAdmin: (payload: {
    username: string;
    password: string;
    nama: string;
    email: string;
  }) => void;
  onDemoLogin: (role: 'ADMIN' | 'PELATIH' | 'PESERTA') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  branding,
  requiresInitialSetup,
  isSubmitting,
  error,
  onLogin,
  onSetupAdmin,
  onDemoLogin,
}) => {
  const [username, setUsername] = useState(requiresInitialSetup ? 'admin' : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [adminNama, setAdminNama] = useState(branding.headName || 'Administrator Lembaga');
  const [adminEmail, setAdminEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requiresInitialSetup) {
      onSetupAdmin({
        username: username.trim(),
        password,
        nama: adminNama.trim(),
        email: adminEmail.trim(),
      });
    } else {
      onLogin(username.trim(), password);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-[420px] bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 shadow-sm">
        {/* Minimal Elegant Identity: Logo & Name Only */}
        <div className="flex flex-col items-center text-center mb-7">
          <InstitutionLogo
            logoDataUrl={branding.logoDataUrl}
            institutionName={branding.institutionName}
            className="w-16 h-16 mb-4"
          />
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {branding.institutionName}
          </h1>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {requiresInitialSetup && (
            <>
              <div>
                <label
                  htmlFor="setup-nama"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nama Lengkap Administrator
                </label>
                <input
                  id="setup-nama"
                  type="text"
                  required
                  value={adminNama}
                  onChange={(e) => setAdminNama(e.target.value)}
                  placeholder="Nama Kepala Lembaga / Admin"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label
                  htmlFor="setup-email"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Email Lembaga (Opsional)
                </label>
                <input
                  id="setup-email"
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@lembaga.id"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Username
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={requiresInitialSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B172A] hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-60"
          >
            {isSubmitting
              ? 'Memproses...'
              : requiresInitialSetup
                ? 'Aktifkan Administrator & Masuk'
                : 'Masuk'}
          </button>
        </form>

        {/* Compact Demo Switcher */}
        <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5">
          <p className="text-[11px] font-medium text-slate-500 text-center">
            Akses Demo Tanpa Login
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onDemoLogin('ADMIN')}
              className="py-2 px-2.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-600 hover:text-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              Admin
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onDemoLogin('PELATIH')}
              className="py-2 px-2.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-600 hover:text-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              Pelatih
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onDemoLogin('PESERTA')}
              className="py-2 px-2.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-600 hover:text-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              Peserta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
