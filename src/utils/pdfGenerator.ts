import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BrandingSettings, GradingSettings, StudentRecord } from '../types/rapot';
import {
  DEFAULT_BRANDING,
  DEFAULT_GRADING_SETTINGS,
  formatNumber,
  getGarjasDelta,
  getLatestGarjasScore,
  getPredicate,
  getStudentPeriodMetas,
} from './calculations';

function drawCrest(doc: jsPDF, x: number, y: number, branding: BrandingSettings) {
  if (branding.logoDataUrl) {
    try {
      const upper = branding.logoDataUrl.toUpperCase();
      const fmt = upper.includes('IMAGE/PNG')
        ? 'PNG'
        : upper.includes('IMAGE/WEBP')
          ? 'WEBP'
          : 'JPEG';
      doc.addImage(branding.logoDataUrl, fmt, x - 9, y - 9, 18, 18);
      return;
    } catch {
      // Fallback to vector crest if image decoding fails in jsPDF
    }
  }

  // Subtle institutional crest (navy shield + gold star)
  doc.setDrawColor(15, 30, 54);
  doc.setFillColor(240, 245, 255);
  doc.circle(x, y, 9, 'FD');

  doc.setFillColor(29, 78, 216);
  doc.roundedRect(x - 4.5, y - 5, 9, 9.5, 1.5, 1.5, 'F');

  doc.setFillColor(234, 179, 8);
  doc.circle(x, y - 0.5, 2.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.5);
  doc.setTextColor(15, 30, 54);
  doc.text(branding.institutionName.toUpperCase().slice(0, 20), x, y + 7.2, { align: 'center' });
}

export function generateStudentReportPdf(
  student: StudentRecord,
  options?: {
    download?: boolean;
    branding?: BrandingSettings;
    gradingSettings?: GradingSettings;
  }
): { blob: Blob; fileName: string } {
  const brand = options?.branding || DEFAULT_BRANDING;
  const settings = options?.gradingSettings || DEFAULT_GRADING_SETTINGS;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;

  // Header Banner
  drawCrest(doc, margin + 10, 20, brand);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 30, 54);
  doc.text(brand.institutionName.toUpperCase(), margin + 24, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(brand.subtitle.toUpperCase(), margin + 24, 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(29, 78, 216);
  doc.text('LAPORAN HASIL EVALUASI AKHIR SEMESTER (RAPOT DIGITAL)', margin + 24, 27);

  doc.setDrawColor(15, 30, 54);
  doc.setLineWidth(0.6);
  doc.line(margin, 32, pageWidth - margin, 32);
  doc.setLineWidth(0.2);
  doc.line(margin, 33.2, pageWidth - margin, 33.2);

  // Biodata Grid
  const latestGarjas = getLatestGarjasScore(student);
  const delta = getGarjasDelta(student);
  const pred = latestGarjas ? getPredicate(latestGarjas.totalNilai, settings) : null;

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);

  const leftBio = [
    ['Nama Siswa', `: ${student.nama}`],
    ['Nomor Peserta', `: ${student.nomorPeserta}`],
    ['Kategori / Pleton', `: ${student.kategori} · ${student.pleton}`],
  ];
  const rightBio = [
    ['Program Target', `: ${student.targetProgram}`],
    ['Pelatih Pembina', `: ${student.pelatihNama}`],
    ['Predikat Akhir Garjas', `: ${pred ? `${pred.label} (${formatNumber(latestGarjas?.totalNilai)})` : '-'}`],
  ];

  const bioY = 40;
  leftBio.forEach(([label, val], idx) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, margin, bioY + idx * 5.2);
    doc.setFont('helvetica', 'normal');
    doc.text(val, margin + 32, bioY + idx * 5.2);
  });

  rightBio.forEach(([label, val], idx) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, pageWidth / 2 + 4, bioY + idx * 5.2);
    doc.setFont('helvetica', 'normal');
    doc.text(val, pageWidth / 2 + 42, bioY + idx * 5.2);
  });

  // Section 1: Garjas Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 30, 54);
  doc.text('A. Rekapitulasi Nilai Kesamaptaan Jasmani (Garjas)', margin, 61);

  const pullLabel = student.kategori === 'PUTRI' ? 'Chinning' : 'Pull Up';
  const periodMetas = getStudentPeriodMetas([student], true);
  const garjasBody = periodMetas.map((m) => {
    const g = student.garjas[m.key];
    if (!g) {
      return [m.label, '-', '-', '-', '-', '-', '-', '-', '-', '-'];
    }
    return [
      m.label,
      formatNumber(g.lari, 0),
      formatNumber(g.pullUpOrChinning, 0),
      formatNumber(g.pushUp, 0),
      formatNumber(g.sitUp, 0),
      formatNumber(g.shuttleRun, 0),
      formatNumber(g.bateraiA, 2),
      formatNumber(g.bateraiB, 2),
      formatNumber(g.totalNilai, 3),
      g.ranking ? `#${g.ranking}` : '-',
    ];
  });

  autoTable(doc, {
    startY: 64,
    margin: { left: margin, right: margin },
    head: [
      [
        'Periode',
        'Lari',
        pullLabel,
        'Push Up',
        'Sit Up',
        'Shuttle',
        'Bat. A',
        'Bat. B',
        'Total Nilai',
        'Rank',
      ],
    ],
    body: garjasBody,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 30, 54],
      textColor: [255, 255, 255],
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 8,
      halign: 'center',
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { halign: 'left', fontStyle: 'bold', cellWidth: 28 },
      8: { fontStyle: 'bold' },
    },
  });

  // Section 2: Vector Garjas Progression Chart
  let cursorY = (doc as any).lastAutoTable.finalY + 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 30, 54);
  doc.text('B. Grafik Perkembangan Nilai Garjas', margin, cursorY);
  if (delta !== null) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(delta >= 0 ? 22 : 220, delta >= 0 ? 163 : 38, delta >= 0 ? 74 : 38);
    const sign = delta >= 0 ? '+' : '';
    doc.text(`Progres Sep → Terakhir: ${sign}${formatNumber(delta, 2)} poin`, pageWidth - margin, cursorY, {
      align: 'right',
    });
  }

  cursorY += 4;
  const chartX = margin;
  const chartY = cursorY;
  const chartW = pageWidth - margin * 2;
  const chartH = 42;

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(chartX, chartY, chartW, chartH, 1.5, 1.5, 'FD');

  const padL = 12;
  const padR = 10;
  const padT = 7;
  const padB = 9;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  // Horizontal grid lines (0, 25, 50, 75, 100)
  [0, 25, 50, 75, 100].forEach((val) => {
    const gy = chartY + padT + innerH - (val / 100) * innerH;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.15);
    doc.line(chartX + padL, gy, chartX + chartW - padR, gy);
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(String(val), chartX + padL - 2, gy + 1, { align: 'right' });
  });

  // Reference threshold line
  const passScore = Math.min(100, Math.max(0, settings.garjasPassingScore));
  const refY = chartY + padT + innerH - (passScore / 100) * innerH;
  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(0.25);
  doc.line(chartX + padL, refY, chartX + chartW - padR, refY);

  // Plot Total Nilai & Baterai B points
  const activeMonths = periodMetas.filter((m) => Boolean(student.garjas[m.key]));
  if (activeMonths.length > 0) {
    const stepX = activeMonths.length > 1 ? innerW / (activeMonths.length - 1) : innerW / 2;

    const getPt = (idx: number, val: number) => ({
      x: activeMonths.length > 1 ? chartX + padL + idx * stepX : chartX + padL + innerW / 2,
      y: chartY + padT + innerH - (Math.min(100, Math.max(0, val)) / 100) * innerH,
    });

    // Draw lines for Total Nilai (Primary Cobalt #1D4ED8)
    doc.setDrawColor(29, 78, 216);
    doc.setLineWidth(0.65);
    for (let i = 0; i < activeMonths.length - 1; i++) {
      const p1 = getPt(i, student.garjas[activeMonths[i].key]!.totalNilai);
      const p2 = getPt(i + 1, student.garjas[activeMonths[i + 1].key]!.totalNilai);
      doc.line(p1.x, p1.y, p2.x, p2.y);
    }

    // Draw Baterai B line
    doc.setDrawColor(14, 165, 233);
    doc.setLineWidth(0.4);
    for (let i = 0; i < activeMonths.length - 1; i++) {
      const p1 = getPt(i, student.garjas[activeMonths[i].key]!.bateraiB);
      const p2 = getPt(i + 1, student.garjas[activeMonths[i + 1].key]!.bateraiB);
      doc.line(p1.x, p1.y, p2.x, p2.y);
    }

    // Draw points & labels
    activeMonths.forEach((m, idx) => {
      const g = student.garjas[m.key]!;
      const pt = getPt(idx, g.totalNilai);
      doc.setFillColor(29, 78, 216);
      doc.circle(pt.x, pt.y, 1.3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(15, 23, 42);
      doc.text(formatNumber(g.totalNilai, 2), pt.x, pt.y - 2.3, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);
      doc.text(m.shortLabel, pt.x, chartY + chartH - 2.5, { align: 'center' });
    });
  }

  // Legend
  doc.setFontSize(6.5);
  doc.setTextColor(29, 78, 216);
  doc.text('— Total Nilai Garjas', chartX + padL + 2, chartY + 4);
  doc.setTextColor(14, 165, 233);
  doc.text('— Baterai B', chartX + padL + 36, chartY + 4);
  doc.setTextColor(22, 163, 74);
  doc.text(`— Ambang Batas (${passScore})`, chartX + padL + 60, chartY + 4);

  // Section 3: SKD & Seleksi Lanjutan
  cursorY = chartY + chartH + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 30, 54);
  doc.text('C. Hasil Seleksi Kompetensi Dasar (SKD) & Seleksi Lanjutan', margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    margin: { left: margin, right: margin },
    head: [
      ['TWK', 'TIU', 'TKP', 'Total SKD', 'Kesehatan', 'Psikotes', 'Wawancara', 'Prestasi', 'Status'],
    ],
    body: [
      [
        String(student.akademik.twk),
        String(student.akademik.tiu),
        String(student.akademik.tkp),
        String(student.akademik.totalSkd),
        student.akademik.kesehatan,
        student.akademik.psikotes,
        formatNumber(student.akademik.wawancara, 2),
        formatNumber(student.akademik.prestasi, 1),
        student.akademik.statusAkhir,
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 8.5,
      halign: 'center',
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
  });

  // Section 4: Catatan Pelatih
  cursorY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 30, 54);
  doc.text('D. Catatan & Rekomendasi Pembina', margin, cursorY);

  cursorY += 3;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, cursorY, pageWidth - margin * 2, 20, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const splitNote = doc.splitTextToSize(
    student.catatanPelatih || 'Terus tingkatkan konsistensi latihan fisik dan tryout SKD secara berkala.',
    pageWidth - margin * 2 - 8
  );
  doc.text(splitNote, margin + 4, cursorY + 6);

  // Signature Block
  const sigY = cursorY + 30;
  const dateStr = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);

  doc.text('Mengetahui,', margin + 10, sigY);
  doc.text('Pelatih Pembina,', margin + 10, sigY + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.text(student.pelatihNama, margin + 10, sigY + 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(student.pelatihEmail, margin + 10, sigY + 28.5);

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 54);
  doc.text(`Dikeluarkan pada ${dateStr}`, pageWidth - margin - 68, sigY);
  doc.text(`${brand.headTitle},`, pageWidth - margin - 68, sigY + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.text(brand.headName, pageWidth - margin - 68, sigY + 24);
  doc.line(pageWidth - margin - 68, sigY + 25, pageWidth - margin, sigY + 25);

  const safeName = student.nama.replace(/[^a-zA-Z0-9]/g, '_');
  const slugBrand = brand.institutionName.replace(/[^a-zA-Z0-9]/g, '_');
  const fileName = `Rapot_${slugBrand}_${safeName}.pdf`;
  const blob = doc.output('blob');

  if (options?.download) {
    doc.save(fileName);
  }

  return { blob, fileName };
}

export function generateCohortSummaryPdf(
  students: StudentRecord[],
  monthLabel: string,
  coachName: string,
  branding: BrandingSettings = DEFAULT_BRANDING
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  drawCrest(doc, margin + 10, 18, branding);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 30, 54);
  doc.text(`REKAPITULASI NILAI TES KESAMAPTAAN JASMANI — ${monthLabel.toUpperCase()}`, margin + 24, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`${branding.institutionName} · Pembina: ${coachName}`, margin + 24, 21);

  const rows = students.map((s, idx) => {
    const g = getLatestGarjasScore(s);
    return [
      String(idx + 1),
      s.nama,
      s.kategori,
      s.pleton,
      g ? formatNumber(g.lari, 0) : '-',
      g ? formatNumber(g.pullUpOrChinning, 0) : '-',
      g ? formatNumber(g.pushUp, 0) : '-',
      g ? formatNumber(g.sitUp, 0) : '-',
      g ? formatNumber(g.shuttleRun, 0) : '-',
      g ? formatNumber(g.bateraiA, 2) : '-',
      g ? formatNumber(g.bateraiB, 2) : '-',
      g ? formatNumber(g.totalNilai, 3) : '-',
      String(s.akademik.totalSkd),
      s.akademik.statusAkhir,
    ];
  });

  autoTable(doc, {
    startY: 30,
    margin: { left: margin, right: margin },
    head: [
      [
        'No',
        'Nama Siswa',
        'Kat.',
        'Pleton',
        'Lari',
        'Pull/Chin',
        'Push Up',
        'Sit Up',
        'Shuttle',
        'Bat. A',
        'Bat. B',
        'Total Garjas',
        'SKD',
        'Status',
      ],
    ],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 30, 54],
      textColor: [255, 255, 255],
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 8,
      halign: 'center',
    },
    columnStyles: {
      1: { halign: 'left', fontStyle: 'bold' },
      3: { halign: 'left' },
      11: { fontStyle: 'bold' },
    },
  });

  const sigY = Math.min(doc.internal.pageSize.getHeight() - 25, (doc as any).lastAutoTable.finalY + 12);
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(branding.headTitle, pageWidth - margin - 65, sigY);
  doc.setFont('helvetica', 'bold');
  doc.text(branding.headName, pageWidth - margin - 65, sigY + 14);

  const slugBrand = branding.institutionName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Rekap_Garjas_${slugBrand}_${monthLabel.replace(/\s+/g, '_')}.pdf`);
}
