import {
  BrandingSettings,
  CoachRole,
  GradingSettings,
  StudentRecord,
  UserAccount,
} from '../types/rapot';

let inMemorySessionToken: string | null = null;

export function setSessionToken(token: string | null) {
  inMemorySessionToken = token;
}

export function getSessionToken(): string | null {
  return inMemorySessionToken;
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
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export async function fetchAuthStatus(): Promise<{
  requiresInitialSetup: boolean;
  hasEnvPasscode: boolean;
  branding: BrandingSettings;
}> {
  return apiFetch('/api/auth/status');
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
  const res = await apiFetch<{ token: string; user: UserAccount; isDemo: boolean }>(
    '/api/auth/demo-login',
    {
      method: 'POST',
      body: JSON.stringify({ role: demoRole }),
    }
  );
  setSessionToken(res.token);
  return res;
}

export async function resetDemoWorkspace(): Promise<{
  user: UserAccount;
  users: UserAccount[];
  branding: BrandingSettings;
  gradingSettings: GradingSettings;
  students: StudentRecord[];
  isDemo: boolean;
}> {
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
  return apiFetch('/api/bootstrap');
}

export async function saveStudentsToServer(
  students: StudentRecord[]
): Promise<{ students: StudentRecord[] }> {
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
  return apiFetch(`/api/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteUserAccount(id: string): Promise<{ users: UserAccount[] }> {
  return apiFetch(`/api/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function saveBrandingSettings(
  branding: BrandingSettings
): Promise<{ branding: BrandingSettings }> {
  return apiFetch('/api/settings/branding', {
    method: 'PUT',
    body: JSON.stringify(branding),
  });
}

export async function saveGradingSettings(
  settings: GradingSettings
): Promise<{ gradingSettings: GradingSettings; students: StudentRecord[] }> {
  return apiFetch('/api/settings/grading', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}
