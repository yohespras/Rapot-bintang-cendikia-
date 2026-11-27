import React, { useState } from 'react';
import { KeyRound, Pencil, Plus, Shield, Trash2, UserCheck, X } from 'lucide-react';
import { CoachRole, StudentRecord, UserAccount } from '../types/rapot';

interface UserManagementPanelProps {
  currentUser: UserAccount;
  users: UserAccount[];
  students: StudentRecord[];
  onCreateUser: (payload: {
    username: string;
    password: string;
    nama: string;
    email: string;
    jabatan: string;
    role: CoachRole;
    pletonAssigned: string[];
    kategoriFokus: 'PUTRA' | 'PUTRI' | 'SEMUA';
    studentId?: string;
  }) => Promise<void>;
  onUpdateUser: (
    id: string,
    payload: {
      nama?: string;
      email?: string;
      jabatan?: string;
      role?: CoachRole;
      pletonAssigned?: string[];
      kategoriFokus?: 'PUTRA' | 'PUTRI' | 'SEMUA';
      studentId?: string;
      newPassword?: string;
    }
  ) => Promise<void>;
  onDeleteUser: (user: UserAccount) => void;
  onAssignStudentCoach: (
    studentId: string,
    coachEmail: string,
    coachName: string,
    pleton: string
  ) => void;
}

const ROLE_LABELS: Record<CoachRole, string> = {
  KEPALA_LEMBAGA: 'Kepala Lembaga (Admin Penuh)',
  PELATIH_JASMANI: 'Pelatih Jasmani (Per Pleton)',
  PELATIH_AKADEMIK: 'Pembina Akademik SKD & Psikotes',
  PESERTA: 'Peserta / Siswa Bimbingan',
};

export const UserManagementPanel: React.FC<UserManagementPanelProps> = ({
  currentUser,
  users,
  students,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onAssignStudentCoach,
}) => {
  const isAdmin = currentUser.role === 'KEPALA_LEMBAGA';

  // Create user state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [jabatan, setJabatan] = useState('Pelatih Jasmani');
  const [role, setRole] = useState<CoachRole>('PELATIH_JASMANI');
  const [pleton, setPleton] = useState('Pleton Garuda (Putra)');
  const [kategoriFokus, setKategoriFokus] = useState<'PUTRA' | 'PUTRI' | 'SEMUA'>('PUTRA');
  const [studentId, setStudentId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Edit / Password Reset modal state
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editJabatan, setEditJabatan] = useState('');
  const [editRole, setEditRole] = useState<CoachRole>('PELATIH_JASMANI');
  const [editPleton, setEditPleton] = useState('Pleton Garuda (Putra)');
  const [editStudentId, setEditStudentId] = useState('');
  const [editPassword, setEditPassword] = useState('');

  const uniquePletons = Array.from(
    new Set([
      'Pleton Garuda (Putra)',
      'Pleton Rajawali (Putra)',
      'Pleton Srikandi (Putri)',
      ...students.map((s) => s.pleton),
    ])
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password || !nama.trim()) return;
    setIsSaving(true);
    try {
      await onCreateUser({
        username: username.trim().toLowerCase(),
        password,
        nama: nama.trim(),
        email: email.trim().toLowerCase(),
        jabatan: jabatan.trim() || ROLE_LABELS[role],
        role,
        pletonAssigned: role === 'PELATIH_JASMANI' ? [pleton] : ['ALL'],
        kategoriFokus: role === 'PELATIH_JASMANI' ? kategoriFokus : 'SEMUA',
        studentId: role === 'PESERTA' ? studentId || undefined : undefined,
      });
      setUsername('');
      setPassword('');
      setNama('');
      setEmail('');
      setStudentId('');
    } finally {
      setIsSaving(false);
    }
  };

  const openEditModal = (u: UserAccount) => {
    setEditingUser(u);
    setEditNama(u.nama);
    setEditEmail(u.email);
    setEditJabatan(u.jabatan);
    setEditRole(u.role);
    setEditPleton(u.pletonAssigned[0] && u.pletonAssigned[0] !== 'ALL' ? u.pletonAssigned[0] : uniquePletons[0]);
    setEditStudentId(u.studentId || '');
    setEditPassword('');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSaving(true);
    try {
      await onUpdateUser(editingUser.id, {
        nama: editNama.trim(),
        email: editEmail.trim().toLowerCase(),
        jabatan: editJabatan.trim(),
        role: isAdmin ? editRole : undefined,
        pletonAssigned: isAdmin && editRole === 'PELATIH_JASMANI' ? [editPleton] : undefined,
        studentId: isAdmin && editRole === 'PESERTA' ? editStudentId || undefined : undefined,
        newPassword: editPassword.trim() || undefined,
      });
      setEditingUser(null);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Current User Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-700 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Akun Login Aktif: {currentUser.nama}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Username: <span className="font-mono font-semibold text-slate-900">@{currentUser.username}</span> ·{' '}
              Peran: <span className="font-semibold text-blue-700">{ROLE_LABELS[currentUser.role]}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openEditModal(currentUser)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
        >
          <KeyRound className="w-3.5 h-3.5" />
          Ubah Profil & Password Saya
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* User Accounts List & Creation Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Daftar Akun User & Pelatih
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAdmin
                ? 'Kelola akun login username dan password untuk Admin, Pelatih, dan Peserta.'
                : 'Anda masuk dengan akses terbatas. Hanya Kepala Lembaga yang dapat mengelola akun lain.'}
            </p>
          </div>

          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
            {users.map((u) => {
              const isSelf = u.id === currentUser.id;
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900 truncate">{u.nama}</p>
                      {isSelf && (
                        <span className="text-[11px] font-semibold text-blue-700">(Anda)</span>
                      )}
                    </div>
                    <p className="text-slate-500 font-mono truncate mt-0.5">
                      @{u.username} · {u.email}
                    </p>
                    <p className="text-slate-600 mt-1">
                      {ROLE_LABELS[u.role]} · {u.pletonAssigned.join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(isAdmin || isSelf) && (
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit profil atau reset password"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isAdmin && !isSelf && (
                      <button
                        type="button"
                        onClick={() => onDeleteUser(u)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Hapus user"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {isAdmin && (
            <form onSubmit={handleCreateSubmit} className="pt-4 border-t border-slate-200 space-y-3">
              <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-700" />
                Tambah User Baru (Username & Password)
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username (cth: pelatih.hendra)"
                  className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min. 6 karakter)"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama lengkap pelatih / user"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (opsional)"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as CoachRole)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="PELATIH_JASMANI">Pelatih Jasmani (Per Pleton)</option>
                  <option value="PELATIH_AKADEMIK">Pembina Akademik SKD</option>
                  <option value="PESERTA">Peserta / Siswa Bimbingan</option>
                  <option value="KEPALA_LEMBAGA">Kepala Lembaga (Admin Penuh)</option>
                </select>
                {role === 'PESERTA' ? (
                  <select
                    value={studentId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setStudentId(id);
                      const found = students.find((s) => s.id === id);
                      if (found) {
                        setNama(found.nama);
                        setEmail(found.emailSiswa);
                        setJabatan(`Peserta · ${found.pleton}`);
                      }
                    }}
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Hubungkan Data Siswa --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} ({s.pleton})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <select
                      value={pleton}
                      onChange={(e) => setPleton(e.target.value)}
                      disabled={role !== 'PELATIH_JASMANI'}
                      className="flex-1 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50"
                    >
                      {uniquePletons.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <select
                      value={kategoriFokus}
                      onChange={(e) => setKategoriFokus(e.target.value as any)}
                      disabled={role !== 'PELATIH_JASMANI'}
                      className="w-24 px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50"
                    >
                      <option value="PUTRA">Putra</option>
                      <option value="PUTRI">Putri</option>
                      <option value="SEMUA">Semua</option>
                    </select>
                  </div>
                )}
              </div>
              <input
                type="text"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                placeholder="Jabatan (cth: Pelatih Jasmani Pleton Garuda)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" />
                {isSaving ? 'Menyimpan...' : 'Buat Akun User'}
              </button>
            </form>
          )}
        </div>

        {/* Student-to-Coach Assignment (Visible to Admin / Pelatih only) */}
        {currentUser.role !== 'PESERTA' && (
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Distribusi Siswa per Pembina</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Tentukan pembina dan pleton untuk setiap siswa agar pelatih hanya mengelola kelompoknya.
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
              {students.map((s) => (
                <div
                  key={s.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{s.nama}</p>
                    <p className="text-slate-500 truncate">
                      {s.kategori} · {s.pleton}
                    </p>
                  </div>
                  <select
                    aria-label={`Pilih pembina untuk ${s.nama}`}
                    disabled={!isAdmin}
                    value={s.pelatihEmail}
                    onChange={(e) => {
                      const chosen = users.find(
                        (u) => u.email.toLowerCase() === e.target.value.toLowerCase()
                      );
                      if (chosen) {
                        const targetPleton =
                          chosen.pletonAssigned[0] && chosen.pletonAssigned[0] !== 'ALL'
                            ? chosen.pletonAssigned[0]
                            : s.pleton;
                        onAssignStudentCoach(s.id, chosen.email, chosen.nama, targetPleton);
                      }
                    }}
                    className="max-w-[165px] px-2 py-1.5 text-xs border border-slate-200 rounded-md bg-slate-50 text-slate-800 truncate disabled:opacity-60"
                  >
                    {!users.some((u) => u.email.toLowerCase() === s.pelatihEmail.toLowerCase()) && (
                      <option value={s.pelatihEmail}>{s.pelatihNama}</option>
                    )}
                    {users
                      .filter((u) => u.role !== 'PESERTA')
                      .map((u) => (
                        <option key={u.id} value={u.email}>
                          {u.nama}
                        </option>
                      ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit User / Reset Password Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                Edit Akun @{editingUser.username}
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan</label>
                <input
                  type="text"
                  value={editJabatan}
                  onChange={(e) => setEditJabatan(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              {isAdmin && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as CoachRole)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="PELATIH_JASMANI">Pelatih Jasmani</option>
                      <option value="PELATIH_AKADEMIK">Pembina Akademik</option>
                      <option value="PESERTA">Peserta / Siswa</option>
                      <option value="KEPALA_LEMBAGA">Kepala Lembaga</option>
                    </select>
                  </div>
                  {editRole === 'PESERTA' ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Data Siswa
                      </label>
                      <select
                        value={editStudentId}
                        onChange={(e) => setEditStudentId(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">-- Pilih Siswa --</option>
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Pleton</label>
                      <select
                        value={editPleton}
                        onChange={(e) => setEditPleton(e.target.value)}
                        disabled={editRole !== 'PELATIH_JASMANI'}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50"
                      >
                        {uniquePletons.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
              {!currentUser.isDemo && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password Baru (Kosongkan jika tidak ingin mengganti)
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
