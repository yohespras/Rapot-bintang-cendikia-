import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Activity,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  FolderOpen,
  Image as ImageIcon,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { BrandingSettingsView } from './components/BrandingSettingsView';
import { ConfirmActionModal } from './components/ConfirmActionModal';
import { EmailReportModal } from './components/EmailReportModal';
import { GarjasTableView } from './components/GarjasTableView';
import { GradingSettingsView } from './components/GradingSettingsView';
import { InstitutionLogo } from './components/InstitutionLogo';
import { LoginScreen } from './components/LoginScreen';
import { PerformanceCharts } from './components/PerformanceCharts';
import { ReportCardPreview } from './components/ReportCardPreview';
import { ScoreInputModal } from './components/ScoreInputModal';
import { SheetPickerModal } from './components/SheetPickerModal';
import { SheetsSyncView } from './components/SheetsSyncView';
import { SkdAndSelectionView } from './components/SkdAndSelectionView';
import { UserManagementPanel } from './components/UserManagementPanel';
import {
  createUserAccount,
  deleteUserAccount,
  fetchAuthStatus,
  fetchBootstrapData,
  loginDemoRole,
  loginWithCredentials,
  resetDemoWorkspace,
  saveBrandingSettings,
  saveGradingSettings,
  saveStudentsToServer,
  setSessionToken,
  setupInitialAdmin,
  updateUserAccount,
} from './services/appApi';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout as logoutGoogleWorkspace,
} from './services/googleAuth';
import {
  createBintangCendekiaSheet,
  listUserSpreadsheets,
  readDataFromSheet,
  sendReportEmail,
  syncDataToSheet,
  uploadPdfToDrive,
} from './services/googleWorkspace';
import {
  BrandingSettings,
  CoachAccessRule,
  CoachRole,
  ConfirmDialogConfig,
  GradingSettings,
  MonthKey,
  SheetSyncState,
  StudentRecord,
  UserAccount,
} from './types/rapot';
import {
  ALL_MONTH_NAMES,
  AVAILABLE_YEARS,
  computeMonthlyRankings,
  DEFAULT_BRANDING,
  DEFAULT_GRADING_SETTINGS,
  formatNumber,
  formatTanggalTes,
  getGarjasDelta,
  getLatestGarjasScore,
  getPredicate,
  getStudentPeriodMetas,
  parseMonthKey,
  toMonthKey,
} from './utils/calculations';
import {
  generateCohortSummaryPdf,
  generateStudentReportPdf,
} from './utils/pdfGenerator';

type ActiveTab =
  | 'dashboard'
  | 'garjas_putra'
  | 'garjas_putri'
  | 'skd'
  | 'seleksi'
  | 'rapot'
  | 'sheets'
  | 'users'
  | 'branding'
  | 'grading';

export default function App() {
  // Server Auth & Settings State
  const [authLoading, setAuthLoading] = useState(true);
  const [requiresInitialSetup, setRequiresInitialSetup] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [branding, setBranding] = useState<BrandingSettings>(DEFAULT_BRANDING);
  const [gradingSettings, setGradingSettings] = useState<GradingSettings>(DEFAULT_GRADING_SETTINGS);
  const [students, setStudents] = useState<StudentRecord[]>([]);

  // Optional Google Workspace state (for Sheets/Drive/Gmail sync menu)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasGoogleToken, setHasGoogleToken] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Filters
  const [activeMonth, setActiveMonth] = useState<MonthKey>('november');
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'MY_COHORT' | 'ALL'>('MY_COHORT');

  // Google Sheets Sync State
  const [sheetState, setSheetState] = useState<SheetSyncState>({
    spreadsheetId: null,
    spreadsheetTitle: null,
    spreadsheetUrl: null,
    lastSyncedAt: null,
    pendingChanges: 0,
    isSyncing: false,
    error: null,
  });

  // Modals
  const [sheetPickerOpen, setSheetPickerOpen] = useState(false);
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [emailModalStudent, setEmailModalStudent] = useState<StudentRecord | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmDialogConfig | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Load initial auth status & branding from backend
  useEffect(() => {
    let mounted = true;
    fetchAuthStatus()
      .then((status) => {
        if (!mounted) return;
        setRequiresInitialSetup(status.requiresInitialSetup);
        setBranding(status.branding);
      })
      .catch(() => {
        // Ignore transient startup error
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const unsub = initAuth(
      (authedUser) => {
        setGoogleUser(authedUser);
        setHasGoogleToken(true);
      },
      () => {
        setHasGoogleToken(false);
      }
    );

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // Sync browser title dynamically with institution name
  useEffect(() => {
    document.title = `${branding.institutionName} — Rapot Digital & Garjas`;
  }, [branding.institutionName]);

  const loadAuthenticatedWorkspace = async () => {
    const data = await fetchBootstrapData();
    setCurrentUser(data.user);
    setIsDemoSession(Boolean(data.isDemo));
    setUsers(data.users);
    setBranding(data.branding);
    setGradingSettings(data.gradingSettings);
    setStudents(data.students);
    setSelectedStudentId(data.students[0]?.id || null);
    setScopeFilter(data.user.role === 'PELATIH_JASMANI' ? 'MY_COHORT' : 'ALL');
  };

  const handleCredentialsLogin = async (username: string, password: string) => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await loginWithCredentials({ username, password });
      await loadAuthenticatedWorkspace();
      setActiveTab('dashboard');
      showToast('success', `Selamat datang, ${res.user.nama}.`);
    } catch (err: any) {
      setAuthError(err?.message || 'Username atau password tidak sesuai.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSetupAdmin = async (payload: {
    username: string;
    password: string;
    nama: string;
    email: string;
  }) => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await setupInitialAdmin(payload);
      setRequiresInitialSetup(false);
      await loadAuthenticatedWorkspace();
      setActiveTab('dashboard');
      showToast('success', `Akun administrator @${res.user.username} berhasil diaktifkan.`);
    } catch (err: any) {
      setAuthError(err?.message || 'Gagal mengaktifkan akun administrator.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleDemoLogin = async (demoRole: 'ADMIN' | 'PELATIH' | 'PESERTA') => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await loginDemoRole(demoRole);
      await loadAuthenticatedWorkspace();
      setActiveTab('dashboard');
      const roleTitle =
        demoRole === 'ADMIN'
          ? 'Demo Admin'
          : demoRole === 'PELATIH'
            ? 'Demo Pelatih'
            : 'Demo Peserta';
      showToast('success', `${roleTitle} aktif: ${res.user.nama}`);
    } catch (err: any) {
      setAuthError(err?.message || 'Gagal memasuki versi demo.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      const data = await resetDemoWorkspace();
      setCurrentUser(data.user);
      setIsDemoSession(Boolean(data.isDemo));
      setUsers(data.users);
      setBranding(data.branding);
      setGradingSettings(data.gradingSettings);
      setStudents(data.students);
      setSelectedStudentId(data.students[0]?.id || null);
      setSheetState({
        spreadsheetId: null,
        spreadsheetTitle: null,
        spreadsheetUrl: null,
        lastSyncedAt: null,
        pendingChanges: 0,
        isSyncing: false,
        error: null,
      });
      showToast('success', 'Data sandbox demo dikembalikan ke kondisi awal.');
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal mereset data demo.');
    }
  };

  const handleLogout = async () => {
    setSessionToken(null);
    setCurrentUser(null);
    setIsDemoSession(false);
    setUsers([]);
    setStudents([]);
    setSelectedStudentId(null);
    setActiveTab('dashboard');
    setAuthError(null);
    if (hasGoogleToken) {
      await logoutGoogleWorkspace().catch(() => {});
      setGoogleUser(null);
      setHasGoogleToken(false);
    }
    setSheetState({
      spreadsheetId: null,
      spreadsheetTitle: null,
      spreadsheetUrl: null,
      lastSyncedAt: null,
      pendingChanges: 0,
      isSyncing: false,
      error: null,
    });
    const status = await fetchAuthStatus().catch(() => null);
    if (status) {
      setRequiresInitialSetup(status.requiresInitialSetup);
      setBranding(status.branding);
    }
  };

  // Optional Google Workspace connect inside Sheets menu
  const handleConnectGoogleWorkspace = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setHasGoogleToken(true);
        const email = (res.user.email || '').toLowerCase();
        showToast('success', `Terhubung dengan Google Workspace (${email}).`);
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal menghubungkan akun Google.');
    }
  };

  const coachesAsRules: CoachAccessRule[] = useMemo(() => {
    return users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      nama: u.nama,
      jabatan: u.jabatan,
      role: u.role,
      pletonAssigned: u.pletonAssigned,
      kategoriFokus: u.kategoriFokus,
    }));
  }, [users]);

  const activeUserEmail = (currentUser?.email || '').toLowerCase();
  const activeUserName = currentUser?.nama || currentUser?.username || 'Pelatih';
  const isPeserta = currentUser?.role === 'PESERTA';
  const hasFullAccess =
    currentUser?.role === 'KEPALA_LEMBAGA' || currentUser?.role === 'PELATIH_AKADEMIK';

  const myCohortStudents = useMemo(() => {
    if (!currentUser) return [];
    if (isPeserta) return students;
    if (hasFullAccess) return students;
    return students.filter(
      (s) =>
        s.pelatihEmail.toLowerCase() === activeUserEmail ||
        currentUser.pletonAssigned.includes(s.pleton)
    );
  }, [students, currentUser, activeUserEmail, hasFullAccess, isPeserta]);

  const visibleStudents = useMemo(() => {
    const base = scopeFilter === 'ALL' ? students : myCohortStudents;
    return base.filter((s) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          s.nama.toLowerCase().includes(q) ||
          s.nomorPeserta.toLowerCase().includes(q) ||
          s.pleton.toLowerCase().includes(q) ||
          s.targetProgram.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [students, myCohortStudents, scopeFilter, searchQuery]);

  const monthRankings = useMemo(
    () => computeMonthlyRankings(students, activeMonth),
    [students, activeMonth]
  );

  const selectedStudent = useMemo(() => {
    return (
      visibleStudents.find((s) => s.id === selectedStudentId) ||
      visibleStudents[0] ||
      students[0] ||
      null
    );
  }, [visibleStudents, selectedStudentId, students]);

  const canEditStudent = (s: StudentRecord) => {
    if (!currentUser || isPeserta) return false;
    if (hasFullAccess) return true;
    return (
      s.pelatihEmail.toLowerCase() === activeUserEmail ||
      currentUser.pletonAssigned.includes(s.pleton)
    );
  };

  // KPIs using dynamic garjasPassingScore
  const kpis = useMemo(() => {
    const activeList = myCohortStudents;
    const latestScores = activeList
      .map((s) => getLatestGarjasScore(s)?.totalNilai)
      .filter((v): v is number => v !== undefined);
    const avgLatest =
      latestScores.length > 0
        ? latestScores.reduce((a, b) => a + b, 0) / latestScores.length
        : 0;
    const passingCount = latestScores.filter(
      (v) => v >= gradingSettings.garjasPassingScore
    ).length;
    const passRate = latestScores.length > 0 ? (passingCount / latestScores.length) * 100 : 0;

    const deltas = activeList
      .map((s) => getGarjasDelta(s))
      .filter((d): d is number => d !== null);
    const avgDelta =
      deltas.length > 0 ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 0;

    return {
      totalStudents: activeList.length,
      avgLatest,
      passRate,
      passingCount,
      avgDelta,
    };
  }, [myCohortStudents, gradingSettings.garjasPassingScore]);

  // Persist students to backend
  const persistStudentsList = async (nextList: StudentRecord[]) => {
    setStudents(nextList);
    try {
      const saved = await saveStudentsToServer(nextList);
      setStudents(saved.students);
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal menyimpan perubahan data ke server.');
    }
  };

  // Student CRUD Handlers
  const handleSaveStudent = async (updated: StudentRecord, isNew: boolean) => {
    const nextList = isNew
      ? [updated, ...students]
      : students.map((s) => (s.id === updated.id ? updated : s));
    setSelectedStudentId(updated.id);
    setSheetState((prev) => ({ ...prev, pendingChanges: prev.pendingChanges + 1 }));
    await persistStudentsList(nextList);
    showToast(
      'success',
      isNew ? `Siswa "${updated.nama}" ditambahkan.` : `Nilai "${updated.nama}" diperbarui.`
    );
  };

  const requestDeleteStudent = (student: StudentRecord) => {
    setConfirmConfig({
      isOpen: true,
      title: `Hapus Data Siswa "${student.nama}"?`,
      description:
        'Siswa akan dihapus secara permanen dari daftar bimbingan. Sinkronkan ke Google Sheets setelahnya jika diperlukan.',
      details: [`Nomor Peserta: ${student.nomorPeserta}`, `Pleton: ${student.pleton}`],
      confirmLabel: 'Hapus Siswa',
      variant: 'danger',
      onConfirm: async () => {
        const nextList = students.filter((s) => s.id !== student.id);
        setSheetState((prev) => ({ ...prev, pendingChanges: prev.pendingChanges + 1 }));
        await persistStudentsList(nextList);
        showToast('success', `Data "${student.nama}" dihapus.`);
      },
    });
  };

  // User Management Handlers
  const handleCreateUser = async (payload: {
    username: string;
    password: string;
    nama: string;
    email: string;
    jabatan: string;
    role: CoachRole;
    pletonAssigned: string[];
    kategoriFokus: 'PUTRA' | 'PUTRI' | 'SEMUA';
    studentId?: string;
  }) => {
    try {
      const res = await createUserAccount(payload);
      setUsers(res.users);
      showToast('success', `Akun @${res.user.username} berhasil dibuat.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal membuat user baru.');
      throw err;
    }
  };

  const handleUpdateUser = async (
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
  ) => {
    try {
      const res = await updateUserAccount(id, payload);
      setUsers(res.users);
      if (currentUser && res.user.id === currentUser.id) {
        setCurrentUser(res.user);
      }
      showToast('success', `Profil akun @${res.user.username} diperbarui.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal memperbarui user.');
      throw err;
    }
  };

  const requestDeleteUser = (user: UserAccount) => {
    setConfirmConfig({
      isOpen: true,
      title: `Hapus Akun User @${user.username}?`,
      description: `Pengguna atas nama ${user.nama} tidak akan lagi bisa masuk ke sistem.`,
      details: [`Username: @${user.username}`, `Peran: ${user.jabatan}`],
      confirmLabel: 'Hapus User',
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await deleteUserAccount(user.id);
          setUsers(res.users);
          showToast('success', `Akun @${user.username} dihapus.`);
        } catch (err: any) {
          showToast('error', err?.message || 'Gagal menghapus user.');
        }
      },
    });
  };

  const handleAssignStudentCoach = async (
    studentId: string,
    cEmail: string,
    cName: string,
    pleton: string
  ) => {
    const nextList = students.map((s) =>
      s.id === studentId
        ? { ...s, pelatihEmail: cEmail, pelatihNama: cName, pleton }
        : s
    );
    setSheetState((prev) => ({ ...prev, pendingChanges: prev.pendingChanges + 1 }));
    await persistStudentsList(nextList);
    showToast('success', 'Penugasan pembina siswa diperbarui.');
  };

  // Branding & Grading Settings Handlers
  const handleSaveBranding = async (next: BrandingSettings) => {
    try {
      const res = await saveBrandingSettings(next);
      setBranding(res.branding);
      showToast('success', 'Nama dan logo lembaga berhasil diperbarui.');
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal menyimpan pengaturan nama dan logo.');
      throw err;
    }
  };

  const handleSaveGrading = async (next: GradingSettings) => {
    try {
      const res = await saveGradingSettings(next);
      setGradingSettings(res.gradingSettings);
      setStudents(res.students);
      showToast('success', 'Pengaturan bobot nilai disimpan dan seluruh nilai dihitung ulang.');
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal menyimpan pengaturan nilai.');
      throw err;
    }
  };

  // Google Workspace Token helper
  const requireToken = async (): Promise<string | null> => {
    const token = await getAccessToken();
    if (!token) {
      showToast(
        'error',
        'Hubungkan akun Google terlebih dahulu pada menu Sinkronisasi Sheets.'
      );
      setActiveTab('sheets');
      return null;
    }
    return token;
  };

  // Google Sheets Operations
  const handleSelectExistingSheet = async (spreadsheetId: string) => {
    const token = await requireToken();
    if (!token) return;
    const gEmail = (googleUser?.email || activeUserEmail).toLowerCase();
    const gName = googleUser?.displayName || activeUserName;
    setSheetState((prev) => ({ ...prev, isSyncing: true, error: null }));
    try {
      const loaded = await readDataFromSheet(token, spreadsheetId, gEmail, gName);
      if (loaded.students.length > 0) {
        await persistStudentsList(loaded.students);
        setSelectedStudentId(loaded.students[0].id);
      }
      setSheetState({
        spreadsheetId,
        spreadsheetTitle: loaded.title,
        spreadsheetUrl: loaded.spreadsheetUrl,
        lastSyncedAt: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        pendingChanges: 0,
        isSyncing: false,
        error: null,
      });
      showToast('success', `Terhubung dengan Google Sheet "${loaded.title}".`);
    } catch (err: any) {
      setSheetState((prev) => ({
        ...prev,
        isSyncing: false,
        error: err?.message || 'Gagal membaca Google Sheet.',
      }));
      showToast('error', err?.message || 'Gagal membaca Google Sheet.');
    }
  };

  const requestCreateNewSheet = () => {
    if (!hasGoogleToken) {
      showToast('error', 'Klik "Sign in with Google" pada menu Sinkronisasi Sheets terlebih dahulu.');
      setActiveTab('sheets');
      return;
    }
    setConfirmConfig({
      isOpen: true,
      title: `Buat Google Sheet Baru ${branding.institutionName}?`,
      description:
        'Sistem akan membuat spreadsheet baru di Google Drive Anda dan mengisinya dengan data siswa bimbingan, nilai Garjas bulanan, rekap akhir, dan daftar pelatih.',
      details: [
        `Nama file: Rapot Digital ${branding.institutionName} - ${activeUserName}`,
        `Jumlah data: ${students.length} siswa`,
        'Tab: Rekap_Rapot_Akhir, Data_Siswa_Bimbingan, Garjas_Bulanan, Hak_Akses_Pelatih',
      ],
      confirmLabel: 'Buat & Sinkronkan Sheet',
      onConfirm: async () => {
        const token = await requireToken();
        if (!token) return;
        const gEmail = (googleUser?.email || activeUserEmail).toLowerCase();
        const gName = googleUser?.displayName || activeUserName;
        setSheetState((prev) => ({ ...prev, isSyncing: true, error: null }));
        try {
          const created = await createBintangCendekiaSheet(
            token,
            gName,
            gEmail,
            students,
            coachesAsRules
          );
          setSheetState({
            spreadsheetId: created.spreadsheetId,
            spreadsheetTitle: created.title,
            spreadsheetUrl: created.spreadsheetUrl,
            lastSyncedAt: new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            pendingChanges: 0,
            isSyncing: false,
            error: null,
          });
          showToast('success', `Google Sheet "${created.title}" berhasil dibuat dan disinkronkan.`);
        } catch (err: any) {
          setSheetState((prev) => ({
            ...prev,
            isSyncing: false,
            error: err?.message || 'Gagal membuat Google Sheet.',
          }));
          showToast('error', err?.message || 'Gagal membuat Google Sheet.');
        }
      },
    });
  };

  const requestSyncToSheet = () => {
    if (!hasGoogleToken) {
      setActiveTab('sheets');
      showToast('error', 'Hubungkan akun Google pada menu Sinkronisasi Sheets terlebih dahulu.');
      return;
    }
    if (!sheetState.spreadsheetId) {
      setSheetPickerOpen(true);
      return;
    }
    setConfirmConfig({
      isOpen: true,
      title: 'Sinkronkan Perubahan ke Google Sheets?',
      description: `Data nilai terbaru akan ditulis dan diperbarui ke spreadsheet "${sheetState.spreadsheetTitle}".`,
      details: [
        `Perubahan tertunda: ${sheetState.pendingChanges} pembaruan`,
        `Total siswa disinkronkan: ${students.length} siswa`,
      ],
      confirmLabel: 'Simpan ke Google Sheets',
      onConfirm: async () => {
        const token = await requireToken();
        if (!token || !sheetState.spreadsheetId) return;
        setSheetState((prev) => ({ ...prev, isSyncing: true, error: null }));
        try {
          await syncDataToSheet(token, sheetState.spreadsheetId, students, coachesAsRules);
          setSheetState((prev) => ({
            ...prev,
            lastSyncedAt: new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            pendingChanges: 0,
            isSyncing: false,
          }));
          showToast('success', 'Data berhasil disinkronkan ke Google Sheets.');
        } catch (err: any) {
          setSheetState((prev) => ({
            ...prev,
            isSyncing: false,
            error: err?.message || 'Gagal menyinkronkan ke Google Sheets.',
          }));
          showToast('error', err?.message || 'Gagal menyinkronkan ke Google Sheets.');
        }
      },
    });
  };

  const handlePullFromSheet = async () => {
    if (!sheetState.spreadsheetId) {
      setSheetPickerOpen(true);
      return;
    }
    await handleSelectExistingSheet(sheetState.spreadsheetId);
  };

  // PDF, Drive, & Gmail Actions
  const handleDownloadStudentPdf = (student: StudentRecord) => {
    generateStudentReportPdf(student, {
      download: true,
      branding,
      gradingSettings,
    });
    showToast('success', `PDF rapot ${student.nama} berhasil diunduh.`);
  };

  const requestSavePdfToDrive = (student: StudentRecord) => {
    if (!hasGoogleToken) {
      setActiveTab('sheets');
      showToast('error', 'Hubungkan akun Google di menu Sinkronisasi Sheets untuk menyimpan ke Drive.');
      return;
    }
    setConfirmConfig({
      isOpen: true,
      title: 'Simpan Rapot PDF ke Google Drive?',
      description: `File PDF rapot akhir semester atas nama ${student.nama} akan diunggah ke Google Drive Anda.`,
      details: [`Pleton: ${student.pleton}`, `Pembina: ${student.pelatihNama}`],
      confirmLabel: 'Unggah ke Google Drive',
      onConfirm: async () => {
        const token = await requireToken();
        if (!token) return;
        const { blob, fileName } = generateStudentReportPdf(student, {
          branding,
          gradingSettings,
        });
        const uploaded = await uploadPdfToDrive(token, fileName, blob);
        showToast('success', `File "${uploaded.name}" berhasil disimpan ke Google Drive.`);
      },
    });
  };

  const handleRequestEmailSend = (payload: { to: string; subject: string; note: string }) => {
    if (!emailModalStudent) return;
    if (!hasGoogleToken) {
      setActiveTab('sheets');
      showToast('error', 'Hubungkan akun Google di menu Sinkronisasi Sheets untuk mengirim via Gmail.');
      return;
    }
    const student = emailModalStudent;
    setConfirmConfig({
      isOpen: true,
      title: 'Kirim Rapot Digital via Gmail?',
      description: `Email resmi beserta lampiran PDF rapot akhir semester akan dikirimkan melalui akun Gmail Anda (${googleUser?.email || activeUserEmail}).`,
      details: [
        `Penerima: ${payload.to}`,
        `Subjek: ${payload.subject}`,
        `Siswa: ${student.nama}`,
      ],
      confirmLabel: 'Kirim Email Sekarang',
      onConfirm: async () => {
        const token = await requireToken();
        if (!token) return;
        const { blob, fileName } = generateStudentReportPdf(student, {
          branding,
          gradingSettings,
        });
        const latest = getLatestGarjasScore(student);
        const pred = latest ? getPredicate(latest.totalNilai, gradingSettings) : null;
        const htmlBody = `
          <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6; max-width: 600px;">
            <h2 style="color: #0f1e36; margin-bottom: 4px;">${branding.institutionName}</h2>
            <p style="color: #475569; font-size: 13px; margin-top: 0;">Laporan Hasil Evaluasi Akhir Semester</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
            <p>Yth. <strong>${student.nama}</strong> / Orang Tua Wali,</p>
            <p>${payload.note}</p>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
              <tr>
                <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Kategori / Pleton</strong></td>
                <td style="padding: 8px; border: 1px solid #e2e8f0;">${student.kategori} · ${student.pleton}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Nilai Garjas Terakhir</strong></td>
                <td style="padding: 8px; border: 1px solid #e2e8f0;">${latest ? formatNumber(latest.totalNilai, 2) : '-'} (${pred?.label || '-'})</td>
              </tr>
              <tr>
                <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Total SKD & Status</strong></td>
                <td style="padding: 8px; border: 1px solid #e2e8f0;">${student.akademik.totalSkd} · Status: ${student.akademik.statusAkhir}</td>
              </tr>
            </table>
            <p style="font-size: 12px; color: #64748b;">Dikirim oleh Pelatih Pembina: ${student.pelatihNama}</p>
          </div>
        `;
        await sendReportEmail(token, {
          to: payload.to,
          subject: payload.subject,
          htmlBody,
          pdfBlob: blob,
          pdfFileName: fileName,
        });
        showToast('success', `Rapot ${student.nama} berhasil dikirim ke ${payload.to}.`);
      },
    });
  };

  const handleViewStudentChart = (student: StudentRecord) => {
    setSelectedStudentId(student.id);
    setActiveTab('dashboard');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <InstitutionLogo
            logoDataUrl={branding.logoDataUrl}
            institutionName={branding.institutionName}
            className="w-12 h-12 mx-auto"
          />
          <p className="text-xs font-medium text-slate-500">Memuat sistem rapot...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        branding={branding}
        requiresInitialSetup={requiresInitialSetup}
        isSubmitting={isLoggingIn}
        error={authError}
        onLogin={handleCredentialsLogin}
        onSetupAdmin={handleSetupAdmin}
        onDemoLogin={handleDemoLogin}
      />
    );
  }

  const navGroups: {
    groupLabel: string;
    items: { key: ActiveTab; label: string; icon: React.ReactNode }[];
  }[] = isPeserta
    ? [
        {
          groupLabel: 'Ringkasan',
          items: [
            {
              key: 'dashboard',
              label: 'Grafik & Progres Saya',
              icon: <BarChart3 className="w-4 h-4" />,
            },
          ],
        },
        {
          groupLabel: 'Akademik & Rapot',
          items: [
            {
              key: 'seleksi',
              label: 'Nilai SKD & Seleksi',
              icon: <Award className="w-4 h-4" />,
            },
            {
              key: 'rapot',
              label: 'Rapot & Unduh PDF',
              icon: <FileDown className="w-4 h-4" />,
            },
          ],
        },
        {
          groupLabel: 'Akun',
          items: [
            {
              key: 'users',
              label: 'Profil Saya',
              icon: <Users className="w-4 h-4" />,
            },
          ],
        },
      ]
    : [
        {
          groupLabel: 'Ringkasan',
          items: [
            { key: 'dashboard', label: 'Dashboard & Grafik', icon: <BarChart3 className="w-4 h-4" /> },
          ],
        },
        {
          groupLabel: 'Tes Jasmani (PDF)',
          items: [
            { key: 'garjas_putra', label: 'Garjas Putra', icon: <Activity className="w-4 h-4" /> },
            { key: 'garjas_putri', label: 'Garjas Putri', icon: <Activity className="w-4 h-4" /> },
          ],
        },
        {
          groupLabel: 'Akademik & Kedinasan',
          items: [
            { key: 'skd', label: 'Nilai SKD (TWK/TIU/TKP)', icon: <BookOpenCheck className="w-4 h-4" /> },
            { key: 'seleksi', label: 'Seleksi Lanjutan & Akhir', icon: <Award className="w-4 h-4" /> },
          ],
        },
        {
          groupLabel: 'Pelaporan & Pengaturan',
          items: [
            { key: 'rapot', label: 'Rapot & Unduh PDF', icon: <FileDown className="w-4 h-4" /> },
            { key: 'sheets', label: 'Sinkronisasi Sheets', icon: <FileSpreadsheet className="w-4 h-4" /> },
            { key: 'users', label: 'Pengaturan User', icon: <Users className="w-4 h-4" /> },
            { key: 'branding', label: 'Pengaturan Nama & Logo', icon: <ImageIcon className="w-4 h-4" /> },
            { key: 'grading', label: 'Pengaturan Nilai', icon: <SlidersHorizontal className="w-4 h-4" /> },
          ],
        },
      ];

  const activeTabLabel =
    navGroups.flatMap((g) => g.items).find((n) => n.key === activeTab)?.label || 'Dashboard';

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 h-full bg-[#0F1E36] text-white flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${desktopSidebarOpen ? 'lg:static lg:translate-x-0' : 'lg:hidden'}`}
      >
        <div className="overflow-y-auto flex-1 app-scrollbar-dark">
          <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <InstitutionLogo
                logoDataUrl={branding.logoDataUrl}
                institutionName={branding.institutionName}
                className="w-8 h-8 shrink-0 bg-white/10 p-0.5 rounded-lg"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight text-white truncate">
                  {branding.institutionName}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {isPeserta ? 'Portal Peserta' : 'Rapot Digital Pelatih'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white"
              aria-label="Tutup menu navigasi"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(false)}
              className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Sembunyikan sidebar"
              aria-label="Sembunyikan sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Grouped Sidebar Menus */}
          <nav className="p-3 space-y-4">
            {navGroups.map((group) => (
              <div key={group.groupLabel} className="space-y-1">
                <p className="px-3 text-[11px] font-medium text-slate-400">
                  {group.groupLabel}
                </p>
                {group.items.map((item) => {
                  const isActive = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.key);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Optional Google Sheet Card in Sidebar (Coach/Admin only) */}
          {!isPeserta && (
            <div className="mx-3 mb-4 p-3.5 rounded-lg bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                  Google Sheets
                </span>
                {sheetState.lastSyncedAt && (
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {sheetState.lastSyncedAt}
                  </span>
                )}
              </div>

              {!hasGoogleToken ? (
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Sinkronisasi opsional spreadsheet tersedia di menu Sheets.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('sheets');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-1.5 px-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-md transition-colors"
                  >
                    Kelola Sinkronisasi
                  </button>
                </div>
              ) : sheetState.spreadsheetId ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-white line-clamp-2 leading-snug">
                    {sheetState.spreadsheetTitle}
                  </p>
                  <div className="flex items-center gap-2">
                    {sheetState.spreadsheetUrl && (
                      <a
                        href={sheetState.spreadsheetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-blue-300 hover:text-blue-200"
                      >
                        Buka <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <span className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={() => setSheetPickerOpen(true)}
                      className="text-[11px] text-slate-300 hover:text-white"
                    >
                      Ganti
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSheetPickerOpen(true)}
                  className="w-full py-1.5 px-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-md transition-colors"
                >
                  Pilih / Buat Sheet
                </button>
              )}
            </div>
          )}

          {/* Demo Mode Role Switcher in Sidebar */}
          {isDemoSession && (
            <div className="mx-3 mb-4 p-3 rounded-lg bg-blue-950/60 border border-blue-400/25 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-blue-200">Mode Demo Aktif</span>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-300 hover:text-white transition-colors"
                  title="Kembalikan data demo ke awal"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-md">
                {(
                  [
                    { key: 'ADMIN', label: 'Admin', matchRole: 'KEPALA_LEMBAGA' },
                    { key: 'PELATIH', label: 'Pelatih', matchRole: 'PELATIH_JASMANI' },
                    { key: 'PESERTA', label: 'Peserta', matchRole: 'PESERTA' },
                  ] as const
                ).map((item) => {
                  const active = currentUser.role === item.matchRole;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      disabled={isLoggingIn}
                      onClick={() => handleDemoLogin(item.key)}
                      className={`py-1 px-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Sandbox terpisah dari data asli. Ganti peran kapan saja untuk menguji hak akses.
              </p>
            </div>
          )}
        </div>

        {/* Bottom Active User Profile */}
        <div className="p-4 border-t border-white/10 space-y-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
              {activeUserName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{activeUserName}</p>
              <p className="text-[11px] text-slate-400 font-mono truncate">
                @{currentUser.username} ·{' '}
                {currentUser.role === 'KEPALA_LEMBAGA'
                  ? 'Admin'
                  : currentUser.role === 'PELATIH_AKADEMIK'
                    ? 'Akademik'
                    : currentUser.role === 'PESERTA'
                      ? 'Peserta'
                      : 'Jasmani'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/15 rounded-md transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3 h-3" />
            Keluar Sesi
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 h-full overflow-y-auto app-scrollbar flex flex-col">
        {/* Top Bar (3-Zone Contract) */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-6 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((prev) => !prev)}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              title={desktopSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
              aria-label={desktopSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
            >
              {desktopSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
              <span>{desktopSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}</span>
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline truncate max-w-[180px]">
                {branding.institutionName}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-bold text-slate-900 truncate">{activeTabLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isPeserta ? (
              <button
                type="button"
                disabled={!selectedStudent}
                onClick={() => selectedStudent && handleDownloadStudentPdf(selectedStudent)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Unduh Rapot PDF</span>
              </button>
            ) : (
              <>
                {hasGoogleToken && (
                  <button
                    type="button"
                    onClick={requestSyncToSheet}
                    disabled={sheetState.isSyncing}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      sheetState.pendingChanges > 0
                        ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <UploadCloud className={`w-3.5 h-3.5 ${sheetState.isSyncing ? 'animate-pulse' : ''}`} />
                    <span>
                      {sheetState.isSyncing
                        ? 'Menyinkronkan...'
                        : sheetState.pendingChanges > 0
                          ? `Sinkronkan (${sheetState.pendingChanges})`
                          : sheetState.spreadsheetId
                            ? 'Sinkronkan Sheet'
                            : 'Pilih Sheet'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditingStudent(null);
                    setScoreModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Input Nilai</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Toast Notification */}
          {toast && (
            <div
              className={`rounded-lg border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
                toast.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-current opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Onboarding Sheet Banner if Google signed in & no sheet connected */}
          {!isPeserta && hasGoogleToken && !sheetState.spreadsheetId && activeTab === 'dashboard' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-slate-900">
                  Hubungkan File Google Sheets Khusus Pelatih
                </h2>
                <p className="text-xs text-slate-600 max-w-2xl">
                  Pilih file spreadsheet dari Google Drive Anda atau buat template {branding.institutionName}{' '}
                  secara otomatis untuk sinkronisasi nilai.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSheetPickerOpen(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Pilih dari Drive
                </button>
                <button
                  type="button"
                  onClick={requestCreateNewSheet}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Buat Sheet Baru
                </button>
              </div>
            </div>
          )}

          {/* TAB 1: DASHBOARD & GRAFIK */}
          {activeTab === 'dashboard' &&
            (isPeserta && selectedStudent ? (
              (() => {
                const latest = getLatestGarjasScore(selectedStudent);
                const delta = getGarjasDelta(selectedStudent);
                const pred = latest ? getPredicate(latest.totalNilai, gradingSettings) : null;
                const activeMonthObj = parseMonthKey(activeMonth);
                const pesertaPeriodMetas = (() => {
                  const list = getStudentPeriodMetas([selectedStudent], true);
                  if (!list.some((p) => p.key === activeMonth)) {
                    list.push(activeMonthObj);
                    list.sort((a, b) => a.sortValue - b.sortValue);
                  }
                  return list;
                })();
                const monthScore = selectedStudent.garjas[activeMonth] ?? null;
                const monthPred = monthScore
                  ? getPredicate(monthScore.totalNilai, gradingSettings)
                  : null;
                const pullLabel = selectedStudent.kategori === 'PUTRI' ? 'Chinning' : 'Pull Up';
                return (
                  <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                      <div className="p-5">
                        <p className="text-xs font-medium text-slate-500">Garjas Terakhir</p>
                        <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1.5">
                          {latest ? formatNumber(latest.totalNilai, 2) : '-'}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Predikat: {pred ? pred.label : '-'} (Target ≥ {gradingSettings.garjasPassingScore})
                        </p>
                      </div>

                      <div className="p-5">
                        <p className="text-xs font-medium text-slate-500">Progres Sep → Terakhir</p>
                        <p
                          className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
                            delta === null
                              ? 'text-slate-500'
                              : delta >= 0
                                ? 'text-emerald-700'
                                : 'text-red-600'
                          }`}
                        >
                          {delta === null
                            ? '-'
                            : `${delta >= 0 ? '+' : ''}${formatNumber(delta, 2)}`}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">Kenaikan skor jasmani</p>
                      </div>

                      <div className="p-5">
                        <p className="text-xs font-medium text-slate-500">Total SKD & Status</p>
                        <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                          {selectedStudent.akademik.totalSkd}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Status Akhir: {selectedStudent.akademik.statusAkhir} · {selectedStudent.targetProgram}
                        </p>
                      </div>

                      <div className="p-5">
                        <p className="text-xs font-medium text-slate-500">Pelatih & Pleton</p>
                        <p className="text-sm font-bold text-slate-900 mt-2 truncate">
                          {selectedStudent.pelatihNama}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 truncate">
                          {selectedStudent.pleton}
                        </p>
                      </div>
                    </div>

                    {/* Read-Only Monthly Selector & Score Detail for Peserta */}
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            Rincian Nilai Bulanan — {activeMonthObj.label}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {monthScore
                              ? `Tanggal Tes: ${formatTanggalTes(monthScore.tanggalTes, activeMonth)} · Mode Lihat Saja`
                              : 'Pilih bulan untuk melihat hasil evaluasi jasmani Anda.'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Pilih bulan laporan peserta"
                            value={activeMonthObj.monthIndex}
                            onChange={(e) =>
                              setActiveMonth(
                                toMonthKey(activeMonthObj.year, Number(e.target.value))
                              )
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
                            aria-label="Pilih tahun laporan peserta"
                            value={activeMonthObj.year}
                            onChange={(e) =>
                              setActiveMonth(
                                toMonthKey(Number(e.target.value), activeMonthObj.monthIndex)
                              )
                            }
                            className="px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                          >
                            {AVAILABLE_YEARS.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
                            {pesertaPeriodMetas.map((m) => (
                              <button
                                key={m.key}
                                type="button"
                                onClick={() => setActiveMonth(m.key)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                                  activeMonth === m.key
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {m.shortLabel}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {monthScore ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-2 border-t border-slate-100">
                          {[
                            { label: 'Lari (Bat. A)', val: formatNumber(monthScore.lari, 1) },
                            { label: pullLabel, val: formatNumber(monthScore.pullUpOrChinning, 1) },
                            { label: 'Push Up', val: formatNumber(monthScore.pushUp, 1) },
                            { label: 'Sit Up', val: formatNumber(monthScore.sitUp, 1) },
                            { label: 'Shuttle Run', val: formatNumber(monthScore.shuttleRun, 1) },
                            { label: 'Baterai A', val: formatNumber(monthScore.bateraiA, 1) },
                            { label: 'Baterai B', val: formatNumber(monthScore.bateraiB, 2) },
                            {
                              label: `Total (${monthPred?.code || '-'})`,
                              val: formatNumber(monthScore.totalNilai, 2),
                              highlight: true,
                            },
                          ].map((cell) => (
                            <div
                              key={cell.label}
                              className="p-3 rounded-lg bg-slate-50 border border-slate-200/80"
                            >
                              <p className="text-[11px] text-slate-500 truncate">{cell.label}</p>
                              <p
                                className={`text-base font-bold font-mono tabular-nums mt-1 ${
                                  cell.highlight ? 'text-blue-700' : 'text-slate-900'
                                }`}
                              >
                                {cell.val}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-5 rounded-lg bg-slate-50 border border-slate-200/80 text-center text-xs text-slate-500">
                          Belum ada catatan nilai tes pada bulan {activeMonthObj.label}.
                        </div>
                      )}
                    </div>

                    <PerformanceCharts
                      students={visibleStudents}
                      selectedStudent={selectedStudent}
                      onSelectStudent={(s) => setSelectedStudentId(s.id)}
                      gradingSettings={gradingSettings}
                      activeMonth={activeMonth}
                      onSelectMonth={setActiveMonth}
                      hideStudentSelector={true}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              Riwayat Tes Garjas Bulanan
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Klik baris bulan untuk melihat rincian nilai dan grafik bulan tersebut.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDownloadStudentPdf(selectedStudent)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            Unduh PDF Rapot
                          </button>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                <th className="py-2.5 px-4 text-left font-semibold">Periode</th>
                                <th className="py-2.5 px-3 text-left font-semibold">Tanggal Tes</th>
                                <th className="py-2.5 px-3 text-right font-semibold">Bat. A</th>
                                <th className="py-2.5 px-3 text-right font-semibold">Bat. B</th>
                                <th className="py-2.5 px-4 text-right font-semibold">Total Garjas</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {pesertaPeriodMetas.map((m) => {
                                const g = selectedStudent.garjas[m.key];
                                const isActiveRow = activeMonth === m.key;
                                return (
                                  <tr
                                    key={m.key}
                                    onClick={() => setActiveMonth(m.key)}
                                    className={`cursor-pointer transition-colors ${
                                      isActiveRow ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                                      {m.label}
                                    </td>
                                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                                      {g ? formatTanggalTes(g.tanggalTes, m.key) : '-'}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                      {g ? formatNumber(g.bateraiA, 1) : '-'}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                      {g ? formatNumber(g.bateraiB, 2) : '-'}
                                    </td>
                                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-blue-700">
                                      {g ? formatNumber(g.totalNilai, 2) : '-'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <h3 className="text-base font-bold text-slate-900">
                            Catatan Pelatih Pembina
                          </h3>
                          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                            {selectedStudent.catatanPelatih || 'Belum ada catatan pembina untuk periode ini.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('rapot')}
                          className="w-full py-2 px-4 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                          Buka Pratinjau Rapot Lengkap
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">Siswa Bimbingan Aktif</p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                      {kpis.totalStudents}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {currentUser.pletonAssigned.join(', ')}
                    </p>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">Rata-rata Garjas Terakhir</p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1.5">
                      {formatNumber(kpis.avgLatest, 2)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Bat. A ({gradingSettings.bateraiAWeight}%) + Bat. B ({gradingSettings.bateraiBWeight}%)
                    </p>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">Progres Sep → Terakhir</p>
                    <p
                      className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
                        kpis.avgDelta >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {kpis.avgDelta >= 0 ? '+' : ''}
                      {formatNumber(kpis.avgDelta, 2)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Rata-rata kenaikan poin</p>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">
                      Memenuhi Target (≥ {gradingSettings.garjasPassingScore})
                    </p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                      {formatNumber(kpis.passRate, 0)}%
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {kpis.passingCount} dari {kpis.totalStudents} siswa
                    </p>
                  </div>
                </div>

                <PerformanceCharts
                  students={visibleStudents}
                  selectedStudent={selectedStudent}
                  onSelectStudent={(s) => setSelectedStudentId(s.id)}
                  gradingSettings={gradingSettings}
                  activeMonth={activeMonth}
                  onSelectMonth={setActiveMonth}
                />

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Ringkasan Peringkat Siswa Bimbingan
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Klik baris siswa untuk menampilkan grafik performa individu di atas atau buka rapot PDF.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        generateCohortSummaryPdf(
                          visibleStudents,
                          parseMonthKey(activeMonth).label,
                          activeUserName,
                          branding
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Unduh Rekap PDF
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="py-2.5 px-4 text-left font-semibold">Rank</th>
                          <th className="py-2.5 px-4 text-left font-semibold">Nama Siswa</th>
                          <th className="py-2.5 px-4 text-left font-semibold">Kat. / Program</th>
                          <th className="py-2.5 px-3 text-right font-semibold">Bat. A</th>
                          <th className="py-2.5 px-3 text-right font-semibold">Bat. B</th>
                          <th className="py-2.5 px-3 text-right font-semibold">Total Garjas</th>
                          <th className="py-2.5 px-3 text-right font-semibold">Progres</th>
                          <th className="py-2.5 px-3 text-right font-semibold">SKD</th>
                          <th className="py-2.5 px-4 text-right font-semibold">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleStudents.slice(0, 10).map((s) => {
                          const latest = getLatestGarjasScore(s);
                          const delta = getGarjasDelta(s);
                          const rank = monthRankings[s.id] || latest?.ranking;
                          const isSelected = selectedStudent?.id === s.id;
                          return (
                            <tr
                              key={s.id}
                              onClick={() => setSelectedStudentId(s.id)}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="py-2.5 px-4 font-mono font-semibold text-slate-700 tabular-nums">
                                {rank ? `#${rank}` : '-'}
                              </td>
                              <td className="py-2.5 px-4 font-semibold text-slate-900">
                                {s.nama}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600">
                                {s.kategori} · {s.targetProgram}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {latest ? formatNumber(latest.bateraiA, 1) : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {latest ? formatNumber(latest.bateraiB, 2) : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700 tabular-nums">
                                {latest ? formatNumber(latest.totalNilai, 2) : '-'}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                                  delta === null
                                    ? 'text-slate-400'
                                    : delta >= 0
                                      ? 'text-emerald-700'
                                      : 'text-red-600'
                                }`}
                              >
                                {delta === null
                                  ? '-'
                                  : `${delta >= 0 ? '+' : ''}${formatNumber(delta, 2)}`}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                                {s.akademik.totalSkd}
                              </td>
                              <td
                                className="py-2.5 px-4 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedStudentId(s.id);
                                    setActiveTab('rapot');
                                  }}
                                  className="text-blue-700 hover:text-blue-900 font-semibold"
                                >
                                  Rapot PDF
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ))}

          {/* TAB 2: GARJAS PUTRA */}
          {!isPeserta && activeTab === 'garjas_putra' && (
            <GarjasTableView
              kategori="PUTRA"
              students={visibleStudents}
              allStudents={students}
              selectedStudent={selectedStudent}
              onSelectStudent={(s) => setSelectedStudentId(s.id)}
              branding={branding}
              gradingSettings={gradingSettings}
              activeMonth={activeMonth}
              onChangeMonth={setActiveMonth}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              scopeFilter={scopeFilter}
              onChangeScope={setScopeFilter}
              myCount={myCohortStudents.filter((s) => s.kategori === 'PUTRA').length}
              allCount={students.filter((s) => s.kategori === 'PUTRA').length}
              canEditStudent={canEditStudent}
              onEditStudent={(s) => {
                setEditingStudent(s);
                setScoreModalOpen(true);
              }}
              onDeleteStudent={requestDeleteStudent}
              onOpenReport={(s) => {
                setSelectedStudentId(s.id);
                setActiveTab('rapot');
              }}
              onViewChart={handleViewStudentChart}
              onAddStudent={() => {
                setEditingStudent(null);
                setScoreModalOpen(true);
              }}
              onExportCategoryPdf={(list, label) =>
                generateCohortSummaryPdf(list, label, activeUserName, branding)
              }
            />
          )}

          {/* TAB 3: GARJAS PUTRI */}
          {!isPeserta && activeTab === 'garjas_putri' && (
            <GarjasTableView
              kategori="PUTRI"
              students={visibleStudents}
              allStudents={students}
              selectedStudent={selectedStudent}
              onSelectStudent={(s) => setSelectedStudentId(s.id)}
              branding={branding}
              gradingSettings={gradingSettings}
              activeMonth={activeMonth}
              onChangeMonth={setActiveMonth}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              scopeFilter={scopeFilter}
              onChangeScope={setScopeFilter}
              myCount={myCohortStudents.filter((s) => s.kategori === 'PUTRI').length}
              allCount={students.filter((s) => s.kategori === 'PUTRI').length}
              canEditStudent={canEditStudent}
              onEditStudent={(s) => {
                setEditingStudent(s);
                setScoreModalOpen(true);
              }}
              onDeleteStudent={requestDeleteStudent}
              onOpenReport={(s) => {
                setSelectedStudentId(s.id);
                setActiveTab('rapot');
              }}
              onViewChart={handleViewStudentChart}
              onAddStudent={() => {
                setEditingStudent(null);
                setScoreModalOpen(true);
              }}
              onExportCategoryPdf={(list, label) =>
                generateCohortSummaryPdf(list, label, activeUserName, branding)
              }
            />
          )}

          {/* TAB 4: SELEKSI KOMPETENSI DASAR (SKD) */}
          {!isPeserta && activeTab === 'skd' && (
            <SkdAndSelectionView
              mode="skd"
              students={visibleStudents}
              selectedStudent={selectedStudent}
              onSelectStudent={(s) => setSelectedStudentId(s.id)}
              gradingSettings={gradingSettings}
              isParticipantView={isPeserta}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              scopeFilter={scopeFilter}
              onChangeScope={setScopeFilter}
              myCount={myCohortStudents.length}
              allCount={students.length}
              canEditStudent={canEditStudent}
              onEditStudent={(s) => {
                setEditingStudent(s);
                setScoreModalOpen(true);
              }}
              onOpenReport={(s) => {
                setSelectedStudentId(s.id);
                setActiveTab('rapot');
              }}
              onViewChart={handleViewStudentChart}
            />
          )}

          {/* TAB 5: SELEKSI LANJUTAN & AKHIR */}
          {activeTab === 'seleksi' && (
            <SkdAndSelectionView
              mode="seleksi"
              students={visibleStudents}
              selectedStudent={selectedStudent}
              onSelectStudent={(s) => setSelectedStudentId(s.id)}
              gradingSettings={gradingSettings}
              isParticipantView={isPeserta}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              scopeFilter={scopeFilter}
              onChangeScope={setScopeFilter}
              myCount={myCohortStudents.length}
              allCount={students.length}
              canEditStudent={canEditStudent}
              onEditStudent={(s) => {
                setEditingStudent(s);
                setScoreModalOpen(true);
              }}
              onOpenReport={(s) => {
                setSelectedStudentId(s.id);
                setActiveTab('rapot');
              }}
              onViewChart={handleViewStudentChart}
            />
          )}

          {/* TAB 6: RAPOT & UNDUH PDF */}
          {activeTab === 'rapot' && (
            <ReportCardPreview
              students={visibleStudents}
              selectedStudent={selectedStudent}
              branding={branding}
              gradingSettings={gradingSettings}
              isParticipantView={isPeserta}
              onSelectStudent={(s) => setSelectedStudentId(s.id)}
              onDownloadPdf={handleDownloadStudentPdf}
              onSavePdfToDrive={requestSavePdfToDrive}
              onOpenEmailModal={(s) => setEmailModalStudent(s)}
            />
          )}

          {/* TAB 7: SINKRONISASI GOOGLE SHEETS */}
          {!isPeserta && activeTab === 'sheets' && (
            <SheetsSyncView
              hasGoogleToken={hasGoogleToken}
              googleEmail={googleUser?.email || null}
              sheetState={sheetState}
              students={students}
              coaches={coachesAsRules}
              onConnectGoogle={handleConnectGoogleWorkspace}
              onOpenPicker={() => {
                if (!hasGoogleToken) {
                  showToast('error', 'Silakan Sign in with Google terlebih dahulu.');
                  return;
                }
                setSheetPickerOpen(true);
              }}
              onCreateNewSheet={requestCreateNewSheet}
              onPullSheet={handlePullFromSheet}
              onPushSheet={requestSyncToSheet}
            />
          )}

          {/* TAB 8: PENGATURAN USER */}
          {activeTab === 'users' && (
            <UserManagementPanel
              currentUser={currentUser}
              users={users}
              students={students}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={requestDeleteUser}
              onAssignStudentCoach={handleAssignStudentCoach}
            />
          )}

          {/* TAB 9: PENGATURAN NAMA & LOGO */}
          {!isPeserta && activeTab === 'branding' && (
            <BrandingSettingsView
              branding={branding}
              canEdit={currentUser.role === 'KEPALA_LEMBAGA'}
              onSaveBranding={handleSaveBranding}
            />
          )}

          {/* TAB 10: PENGATURAN NILAI */}
          {!isPeserta && activeTab === 'grading' && (
            <GradingSettingsView
              settings={gradingSettings}
              canEdit={currentUser.role !== 'PELATIH_JASMANI'}
              onSaveSettings={handleSaveGrading}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <SheetPickerModal
        isOpen={!isPeserta && sheetPickerOpen}
        onClose={() => setSheetPickerOpen(false)}
        onFetchSpreadsheets={async () => {
          const token = await requireToken();
          if (!token) return [];
          return listUserSpreadsheets(token);
        }}
        onSelectSpreadsheet={handleSelectExistingSheet}
        onCreateNewSpreadsheet={requestCreateNewSheet}
        currentSpreadsheetId={sheetState.spreadsheetId}
      />

      <ScoreInputModal
        isOpen={!isPeserta && scoreModalOpen}
        onClose={() => setScoreModalOpen(false)}
        student={editingStudent}
        defaultMonth={activeMonth}
        coachEmail={activeUserEmail}
        coachName={activeUserName}
        availablePletons={
          currentUser.pletonAssigned[0] === 'ALL'
            ? ['Pleton Garuda (Putra)', 'Pleton Rajawali (Putra)', 'Pleton Srikandi (Putri)']
            : currentUser.pletonAssigned
        }
        gradingSettings={gradingSettings}
        onSave={handleSaveStudent}
      />

      <EmailReportModal
        isOpen={Boolean(emailModalStudent)}
        onClose={() => setEmailModalStudent(null)}
        student={emailModalStudent}
        onRequestSend={handleRequestEmailSend}
      />

      <ConfirmActionModal
        config={confirmConfig}
        onClose={() => setConfirmConfig(null)}
      />
    </div>
  );
}
