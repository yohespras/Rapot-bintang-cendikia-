import { buildInitialStudents } from '../data/bintangCendekiaData';
import {
  BrandingSettings,
  CoachRole,
  GradingSettings,
  StudentRecord,
  UserAccount,
} from '../types/rapot';
import {
  DEFAULT_BRANDING,
  DEFAULT_GRADING_SETTINGS,
  recalculateAllStudentsWithSettings,
} from '../utils/calculations';

let inMemorySessionToken: string | null = null;

interface LocalDemoSandbox {
  users: UserAccount[];
  branding: BrandingSettings;
  gradingSettings: GradingSettings;
  students: StudentRecord[];
  activeUserId: string;
}

let localDemoSandbox: LocalDemoSandbox | null = null;

function createLocalDemoSandbox(role: 'ADMIN' | 'PELATIH' | 'PESERTA' = 'ADMIN'): LocalDemoSandbox {
  const now = new Date().toISOString();
  const users: UserAccount[] = [
    {
      id: 'demo-admin',
      username: 'demo.admin',
      nama: 'KRT. Wijanarko Yudha Pradana, S.Psi., M.Pd.',
      email: 'wijanarko@bintangcendekia.id',
      jabatan: 'Kepala Lembaga (Demo Admin)',
      role: 'KEPALA_LEMBAGA',
      pletonAssigned: ['ALL'],
      kategoriFokus: 'SEMUA',
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'demo-pelatih',
      username: 'demo.pelatih',
      nama: 'Pelatih Hendra Kusuma',
      email: 'pelatih.putra1@bintangcendekia.id',
      jabatan: 'Pelatih Jasmani Putra (Demo Pelatih)',
      role: 'PELATIH_JASMANI',
      pletonAssigned: ['Pleton Garuda (Putra)'],
      kategoriFokus: 'PUTRA',
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'demo-peserta',
      username: 'demo.peserta',
      nama: 'SADEWA M. A.',
      email: 'sadewa.ma@student.bintangcendekia.id',
      jabatan: 'Peserta Bimbingan · Pleton Garuda (Putra)',
      role: 'PESERTA',
      pletonAssigned: ['Pleton Garuda (Putra)'],
      kategoriFokus: 'PUTRA',
      studentId: 'bc-004',
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'demo-pelatih-putri',
      username: 'demo.pelatih.putri',
      nama: 'Pelatih Ratna Sari Dewi',
      email: 'pelatih.putri@bintangcendekia.id',
      jabatan: 'Pelatih Jasmani Putri (Pleton Srikandi)',
      role: 'PELATIH_JASMANI',
      pletonAssigned: ['Pleton Srikandi (Putri)'],
      kategoriFokus: 'PUTRI',
      isDemo: true,
      createdAt: now,
    },
  ];

  const activeUserId =
    role === 'ADMIN' ? 'demo-admin' : role === 'PELATIH' ? 'demo-pelatih' : 'demo-peserta';

  return {
    users,
    branding: { ...DEFAULT_BRANDING },
    gradingSettings: { ...DEFAULT_GRADING_SETTINGS },
    students: buildInitialStudents('pelatih.putra1@bintangcendekia.id', 'Pelatih Hendra Kusuma'),
    activeUserId,
  };
}

function isLocalDemoSession(): boolean {
  return Boolean(inMemorySessionToken && inMemorySessionToken.startsWith('local-demo:'));
}

function getLocalSandboxUser(sandbox: LocalDemoSandbox): UserAccount {
  return sandbox.users.find((u) => u.id === sandbox.activeUserId) || sandbox.users[0];
}

function buildLocalDemoBootstrap(sandbox: LocalDemoSandbox) {
  const currentUser = getLocalSandboxUser(sandbox);
  const isAdmin = currentUser.role === 'KEPALA_LEMBAGA';
  const isPeserta = currentUser.role === 'PESERTA';

  const scopedStudents = isPeserta
    ? sandbox.students.filter(
        (s) =>
          (currentUser.studentId && s.id === currentUser.studentId) ||
          s.emailSiswa.toLowerCase() === currentUser.email.toLowerCase()
      )
    : sandbox.students;

  return {
    user: currentUser,
    users: isAdmin ? sandbox.users : [currentUser],
    branding: sandbox.branding,
    gradingSettings: sandbox.gradingSettings,
    students: scopedStudents,
    isDemo: true,
  };
}

export function setSessionToken(token: string | null) {
  inMemorySessionToken = token;
  if (!token) {
    localDemoSandbox = null;
  }
}

export function getSessionToken(): string | null {
  return inMemorySessionToken;
}

class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (inMemorySessionToken) {
    headers.Authorization = `Bearer ${inMemorySessionToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new ApiHttpError(data?.error || `Permintaan gagal (${res.status})`, res.status);
  }
  return data as T;
}

export async function fetchAuthStatus(): Promise<{
  requiresInitialSetup: boolean;
  hasEnvPasscode: boolean;
  branding: BrandingSettings;
}> {
  try {
    return await apiFetch('/api/auth/status');
  } catch {
    // Graceful fallback when deployed on static-only hosting without /api
    return {
      requiresInitialSetup: false,
      hasEnvPasscode: false,
      branding: { ...DEFAULT_BRANDING },
    };
  }
}

export async function setupInitialAdmin(payload: {
  username: string;
  password: string;
  nama: string;
  email: string;
}): Promise<{ token: string; user: UserAccount }> {
  const res = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/setup-admin', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setSessionToken(res.token);
  return res;
}

export async function loginWithCredentials(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; user: UserAccount }> {
  const res = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setSessionToken(res.token);
  return res;
}

export async function loginDemoRole(
  demoRole: 'ADMIN' | 'PELATIH' | 'PESERTA'
): Promise<{ token: string; user: UserAccount; isDemo: boolean }> {
  try {
    const res = await apiFetch<{ token: string; user: UserAccount; isDemo: boolean }>(
      '/api/auth/demo-login',
      {
        method: 'POST',
        body: JSON.stringify({ role: demoRole }),
      }
    );
    if (res && res.token && res.user) {
      localDemoSandbox = null;
      setSessionToken(res.token);
      return res;
    }
    throw new ApiHttpError('Respon server demo tidak lengkap.', 502);
  } catch (err) {
    // Fallback to in-browser Demo Sandbox if backend /api/* is unavailable (e.g., static Vercel deploy or serverless cold miss)
    const shouldFallback =
      !(err instanceof ApiHttpError) || err.status === 404 || err.status >= 500;
    if (!shouldFallback) {
      throw err;
    }

    if (!localDemoSandbox) {
      localDemoSandbox = createLocalDemoSandbox(demoRole);
    } else {
      localDemoSandbox.activeUserId =
        demoRole === 'ADMIN'
          ? 'demo-admin'
          : demoRole === 'PELATIH'
            ? 'demo-pelatih'
            : 'demo-peserta';
    }
    const token = `local-demo:${demoRole}`;
    inMemorySessionToken = token;
    return {
      token,
      user: getLocalSandboxUser(localDemoSandbox),
      isDemo: true,
    };
  }
}

export async function resetDemoWorkspace(): Promise<{
  user: UserAccount;
  users: UserAccount[];
  branding: BrandingSettings;
  gradingSettings: GradingSettings;
  students: StudentRecord[];
  isDemo: boolean;
}> {
  if (isLocalDemoSession()) {
    const roleTag = (inMemorySessionToken?.split(':')[1] || 'ADMIN') as
      | 'ADMIN'
      | 'PELATIH'
      | 'PESERTA';
    localDemoSandbox = createLocalDemoSandbox(roleTag);
    return buildLocalDemoBootstrap(localDemoSandbox);
  }
  return apiFetch('/api/demo/reset', {
    method: 'POST',
  });
}

export async function fetchBootstrapData(): Promise<{
  user: UserAccount;
  users: UserAccount[];
  branding: BrandingSettings;
  gradingSettings: GradingSettings;
  students: StudentRecord[];
  isDemo: boolean;
}> {
  if (isLocalDemoSession() && localDemoSandbox) {
    return buildLocalDemoBootstrap(localDemoSandbox);
  }
  return apiFetch('/api/bootstrap');
}

export async function saveStudentsToServer(
  students: StudentRecord[]
): Promise<{ students: StudentRecord[] }> {
  if (isLocalDemoSession() && localDemoSandbox) {
    const currentUser = getLocalSandboxUser(localDemoSandbox);
    if (currentUser.role === 'PESERTA') {
      throw new Error('Akun Peserta hanya memiliki akses lihat dan unduh rapot.');
    }
    if (currentUser.role === 'PELATIH_JASMANI') {
      const existingMap = new Map(localDemoSandbox.students.map((s) => [s.id, s]));
      const allowedPletons = new Set(currentUser.pletonAssigned);
      const isOwnedByCoach = (s: StudentRecord) =>
        s.pelatihEmail.toLowerCase() === currentUser.email.toLowerCase() ||
        allowedPletons.has(s.pleton);
      const merged: StudentRecord[] = [];
      const seen = new Set<string>();
      for (const item of students) {
        seen.add(item.id);
        const old = existingMap.get(item.id);
        if (!old) {
          merged.push({
            ...item,
            pelatihEmail: currentUser.email,
            pelatihNama: currentUser.nama,
            pleton: allowedPletons.has(item.pleton)
              ? item.pleton
              : currentUser.pletonAssigned[0] || item.pleton,
          });
        } else if (isOwnedByCoach(old)) {
          merged.push(item);
        } else {
          merged.push(old);
        }
      }
      for (const old of localDemoSandbox.students) {
        if (!seen.has(old.id) && !isOwnedByCoach(old)) {
          merged.push(old);
        }
      }
      localDemoSandbox.students = merged;
    } else {
      localDemoSandbox.students = students;
    }
    return { students: localDemoSandbox.students };
  }

  return apiFetch('/api/students', {
    method: 'PUT',
    body: JSON.stringify({ students }),
  });
}

export async function createUserAccount(payload: {
  username: string;
  password: string;
  nama: string;
  email: string;
  jabatan: string;
  role: CoachRole;
  pletonAssigned: string[];
  kategoriFokus: 'PUTRA' | 'PUTRI' | 'SEMUA';
  studentId?: string;
}): Promise<{ user: UserAccount; users: UserAccount[] }> {
  if (isLocalDemoSession() && localDemoSandbox) {
    const currentUser = getLocalSandboxUser(localDemoSandbox);
    if (currentUser.role !== 'KEPALA_LEMBAGA') {
      throw new Error('Hanya Kepala Lembaga yang dapat menambah user baru.');
    }
    const created: UserAccount = {
      id: `demo-user-${Date.now().toString(36)}`,
      username: payload.username.trim().toLowerCase(),
      nama: payload.nama.trim(),
      email: payload.email.trim().toLowerCase(),
      jabatan: payload.jabatan.trim() || 'Pelatih Pembina',
      role: payload.role,
      pletonAssigned: payload.pletonAssigned,
      kategoriFokus: payload.kategoriFokus,
      studentId: payload.studentId,
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
    localDemoSandbox.users.push(created);
    return { user: created, users: [...localDemoSandbox.users] };
  }

  return apiFetch('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateUserAccount(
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
): Promise<{ user: UserAccount; users: UserAccount[] }> {
  if (isLocalDemoSession() && localDemoSandbox) {
    const idx = localDemoSandbox.users.findIndex((u) => u.id === id);
    if (idx === -1) throw new Error('User tidak ditemukan.');
    const updated: UserAccount = {
      ...localDemoSandbox.users[idx],
      ...(payload.nama ? { nama: payload.nama } : {}),
      ...(payload.email ? { email: payload.email } : {}),
      ...(payload.jabatan ? { jabatan: payload.jabatan } : {}),
      ...(payload.role ? { role: payload.role } : {}),
      ...(payload.pletonAssigned ? { pletonAssigned: payload.pletonAssigned } : {}),
      ...(payload.kategoriFokus ? { kategoriFokus: payload.kategoriFokus } : {}),
      ...(payload.studentId !== undefined ? { studentId: payload.studentId } : {}),
    };
    localDemoSandbox.users[idx] = updated;
    return { user: updated, users: [...localDemoSandbox.users] };
  }

  return apiFetch(`/api/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteUserAccount(id: string): Promise<{ users: UserAccount[] }> {
  if (isLocalDemoSession() && localDemoSandbox) {
    localDemoSandbox.users = localDemoSandbox.users.filter((u) => u.id !== id);
    return { users: [...localDemoSandbox.users] };
  }
  return apiFetch(`/api/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function saveBrandingSettings(
  branding: BrandingSettings
): Promise<{ branding: BrandingSettings }> {
  if (isLocalDemoSession() && localDemoSandbox) {
    localDemoSandbox.branding = { ...branding };
    return { branding: localDemoSandbox.branding };
  }
  return apiFetch('/api/settings/branding', {
    method: 'PUT',
    body: JSON.stringify(branding),
  });
}

export async function saveGradingSettings(
  settings: GradingSettings
): Promise<{ gradingSettings: GradingSettings; students: StudentRecord[] }> {
  if (isLocalDemoSession() && localDemoSandbox) {
    localDemoSandbox.gradingSettings = { ...settings };
    localDemoSandbox.students = recalculateAllStudentsWithSettings(
      localDemoSandbox.students,
      settings
    );
    return {
      gradingSettings: localDemoSandbox.gradingSettings,
      students: localDemoSandbox.students,
    };
  }
  return apiFetch('/api/settings/grading', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}
