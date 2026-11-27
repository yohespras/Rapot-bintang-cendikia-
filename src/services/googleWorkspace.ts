import {
  CoachAccessRule,
  DriveSpreadsheetFile,
  GenderCategory,
  MonthKey,
  StudentRecord,
} from '../types/rapot';
import {
  calculateGarjasScore,
  calculateSkdStatus,
  getLatestGarjasScore,
  MONTHS,
} from '../utils/calculations';

const TAB_SISWA = 'Data_Siswa_Bimbingan';
const TAB_GARJAS = 'Garjas_Bulanan';
const TAB_REKAP = 'Rekap_Rapot_Akhir';
const TAB_COACHES = 'Hak_Akses_Pelatih';

async function workspaceFetch(url: string, token: string, options: RequestInit = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    let message = `Google API Error (${res.status})`;
    try {
      const errJson = await res.json();
      message = errJson?.error?.message || message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }
  return res.json();
}

export async function listUserSpreadsheets(token: string): Promise<DriveSpreadsheetFile[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=30`;
  const data = await workspaceFetch(url, token);
  return data.files || [];
}

export async function getSpreadsheetMetadata(
  token: string,
  spreadsheetId: string
): Promise<{
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheetTitles: string[];
}> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`;
  const data = await workspaceFetch(url, token);
  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Spreadsheet Tanpa Judul',
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    sheetTitles: (data.sheets || []).map((s: any) => s.properties?.title).filter(Boolean),
  };
}

function buildSheetRows(students: StudentRecord[], coaches: CoachAccessRule[]) {
  const siswaHeader = [
    'ID',
    'Nomor_Peserta',
    'Nama_Siswa',
    'Kategori',
    'Target_Program',
    'Pleton',
    'Email_Pelatih',
    'Nama_Pelatih',
    'Email_Siswa',
    'TWK',
    'TIU',
    'TKP',
    'Total_SKD',
    'Kesehatan',
    'Psikotes',
    'Wawancara',
    'Prestasi',
    'Status_Akhir',
    'Catatan_Pelatih',
  ];

  const siswaRows = students.map((s, idx) => {
    const rowNum = idx + 2;
    return [
      s.id,
      s.nomorPeserta,
      s.nama,
      s.kategori,
      s.targetProgram,
      s.pleton,
      s.pelatihEmail,
      s.pelatihNama,
      s.emailSiswa,
      s.akademik.twk,
      s.akademik.tiu,
      s.akademik.tkp,
      `=SUM(J${rowNum}:L${rowNum})`,
      s.akademik.kesehatan,
      s.akademik.psikotes,
      s.akademik.wawancara,
      s.akademik.prestasi,
      s.akademik.statusAkhir,
      s.catatanPelatih,
    ];
  });

  const garjasHeader = [
    'ID_Siswa',
    'Nama_Siswa',
    'Kategori',
    'Pleton',
    'Email_Pelatih',
    'Bulan',
    'Lari',
    'PullUp_Chinning',
    'PushUp',
    'SitUp',
    'Shuttle_Run',
    'Baterai_A',
    'Baterai_B',
    'Total_Nilai',
    'Ranking',
  ];

  const garjasRows: (string | number)[][] = [];
  let gRowNum = 2;
  for (const s of students) {
    for (const m of MONTHS) {
      const g = s.garjas[m.key];
      if (!g) continue;
      garjasRows.push([
        s.id,
        s.nama,
        s.kategori,
        s.pleton,
        s.pelatihEmail,
        m.key,
        g.lari,
        g.pullUpOrChinning,
        g.pushUp,
        g.sitUp,
        g.shuttleRun,
        `=G${gRowNum}`,
        `=AVERAGE(H${gRowNum}:K${gRowNum})`,
        `=AVERAGE(L${gRowNum}:M${gRowNum})`,
        g.ranking ?? '',
      ]);
      gRowNum++;
    }
  }

  const rekapHeader = [
    'Nomor_Peserta',
    'Nama_Siswa',
    'Kategori',
    'Program',
    'Pleton',
    'Pelatih_Pembina',
    'Garjas_Sep',
    'Garjas_Okt',
    'Garjas_Nov',
    'Garjas_Des',
    'Garjas_Terakhir',
    'Total_SKD',
    'Kesehatan',
    'Psikotes',
    'Status_Akhir',
  ];

  const rekapRows = students.map((s) => {
    const latest = getLatestGarjasScore(s);
    return [
      s.nomorPeserta,
      s.nama,
      s.kategori,
      s.targetProgram,
      s.pleton,
      s.pelatihNama,
      s.garjas.september?.totalNilai ?? '-',
      s.garjas.oktober?.totalNilai ?? '-',
      s.garjas.november?.totalNilai ?? '-',
      s.garjas.desember?.totalNilai ?? '-',
      latest?.totalNilai ?? 0,
      s.akademik.totalSkd,
      s.akademik.kesehatan,
      s.akademik.psikotes,
      s.akademik.statusAkhir,
    ];
  });

  const coachHeader = ['ID_Pelatih', 'Email_Google', 'Nama_Pelatih', 'Peran', 'Pleton_Bimbingan', 'Kategori_Fokus'];
  const coachRows = coaches.map((c) => [
    c.id,
    c.email,
    c.nama,
    c.role,
    c.pletonAssigned.join('; '),
    c.kategoriFokus,
  ]);

  return {
    siswaValues: [siswaHeader, ...siswaRows],
    garjasValues: [garjasHeader, ...garjasRows],
    rekapValues: [rekapHeader, ...rekapRows],
    coachValues: [coachHeader, ...coachRows],
  };
}

export async function createBintangCendekiaSheet(
  token: string,
  coachName: string,
  coachEmail: string,
  students: StudentRecord[],
  coaches: CoachAccessRule[]
): Promise<{
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
}> {
  const title = `Rapot Digital Bintang Cendekia - ${coachName || coachEmail}`;
  const createRes = await workspaceFetch('https://sheets.googleapis.com/v4/spreadsheets', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      properties: { title, locale: 'id_ID' },
      sheets: [
        { properties: { title: TAB_REKAP, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_SISWA, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_GARJAS, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_COACHES, gridProperties: { frozenRowCount: 1 } } },
      ],
    }),
  });

  const spreadsheetId = createRes.spreadsheetId as string;
  const spreadsheetUrl = createRes.spreadsheetUrl as string;

  await syncDataToSheet(token, spreadsheetId, students, coaches);

  return { spreadsheetId, title, spreadsheetUrl };
}

export async function syncDataToSheet(
  token: string,
  spreadsheetId: string,
  students: StudentRecord[],
  coaches: CoachAccessRule[]
): Promise<void> {
  const meta = await getSpreadsheetMetadata(token, spreadsheetId);
  const requiredTabs = [TAB_REKAP, TAB_SISWA, TAB_GARJAS, TAB_COACHES];
  const missingTabs = requiredTabs.filter((t) => !meta.sheetTitles.includes(t));

  if (missingTabs.length > 0) {
    await workspaceFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      token,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } },
          })),
        }),
      }
    );
  }

  // Clear existing ranges first so deleted rows don't linger
  await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ranges: [
          `${TAB_SISWA}!A1:S1000`,
          `${TAB_GARJAS}!A1:O3000`,
          `${TAB_REKAP}!A1:O1000`,
          `${TAB_COACHES}!A1:F200`,
        ],
      }),
    }
  );

  const { siswaValues, garjasValues, rekapValues, coachValues } = buildSheetRows(
    students,
    coaches
  );

  await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: `${TAB_SISWA}!A1`, values: siswaValues },
          { range: `${TAB_GARJAS}!A1`, values: garjasValues },
          { range: `${TAB_REKAP}!A1`, values: rekapValues },
          { range: `${TAB_COACHES}!A1`, values: coachValues },
        ],
      }),
    }
  );
}

function parseNumericCell(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val !== 'string') return 0;
  const normalized = val.replace(',', '.').trim();
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function readDataFromSheet(
  token: string,
  spreadsheetId: string,
  fallbackCoachEmail: string,
  fallbackCoachName: string
): Promise<{
  students: StudentRecord[];
  coaches: CoachAccessRule[] | null;
  title: string;
  spreadsheetUrl: string;
}> {
  const meta = await getSpreadsheetMetadata(token, spreadsheetId);

  // Case A: Structured Bintang Cendekia Sheet
  if (meta.sheetTitles.includes(TAB_SISWA) && meta.sheetTitles.includes(TAB_GARJAS)) {
    const ranges = [
      encodeURIComponent(`${TAB_SISWA}!A2:S1000`),
      encodeURIComponent(`${TAB_GARJAS}!A2:O3000`),
    ];
    if (meta.sheetTitles.includes(TAB_COACHES)) {
      ranges.push(encodeURIComponent(`${TAB_COACHES}!A2:F200`));
    }

    const res = await workspaceFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?ranges=${ranges.join('&ranges=')}`,
      token
    );

    const siswaRows: any[][] = res.valueRanges?.[0]?.values || [];
    const garjasRows: any[][] = res.valueRanges?.[1]?.values || [];
    const coachRows: any[][] = res.valueRanges?.[2]?.values || [];

    const studentMap = new Map<string, StudentRecord>();

    for (const row of siswaRows) {
      if (!row[0] && !row[2]) continue;
      const id = String(row[0] || `bc-${Math.random().toString(36).slice(2, 8)}`);
      const kategori = (String(row[3] || 'PUTRA').toUpperCase() === 'PUTRI' ? 'PUTRI' : 'PUTRA') as GenderCategory;
      const twk = parseNumericCell(row[9]);
      const tiu = parseNumericCell(row[10]);
      const tkp = parseNumericCell(row[11]);
      const totalSkd = parseNumericCell(row[12]) || twk + tiu + tkp;
      const kesehatan = String(row[13] || 'MS').toUpperCase() === 'TMS' ? 'TMS' : 'MS';
      const psikotes = String(row[14] || 'MS').toUpperCase() === 'TMS' ? 'TMS' : 'MS';
      const wawancara = parseNumericCell(row[15]);
      const prestasi = parseNumericCell(row[16]);
      const statusRaw = String(row[17] || 'P').toUpperCase();
      const statusAkhir = statusRaw === 'P/L' ? 'P/L' : statusRaw === 'TL' ? 'TL' : 'P';

      studentMap.set(id, {
        id,
        nomorPeserta: String(row[1] || '-'),
        nama: String(row[2] || 'Siswa Tanpa Nama'),
        kategori,
        targetProgram: (['TNI', 'POLRI', 'KEDINASAN'].includes(String(row[4] || '').toUpperCase())
          ? String(row[4]).toUpperCase()
          : 'KEDINASAN') as 'TNI' | 'POLRI' | 'KEDINASAN',
        pleton: String(row[5] || (kategori === 'PUTRI' ? 'Pleton Srikandi (Putri)' : 'Pleton Garuda (Putra)')),
        pelatihEmail: String(row[6] || fallbackCoachEmail),
        pelatihNama: String(row[7] || fallbackCoachName),
        emailSiswa: String(row[8] || ''),
        garjas: {},
        akademik: {
          twk,
          tiu,
          tkp,
          totalSkd,
          kesehatan,
          psikotes,
          wawancara,
          prestasi,
          statusAkhir,
        },
        catatanPelatih: String(row[18] || ''),
      });
    }

    for (const row of garjasRows) {
      const id = String(row[0] || '');
      const monthRaw = String(row[5] || '').toLowerCase() as MonthKey;
      if (!id || !['september', 'oktober', 'november', 'desember'].includes(monthRaw)) continue;
      const student = studentMap.get(id);
      if (!student) continue;
      const rankNum = parseNumericCell(row[14]);
      student.garjas[monthRaw] = calculateGarjasScore({
        lari: parseNumericCell(row[6]),
        pullUpOrChinning: parseNumericCell(row[7]),
        pushUp: parseNumericCell(row[8]),
        sitUp: parseNumericCell(row[9]),
        shuttleRun: parseNumericCell(row[10]),
        ranking: rankNum > 0 ? rankNum : undefined,
      });
    }

    const parsedCoaches: CoachAccessRule[] | null =
      coachRows.length > 0
        ? coachRows
            .filter((r) => r[1])
            .map((r, i) => ({
              id: String(r[0] || `coach-${i}`),
              email: String(r[1]).trim().toLowerCase(),
              nama: String(r[2] || r[1]),
              role: (String(r[3]).toUpperCase() === 'KEPALA_LEMBAGA'
                ? 'KEPALA_LEMBAGA'
                : String(r[3]).toUpperCase() === 'PELATIH_AKADEMIK'
                  ? 'PELATIH_AKADEMIK'
                  : 'PELATIH_JASMANI'),
              pletonAssigned: String(r[4] || 'ALL')
                .split(';')
                .map((x) => x.trim())
                .filter(Boolean),
              kategoriFokus:
                String(r[5]).toUpperCase() === 'PUTRA'
                  ? 'PUTRA'
                  : String(r[5]).toUpperCase() === 'PUTRI'
                    ? 'PUTRI'
                    : 'SEMUA',
            }))
        : null;

    return {
      students: Array.from(studentMap.values()),
      coaches: parsedCoaches,
      title: meta.title,
      spreadsheetUrl: meta.spreadsheetUrl,
    };
  }

  // Case B: Generic single-tab Garjas table (matching Bintang Cendekia PDF export format)
  const firstSheet = meta.sheetTitles[0];
  if (!firstSheet) {
    return { students: [], coaches: null, title: meta.title, spreadsheetUrl: meta.spreadsheetUrl };
  }

  const range = encodeURIComponent(`${firstSheet}!A1:M500`);
  const sheetRes = await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
    token
  );
  const rows: any[][] = sheetRes.values || [];
  const headerIdx = rows.findIndex((r) =>
    r.some((c) => String(c).toUpperCase().includes('NAMA'))
  );
  const dataRows = headerIdx >= 0 ? rows.slice(headerIdx + 1) : rows.slice(1);
  const headers = headerIdx >= 0 ? rows[headerIdx].map((h) => String(h).toUpperCase()) : [];
  const isPutriSheet = headers.some((h) => h.includes('CHINNING'));

  const parsedStudents: StudentRecord[] = [];
  dataRows.forEach((row, index) => {
    const nama = String(row[1] || '').trim();
    if (!nama || nama.toUpperCase() === 'NILAI') return;
    const rank = parseNumericCell(row[0]);
    const lari = parseNumericCell(row[2]);
    const pull = parseNumericCell(row[3]);
    const push = parseNumericCell(row[4]);
    const sit = parseNumericCell(row[5]);
    const shuttle = parseNumericCell(row[6]);

    const garjas = calculateGarjasScore({
      lari,
      pullUpOrChinning: pull,
      pushUp: push,
      sitUp: sit,
      shuttleRun: shuttle,
      ranking: rank || index + 1,
    });
    const skd = calculateSkdStatus(95, 100, 185, garjas.totalNilai, 'MS', 'MS');

    parsedStudents.push({
      id: `sheet-row-${index + 1}`,
      nomorPeserta: `263009518${String(index + 1).padStart(7, '0')}`,
      nama,
      kategori: isPutriSheet ? 'PUTRI' : 'PUTRA',
      targetProgram: 'KEDINASAN',
      pleton: isPutriSheet ? 'Pleton Srikandi (Putri)' : 'Pleton Garuda (Putra)',
      pelatihEmail: fallbackCoachEmail,
      pelatihNama: fallbackCoachName,
      emailSiswa: '',
      garjas: { november: garjas },
      akademik: {
        twk: 95,
        tiu: 100,
        tkp: 185,
        totalSkd: skd.totalSkd,
        kesehatan: 'MS',
        psikotes: 'MS',
        wawancara: 75,
        prestasi: 70,
        statusAkhir: skd.statusAkhir,
      },
      catatanPelatih: `Diimpor dari tab "${firstSheet}".`,
    });
  });

  return {
    students: parsedStudents,
    coaches: null,
    title: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
  };
}

export async function uploadPdfToDrive(
  token: string,
  fileName: string,
  pdfBlob: Blob
): Promise<{ id: string; name: string; webViewLink?: string }> {
  const metadata = {
    name: fileName,
    mimeType: 'application/pdf',
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', pdfBlob, fileName);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Gagal mengunggah PDF ke Google Drive.');
  }
  return res.json();
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function sendReportEmail(
  token: string,
  params: {
    to: string;
    subject: string;
    htmlBody: string;
    pdfBlob?: Blob;
    pdfFileName?: string;
  }
): Promise<{ id: string }> {
  const boundary = `bc_rapot_${Date.now()}`;
  const encodedSubject = `=?UTF-8?B?${btoa(unescape(encodeURIComponent(params.subject)))}?=`;

  let mimeMessage = '';
  if (params.pdfBlob && params.pdfFileName) {
    const pdfBase64 = await blobToBase64(params.pdfBlob);
    const wrappedBase64 = pdfBase64.match(/.{1,76}/g)?.join('\r\n') || pdfBase64;
    mimeMessage = [
      `To: ${params.to}`,
      `Subject: ${encodedSubject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      btoa(unescape(encodeURIComponent(params.htmlBody))),
      '',
      `--${boundary}`,
      `Content-Type: application/pdf; name="${params.pdfFileName}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${params.pdfFileName}"`,
      '',
      wrappedBase64,
      '',
      `--${boundary}--`,
    ].join('\r\n');
  } else {
    mimeMessage = [
      `To: ${params.to}`,
      `Subject: ${encodedSubject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset="UTF-8"',
      '',
      params.htmlBody,
    ].join('\r\n');
  }

  const raw = toBase64Url(mimeMessage);

  return workspaceFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw }),
  });
}
