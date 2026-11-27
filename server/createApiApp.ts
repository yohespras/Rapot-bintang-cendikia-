import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { buildInitialStudents } from '../src/data/bintangCendekiaData.ts';
import type {
  BrandingSettings,
  CoachRole,
  GradingSettings,
  StudentRecord,
  UserAccount,
} from '../src/types/rapot.ts';
import {
  DEFAULT_BRANDING,
  DEFAULT_GRADING_SETTINGS,
  recalculateAllStudentsWithSettings,
} from '../src/utils/calculations.ts';

dotenv.config();

export interface StoredUser extends UserAccount {
  passwordHash: string;
}

export interface AppStore {
  adminClaimed: boolean;
  users: StoredUser[];
  branding: BrandingSettings;
  gradingSettings: GradingSettings;
  students: StudentRecord[];
}

function resolveDataDir(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'bintang-cendekia-data');
  }
  return path.resolve(process.cwd(), '.data');
}

const DATA_DIR = resolveDataDir();
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function resolveSessionSecret(): string {
  const configured = (process.env.SESSION_SECRET || '').trim();
  if (configured) return configured;

  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const deploymentSeed =
      process.env.VERCEL_PROJECT_ID ||
      process.env.VERCEL_GIT_REPO_ID ||
      process.env.VERCEL_URL ||
      os.hostname();
    return crypto.createHash('sha256').update(`bc-session:${deploymentSeed}`).digest('hex');
  }

  const secretPath = path.join(DATA_DIR, '.session-secret');
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = resolveSessionSecret();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function signToken(payload: {
  userId: string;
  username: string;
  role: CoachRole;
  isDemo?: boolean;
}): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): {
  userId: string;
  username: string;
  role: CoachRole;
  isDemo: boolean;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return {
      userId: parsed.userId,
      username: parsed.username,
      role: parsed.role,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

function sanitizeUser(u: StoredUser, isDemo = false): UserAccount {
  return {
    id: u.id,
    username: u.username,
    nama: u.nama,
    email: u.email,
    jabatan: u.jabatan,
    role: u.role,
    pletonAssigned: u.pletonAssigned,
    kategoriFokus: u.kategoriFokus,
    studentId: u.studentId,
    isDemo,
    createdAt: u.createdAt,
  };
}

function createDemoStore(): AppStore {
  const now = new Date().toISOString();
  const demoUsers: StoredUser[] = [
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
      passwordHash: '',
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
      passwordHash: '',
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
      passwordHash: '',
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
      passwordHash: '',
      createdAt: now,
    },
  ];

  return {
    adminClaimed: true,
    users: demoUsers,
    branding: { ...DEFAULT_BRANDING },
    gradingSettings: { ...DEFAULT_GRADING_SETTINGS },
    students: buildInitialStudents('pelatih.putra1@bintangcendekia.id', 'Pelatih Hendra Kusuma'),
  };
}

function loadStore(): AppStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as AppStore;
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh store if read fails
  }

  const initial: AppStore = {
    adminClaimed: false,
    users: [],
    branding: { ...DEFAULT_BRANDING },
    gradingSettings: { ...DEFAULT_GRADING_SETTINGS },
    students: buildInitialStudents('pelatih.putra1@bintangcendekia.id', 'Pelatih Hendra Kusuma'),
  };
  saveStore(initial);
  return initial;
}

function saveStore(store: AppStore) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Keep operating with in-memory store if filesystem is read-only
  }
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function isValidImageDataUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  if (val.length > 2_500_000) return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val);
}

function scopeBootstrapForUser(targetStore: AppStore, currentUser: StoredUser, isDemo: boolean) {
  const isAdmin = currentUser.role === 'KEPALA_LEMBAGA';
  const isPeserta = currentUser.role === 'PESERTA';

  const sanitizedUsers = isAdmin
    ? targetStore.users.map((u) => sanitizeUser(u, isDemo))
    : [sanitizeUser(currentUser, isDemo)];

  let scopedStudents = targetStore.students;
  if (isPeserta) {
    scopedStudents = targetStore.students.filter(
      (s) =>
        (currentUser.studentId && s.id === currentUser.studentId) ||
        s.emailSiswa.toLowerCase() === currentUser.email.toLowerCase()
    );
  }

  return {
    user: sanitizeUser(currentUser, isDemo),
    users: sanitizedUsers,
    branding: targetStore.branding,
    gradingSettings: targetStore.gradingSettings,
    students: scopedStudents,
    isDemo,
  };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const store = loadStore();
  let demoStore = createDemoStore();

  // Auth status & public branding for Login Screen
  app.get('/api/auth/status', (_req, res) => {
    const envPass = getEnvAdminPasscode();
    const hasAdminUser = store.users.some((u) => u.role === 'KEPALA_LEMBAGA');
    res.json({
      requiresInitialSetup: !store.adminClaimed && !hasAdminUser && !envPass,
      hasEnvPasscode: Boolean(envPass),
      branding: store.branding,
    });
  });

  // First-run Administrator setup/claim route (locks once claimed)
  app.post('/api/auth/setup-admin', (req, res) => {
    const envPass = getEnvAdminPasscode();
    const hasAdminUser = store.users.some((u) => u.role === 'KEPALA_LEMBAGA');
    if (store.adminClaimed || hasAdminUser || envPass) {
      return res.status(403).json({
        error: 'Akun administrator sudah diaktifkan. Silakan login menggunakan username dan password.',
      });
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      return res.status(400).json({
        error: 'Username minimal 3 karakter (hanya huruf kecil, angka, titik, garis bawah, atau hubung).',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    const adminUser: StoredUser = {
      id: 'user-kepala',
      username,
      nama: nama || 'KRT. Wijanarko Yudha Pradana, S.Psi., M.Pd.',
      email: email || `${username}@bintangcendekia.id`,
      jabatan: 'Kepala Lembaga / Administrator',
      role: 'KEPALA_LEMBAGA',
      pletonAssigned: ['ALL'],
      kategoriFokus: 'SEMUA',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    store.users.push(adminUser);
    store.adminClaimed = true;
    saveStore(store);

    const token = signToken({
      userId: adminUser.id,
      username: adminUser.username,
      role: adminUser.role,
      isDemo: false,
    });

    return res.json({
      token,
      user: sanitizeUser(adminUser, false),
    });
  });

  // Sandboxed Demo Login for Admin, Pelatih, and Peserta
  app.post('/api/auth/demo-login', (req, res) => {
    const requested = typeof req.body?.role === 'string' ? req.body.role.toUpperCase() : '';
    const targetId =
      requested === 'ADMIN'
        ? 'demo-admin'
        : requested === 'PELATIH'
          ? 'demo-pelatih'
          : requested === 'PESERTA'
            ? 'demo-peserta'
            : null;

    if (!targetId) {
      return res.status(400).json({ error: 'Peran demo tidak valid. Pilih ADMIN, PELATIH, atau PESERTA.' });
    }

    const demoUser = demoStore.users.find((u) => u.id === targetId);
    if (!demoUser) {
      demoStore = createDemoStore();
    }
    const resolvedUser = demoStore.users.find((u) => u.id === targetId)!;

    const token = signToken({
      userId: resolvedUser.id,
      username: resolvedUser.username,
      role: resolvedUser.role,
      isDemo: true,
    });

    return res.json({
      token,
      user: sanitizeUser(resolvedUser, true),
      isDemo: true,
    });
  });

  // Username & Password Login (Production store)
  app.post('/api/auth/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Username dan password wajib diisi.' });
    }

    const envPass = getEnvAdminPasscode();

    if (envPass && username === 'admin') {
      const envBuf = Buffer.from(envPass);
      const passBuf = Buffer.from(password);
      if (envBuf.length === passBuf.length && crypto.timingSafeEqual(envBuf, passBuf)) {
        let adminUser = store.users.find((u) => u.role === 'KEPALA_LEMBAGA');
        if (!adminUser) {
          adminUser = {
            id: 'user-kepala',
            username: 'admin',
            nama: store.branding.headName,
            email: 'admin@bintangcendekia.id',
            jabatan: 'Kepala Lembaga / Administrator',
            role: 'KEPALA_LEMBAGA',
            pletonAssigned: ['ALL'],
            kategoriFokus: 'SEMUA',
            passwordHash: hashPassword(password),
            createdAt: new Date().toISOString(),
          };
          store.users.push(adminUser);
          store.adminClaimed = true;
          saveStore(store);
        }
        const token = signToken({
          userId: adminUser.id,
          username: adminUser.username,
          role: adminUser.role,
          isDemo: false,
        });
        return res.json({ token, user: sanitizeUser(adminUser, false) });
      }
    }

    const found = store.users.find((u) => u.username.toLowerCase() === username);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return res.status(401).json({ error: 'Username atau password tidak valid.' });
    }

    const token = signToken({
      userId: found.id,
      username: found.username,
      role: found.role,
      isDemo: false,
    });
    return res.json({ token, user: sanitizeUser(found, false) });
  });

  // Auth middleware for protected API routes (isolates real store vs sandboxed demo store)
  const requireAuth: express.RequestHandler = (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const verified = token ? verifyToken(token) : null;
    if (!verified) {
      return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir.' });
    }

    const targetStore = verified.isDemo ? demoStore : store;
    const currentUser = targetStore.users.find((u) => u.id === verified.userId);
    if (!currentUser) {
      return res.status(401).json({ error: 'Akun pengguna tidak ditemukan.' });
    }

    (req as any).currentUser = currentUser;
    (req as any).isDemo = verified.isDemo;
    (req as any).targetStore = targetStore;
    next();
  };

  // Reset sandboxed demo workspace (demo sessions only)
  app.post('/api/demo/reset', requireAuth, (req, res) => {
    const isDemo = Boolean((req as any).isDemo);
    const currentUser = (req as any).currentUser as StoredUser;
    if (!isDemo) {
      return res.status(403).json({ error: 'Reset demo hanya tersedia pada sesi Mode Demo.' });
    }
    demoStore = createDemoStore();
    const freshUser = demoStore.users.find((u) => u.id === currentUser.id) || demoStore.users[0];
    return res.json(scopeBootstrapForUser(demoStore, freshUser, true));
  });

  // Bootstrap full app data for authenticated user
  app.get('/api/bootstrap', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;
    return res.json(scopeBootstrapForUser(targetStore, currentUser, isDemo));
  });

  // Update students (enforces role/pleton access on server)
  app.put('/api/students', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;

    if (currentUser.role === 'PESERTA') {
      return res.status(403).json({ error: 'Akun Peserta hanya memiliki akses lihat dan unduh rapot.' });
    }

    const incoming = req.body?.students;
    if (!Array.isArray(incoming)) {
      return res.status(400).json({ error: 'Format data siswa tidak valid.' });
    }

    if (currentUser.role === 'PELATIH_JASMANI') {
      const existingMap = new Map(targetStore.students.map((s) => [s.id, s]));
      const allowedPletons = new Set(currentUser.pletonAssigned);
      const isOwnedByCoach = (s: StudentRecord) =>
        s.pelatihEmail.toLowerCase() === currentUser.email.toLowerCase() ||
        allowedPletons.has(s.pleton);

      const merged: StudentRecord[] = [];
      const seen = new Set<string>();

      for (const item of incoming as StudentRecord[]) {
        if (!item || typeof item.id !== 'string') continue;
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

      for (const old of targetStore.students) {
        if (!seen.has(old.id) && !isOwnedByCoach(old)) {
          merged.push(old);
        }
      }

      targetStore.students = merged;
    } else {
      targetStore.students = incoming;
    }

    if (!isDemo) {
      saveStore(targetStore);
    }
    return res.json({ students: targetStore.students });
  });

  // User Management CRUD (Pengaturan User)
  app.get('/api/users', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;
    if (currentUser.role !== 'KEPALA_LEMBAGA') {
      return res.json({ users: [sanitizeUser(currentUser, isDemo)] });
    }
    return res.json({ users: targetStore.users.map((u) => sanitizeUser(u, isDemo)) });
  });

  app.post('/api/users', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;

    if (currentUser.role !== 'KEPALA_LEMBAGA') {
      return res.status(403).json({ error: 'Hanya Kepala Lembaga yang dapat menambah user baru.' });
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const jabatan = typeof req.body?.jabatan === 'string' ? req.body.jabatan.trim() : '';
    const role: CoachRole =
      req.body?.role === 'KEPALA_LEMBAGA' ||
      req.body?.role === 'PELATIH_AKADEMIK' ||
      req.body?.role === 'PESERTA'
        ? req.body.role
        : 'PELATIH_JASMANI';
    const pletonAssigned = Array.isArray(req.body?.pletonAssigned)
      ? req.body.pletonAssigned.filter((x: unknown): x is string => typeof x === 'string')
      : ['Pleton Garuda (Putra)'];
    const kategoriFokus =
      req.body?.kategoriFokus === 'PUTRA' || req.body?.kategoriFokus === 'PUTRI'
        ? req.body.kategoriFokus
        : 'SEMUA';
    const studentId =
      role === 'PESERTA' && typeof req.body?.studentId === 'string' && req.body.studentId.trim()
        ? req.body.studentId.trim()
        : undefined;

    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      return res.status(400).json({ error: 'Username minimal 3 karakter (alfanumerik/._-).' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }
    if (!nama) {
      return res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
    }
    if (targetStore.users.some((u) => u.username.toLowerCase() === username)) {
      return res.status(409).json({ error: `Username "${username}" sudah digunakan.` });
    }

    const linkedStudent = studentId
      ? targetStore.students.find((s) => s.id === studentId)
      : undefined;

    const created: StoredUser = {
      id: `user-${Date.now().toString(36)}`,
      username,
      nama,
      email: email || linkedStudent?.emailSiswa || `${username}@bintangcendekia.id`,
      jabatan:
        jabatan ||
        (role === 'KEPALA_LEMBAGA'
          ? 'Kepala Lembaga'
          : role === 'PESERTA'
            ? `Peserta · ${linkedStudent?.pleton || pletonAssigned[0] || ''}`
            : 'Pelatih Pembina'),
      role,
      pletonAssigned:
        role === 'PELATIH_JASMANI'
          ? pletonAssigned
          : role === 'PESERTA'
            ? [linkedStudent?.pleton || pletonAssigned[0] || 'Pleton Garuda (Putra)']
            : ['ALL'],
      kategoriFokus:
        role === 'PELATIH_JASMANI'
          ? kategoriFokus
          : role === 'PESERTA'
            ? linkedStudent?.kategori || kategoriFokus
            : 'SEMUA',
      studentId: linkedStudent?.id || studentId,
      isDemo,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    targetStore.users.push(created);
    if (!isDemo) {
      saveStore(targetStore);
    }
    return res.status(201).json({
      user: sanitizeUser(created, isDemo),
      users: targetStore.users.map((u) => sanitizeUser(u, isDemo)),
    });
  });

  app.patch('/api/users/:id', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;
    const targetId = req.params.id;
    const isSelf = currentUser.id === targetId;

    if (currentUser.role !== 'KEPALA_LEMBAGA' && !isSelf) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin mengubah akun ini.' });
    }

    const idx = targetStore.users.findIndex((u) => u.id === targetId);
    if (idx === -1) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    const target = targetStore.users[idx];
    const nextNama = typeof req.body?.nama === 'string' && req.body.nama.trim() ? req.body.nama.trim() : target.nama;
    const nextEmail = typeof req.body?.email === 'string' && req.body.email.trim() ? req.body.email.trim().toLowerCase() : target.email;
    const nextJabatan = typeof req.body?.jabatan === 'string' && req.body.jabatan.trim() ? req.body.jabatan.trim() : target.jabatan;

    let nextPasswordHash = target.passwordHash;
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0) {
      if (isDemo) {
        return res.status(400).json({
          error: 'Penggantian password dinonaktifkan pada Mode Demo. Gunakan login resmi untuk mengatur password.',
        });
      }
      if (req.body.newPassword.length < 6) {
        return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      }
      nextPasswordHash = hashPassword(req.body.newPassword);
    }

    let nextRole = target.role;
    let nextPleton = target.pletonAssigned;
    let nextKategori = target.kategoriFokus;
    let nextStudentId = target.studentId;

    if (currentUser.role === 'KEPALA_LEMBAGA') {
      if (
        req.body?.role === 'KEPALA_LEMBAGA' ||
        req.body?.role === 'PELATIH_JASMANI' ||
        req.body?.role === 'PELATIH_AKADEMIK' ||
        req.body?.role === 'PESERTA'
      ) {
        nextRole = req.body.role;
      }
      if (Array.isArray(req.body?.pletonAssigned)) {
        nextPleton = req.body.pletonAssigned.filter((x: unknown): x is string => typeof x === 'string');
      }
      if (
        req.body?.kategoriFokus === 'PUTRA' ||
        req.body?.kategoriFokus === 'PUTRI' ||
        req.body?.kategoriFokus === 'SEMUA'
      ) {
        nextKategori = req.body.kategoriFokus;
      }
      if (nextRole === 'PESERTA' && typeof req.body?.studentId === 'string') {
        nextStudentId = req.body.studentId.trim() || undefined;
      } else if (nextRole !== 'PESERTA') {
        nextStudentId = undefined;
      }
    }

    targetStore.users[idx] = {
      ...target,
      nama: nextNama,
      email: nextEmail,
      jabatan: nextJabatan,
      role: nextRole,
      pletonAssigned:
        nextRole === 'PELATIH_JASMANI' || nextRole === 'PESERTA' ? nextPleton : ['ALL'],
      kategoriFokus:
        nextRole === 'PELATIH_JASMANI' || nextRole === 'PESERTA' ? nextKategori : 'SEMUA',
      studentId: nextStudentId,
      passwordHash: nextPasswordHash,
    };

    if (!isDemo) {
      saveStore(targetStore);
    }
    return res.json({
      user: sanitizeUser(targetStore.users[idx], isDemo),
      users:
        currentUser.role === 'KEPALA_LEMBAGA'
          ? targetStore.users.map((u) => sanitizeUser(u, isDemo))
          : [sanitizeUser(targetStore.users[idx], isDemo)],
    });
  });

  app.delete('/api/users/:id', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;

    if (currentUser.role !== 'KEPALA_LEMBAGA') {
      return res.status(403).json({ error: 'Hanya Kepala Lembaga yang dapat menghapus user.' });
    }
    if (req.params.id === currentUser.id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang aktif.' });
    }
    targetStore.users = targetStore.users.filter((u) => u.id !== req.params.id);
    if (!isDemo) {
      saveStore(targetStore);
    }
    return res.json({ users: targetStore.users.map((u) => sanitizeUser(u, isDemo)) });
  });

  // Branding Settings (Pengaturan Nama & Logo)
  app.put('/api/settings/branding', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;

    if (currentUser.role !== 'KEPALA_LEMBAGA') {
      return res.status(403).json({ error: 'Hanya Kepala Lembaga yang dapat mengubah nama dan logo lembaga.' });
    }

    const institutionName =
      typeof req.body?.institutionName === 'string' && req.body.institutionName.trim()
        ? req.body.institutionName.trim()
        : targetStore.branding.institutionName;
    const subtitle =
      typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : targetStore.branding.subtitle;
    const address =
      typeof req.body?.address === 'string' ? req.body.address.trim() : targetStore.branding.address;
    const headName =
      typeof req.body?.headName === 'string' && req.body.headName.trim()
        ? req.body.headName.trim()
        : targetStore.branding.headName;
    const headTitle =
      typeof req.body?.headTitle === 'string' && req.body.headTitle.trim()
        ? req.body.headTitle.trim()
        : targetStore.branding.headTitle;

    let logoDataUrl = targetStore.branding.logoDataUrl;
    if (req.body?.logoDataUrl === null) {
      logoDataUrl = null;
    } else if (req.body?.logoDataUrl !== undefined) {
      if (!isValidImageDataUrl(req.body.logoDataUrl)) {
        return res.status(400).json({
          error: 'Format logo harus PNG, JPG, atau WEBP dengan ukuran maksimal 2 MB.',
        });
      }
      logoDataUrl = req.body.logoDataUrl;
    }

    targetStore.branding = {
      institutionName,
      subtitle,
      address,
      headName,
      headTitle,
      logoDataUrl,
    };
    if (!isDemo) {
      saveStore(targetStore);
    }
    return res.json({ branding: targetStore.branding });
  });

  // Grading Settings (Pengaturan Nilai)
  app.put('/api/settings/grading', requireAuth, (req, res) => {
    const currentUser = (req as any).currentUser as StoredUser;
    const isDemo = Boolean((req as any).isDemo);
    const targetStore = (req as any).targetStore as AppStore;

    if (currentUser.role === 'PELATIH_JASMANI' || currentUser.role === 'PESERTA') {
      return res.status(403).json({
        error: 'Hanya Kepala Lembaga atau Pembina Akademik yang dapat mengubah pengaturan bobot nilai.',
      });
    }

    const body = req.body || {};
    const num = (v: unknown, fallback: number, min: number, max: number) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
    };

    const nextSettings: GradingSettings = {
      garjasPassingScore: num(body.garjasPassingScore, targetStore.gradingSettings.garjasPassingScore, 0, 100),
      bateraiAWeight: num(body.bateraiAWeight, targetStore.gradingSettings.bateraiAWeight, 0, 100),
      bateraiBWeight: num(body.bateraiBWeight, targetStore.gradingSettings.bateraiBWeight, 0, 100),
      skdMinTwk: num(body.skdMinTwk, targetStore.gradingSettings.skdMinTwk, 0, 150),
      skdMinTiu: num(body.skdMinTiu, targetStore.gradingSettings.skdMinTiu, 0, 175),
      skdMinTkp: num(body.skdMinTkp, targetStore.gradingSettings.skdMinTkp, 0, 225),
      seleksiWeights: {
        skd: num(body.seleksiWeights?.skd, targetStore.gradingSettings.seleksiWeights.skd, 0, 100),
        garjas: num(body.seleksiWeights?.garjas, targetStore.gradingSettings.seleksiWeights.garjas, 0, 100),
        wawancara: num(body.seleksiWeights?.wawancara, targetStore.gradingSettings.seleksiWeights.wawancara, 0, 100),
        prestasi: num(body.seleksiWeights?.prestasi, targetStore.gradingSettings.seleksiWeights.prestasi, 0, 100),
      },
      predicates: {
        bs: num(body.predicates?.bs, targetStore.gradingSettings.predicates.bs, 50, 100),
        b: num(body.predicates?.b, targetStore.gradingSettings.predicates.b, 30, 95),
        c: num(body.predicates?.c, targetStore.gradingSettings.predicates.c, 10, 90),
      },
    };

    targetStore.gradingSettings = nextSettings;
    targetStore.students = recalculateAllStudentsWithSettings(targetStore.students, nextSettings);
    if (!isDemo) {
      saveStore(targetStore);
    }
    return res.json({
      gradingSettings: targetStore.gradingSettings,
      students: targetStore.students,
    });
  });

  return app;
}
