import { deflateRawSync } from "node:zlib";

import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";

import type { KkmStatus } from "@/lib/event-results";
import { formatDate, formatDateTime, formatScore } from "@/lib/format";
import type {
  ReportMilestoneLike,
  ReportSummaryMetrics,
  ScopedReportRow,
} from "@/lib/report-filter";

const KKM_LABEL: Record<KkmStatus, string> = {
  lulus: "Mencapai KKM",
  bawah: "Di bawah KKM",
  belum: "Belum lengkap",
};

export interface ReportExportInput {
  eventTitle: string;
  organizationName: string;
  startsAt: Date | null;
  endsAt: Date | null;
  kkm: number;
  generatedAt: Date;
  filterSummary: string;
  milestones: readonly ReportMilestoneLike[];
  rows: readonly ScopedReportRow[];
  summary: ReportSummaryMetrics;
}

const PRIMARY = rgb(0.145, 0.388, 0.922);
const PRIMARY_SOFT = rgb(0.937, 0.965, 1);
const INK = rgb(0.067, 0.094, 0.153);
const MUTED = rgb(0.392, 0.455, 0.545);
const BORDER = rgb(0.863, 0.886, 0.918);
const HEADER_BG = rgb(0.957, 0.969, 0.984);
const ROW_ALT = rgb(0.984, 0.988, 0.996);
const SUCCESS = rgb(0.086, 0.502, 0.239);
const DANGER = rgb(0.725, 0.11, 0.11);

/** Mengubah teks ke Latin-1 aman untuk font standar PDF. */
function pdfSafe(text: string) {
  return text
    .replace(/[–—]/g, "-")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

function truncatePdfText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
) {
  const safe = pdfSafe(text);
  if (font.widthOfTextAtSize(safe, size) <= maxWidth) return safe;
  let out = safe;
  while (
    out.length > 1 &&
    font.widthOfTextAtSize(`${out}...`, size) > maxWidth
  ) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

/** Membuat slug nama berkas dari judul acara. */
export function reportFileSlug(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "acara";
}

/** Menghasilkan dokumen PDF laporan perkembangan acara (A4 lanskap, multi-halaman). */
export async function renderReportPdf(
  input: ReportExportInput,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Laporan ${input.eventTitle}`);
  pdf.setAuthor(input.organizationName);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 841.89;
  const pageHeight = 595.28;
  const marginX = 36;
  const usableWidth = pageWidth - marginX * 2;
  const footerY = 26;

  const shownMilestones = input.milestones.slice(0, 5);
  const extraMilestoneCount = Math.max(
    0,
    input.milestones.length - shownMilestones.length,
  );

  const nameW = 148;
  const progressW = 72;
  const finalW = 62;
  const statusW = 122;
  const remainingW = usableWidth - nameW - progressW - finalW - statusW;
  const milestoneW =
    shownMilestones.length > 0 ? remainingW / shownMilestones.length : 0;

  const periodText =
    input.startsAt && input.endsAt
      ? `${formatDate(input.startsAt)} - ${formatDate(input.endsAt)}`
      : "Jadwal fleksibel";

  const pages: ReturnType<typeof pdf.addPage>[] = [];

  const createPage = (isFirst: boolean) => {
    const page = pdf.addPage([pageWidth, pageHeight]);
    pages.push(page);

    page.drawRectangle({
      x: 0,
      y: pageHeight - 10,
      width: pageWidth,
      height: 10,
      color: PRIMARY,
    });

    let cursorY = pageHeight - 36;
    if (isFirst) {
      page.drawText(pdfSafe(input.organizationName.toUpperCase()), {
        x: marginX,
        y: cursorY,
        size: 8.5,
        font: bold,
        color: PRIMARY,
      });
      const generatedLabel = pdfSafe(
        `Dibuat ${formatDateTime(input.generatedAt)} WIB`,
      );
      page.drawText(generatedLabel, {
        x: pageWidth - marginX - regular.widthOfTextAtSize(generatedLabel, 8.5),
        y: cursorY,
        size: 8.5,
        font: regular,
        color: MUTED,
      });
      cursorY -= 20;

      page.drawText(
        truncatePdfText(
          `Laporan Perkembangan: ${input.eventTitle}`,
          bold,
          16,
          usableWidth,
        ),
        {
          x: marginX,
          y: cursorY,
          size: 16,
          font: bold,
          color: INK,
        },
      );
      cursorY -= 15;

      page.drawText(
        truncatePdfText(
          `Periode: ${periodText} | KKM: ${input.kkm} | Cakupan: ${input.filterSummary}`,
          regular,
          9,
          usableWidth,
        ),
        {
          x: marginX,
          y: cursorY,
          size: 9,
          font: regular,
          color: MUTED,
        },
      );
      cursorY -= 16;

      // 4 KPI Cards
      const kpiGap = 10;
      const kpiW = (usableWidth - kpiGap * 3) / 4;
      const kpiH = 54;
      const kpis = [
        {
          label: "Peserta",
          value: String(input.summary.participantCount),
          note: "Sesuai cakupan filter",
          highlight: false,
        },
        {
          label: "Pekerjaan selesai",
          value: `${input.summary.completedTasks} / ${input.summary.totalTasks}`,
          note: "Milestone & survei selesai",
          highlight: false,
        },
        {
          label: "Rata-rata progres",
          value: `${input.summary.avgProgressPct}%`,
          note: `${input.milestones.length} milestone pada cakupan`,
          highlight: false,
        },
        {
          label: "Rata-rata nilai akhir",
          value:
            input.summary.avgFinalScore === null
              ? "-"
              : formatScore(input.summary.avgFinalScore),
          note: `Dari ${input.summary.completeFinalCount} peserta lengkap`,
          highlight: true,
        },
      ];
      kpis.forEach((kpi, idx) => {
        const x = marginX + idx * (kpiW + kpiGap);
        const y = cursorY - kpiH;
        page.drawRectangle({
          x,
          y,
          width: kpiW,
          height: kpiH,
          color: kpi.highlight ? PRIMARY_SOFT : HEADER_BG,
          borderColor: BORDER,
          borderWidth: 0.75,
        });
        page.drawText(pdfSafe(kpi.label), {
          x: x + 10,
          y: y + kpiH - 14,
          size: 8,
          font: bold,
          color: MUTED,
        });
        page.drawText(pdfSafe(kpi.value), {
          x: x + 10,
          y: y + kpiH - 33,
          size: 16,
          font: bold,
          color: kpi.highlight ? PRIMARY : INK,
        });
        page.drawText(truncatePdfText(kpi.note, regular, 7.5, kpiW - 20), {
          x: x + 10,
          y: y + 8,
          size: 7.5,
          font: regular,
          color: MUTED,
        });
      });
      cursorY -= kpiH + 14;

      const kkmSummary = pdfSafe(
        `Status KKM: ${input.summary.passedCount} lulus KKM | ${input.summary.belowCount} di bawah KKM | ${input.summary.pendingCount} belum lengkap${
          extraMilestoneCount > 0
            ? ` (Tabel menampilkan 5 milestone pertama; +${extraMilestoneCount} milestone lainnya lengkap pada ekspor Excel)`
            : ""
        }`,
      );
      page.drawText(truncatePdfText(kkmSummary, regular, 8.5, usableWidth), {
        x: marginX,
        y: cursorY,
        size: 8.5,
        font: regular,
        color: MUTED,
      });
      cursorY -= 16;
    } else {
      page.drawText(
        truncatePdfText(
          `Laporan Perkembangan: ${input.eventTitle} (lanjutan)`,
          bold,
          11,
          usableWidth,
        ),
        {
          x: marginX,
          y: cursorY,
          size: 11,
          font: bold,
          color: INK,
        },
      );
      cursorY -= 18;
    }

    // Draw table header
    const headerH = 26;
    const headerY = cursorY - headerH;
    page.drawRectangle({
      x: marginX,
      y: headerY,
      width: usableWidth,
      height: headerH,
      color: HEADER_BG,
      borderColor: BORDER,
      borderWidth: 0.75,
    });
    let colX = marginX;
    const drawHeaderCell = (label: string, w: number) => {
      page.drawText(truncatePdfText(label, bold, 8, w - 10), {
        x: colX + 6,
        y: headerY + 9,
        size: 8,
        font: bold,
        color: INK,
      });
      colX += w;
    };
    drawHeaderCell("Nama peserta", nameW);
    drawHeaderCell("Progres", progressW);
    for (const m of shownMilestones) {
      drawHeaderCell(`M${m.order}: ${m.title}`, milestoneW);
    }
    drawHeaderCell("Nilai akhir", finalW);
    drawHeaderCell("Status KKM & sertifikat", statusW);

    return { page, cursorY: headerY };
  };

  let { page, cursorY } = createPage(true);

  if (input.rows.length === 0) {
    const emptyH = 34;
    page.drawRectangle({
      x: marginX,
      y: cursorY - emptyH,
      width: usableWidth,
      height: emptyH,
      borderColor: BORDER,
      borderWidth: 0.5,
    });
    page.drawText(
      pdfSafe("Tidak ada data peserta yang sesuai dengan cakupan filter."),
      {
        x: marginX + 12,
        y: cursorY - 21,
        size: 9,
        font: regular,
        color: MUTED,
      },
    );
    cursorY -= emptyH;
  } else {
    const rowH = 32;
    input.rows.forEach((entry, idx) => {
      if (cursorY - rowH < footerY + 34) {
        const next = createPage(false);
        page = next.page;
        cursorY = next.cursorY;
      }
      const rowY = cursorY - rowH;
      page.drawRectangle({
        x: marginX,
        y: rowY,
        width: usableWidth,
        height: rowH,
        color: idx % 2 === 1 ? ROW_ALT : undefined,
        borderColor: BORDER,
        borderWidth: 0.5,
      });

      let colX = marginX;
      // Nama peserta + tim/email
      page.drawText(truncatePdfText(entry.row.name, bold, 8.5, nameW - 10), {
        x: colX + 6,
        y: rowY + 18,
        size: 8.5,
        font: bold,
        color: INK,
      });
      page.drawText(
        truncatePdfText(
          entry.row.team ?? entry.row.email,
          regular,
          7,
          nameW - 10,
        ),
        {
          x: colX + 6,
          y: rowY + 7,
          size: 7,
          font: regular,
          color: MUTED,
        },
      );
      colX += nameW;

      // Progres
      page.drawText(
        pdfSafe(`${entry.scopedDone}/${entry.scopedCells.length}`),
        {
          x: colX + 6,
          y: rowY + 18,
          size: 8.5,
          font: bold,
          color: INK,
        },
      );
      page.drawText(pdfSafe(`${entry.scopedProgressPct}% selesai`), {
        x: colX + 6,
        y: rowY + 7,
        size: 7,
        font: regular,
        color: MUTED,
      });
      colX += progressW;

      // Milestone cells
      shownMilestones.forEach((_, mIdx) => {
        const cell = entry.scopedCells[mIdx];
        if (!cell) {
          colX += milestoneW;
          return;
        }
        const grade = cell.latest?.grade;
        const primaryLabel = grade
          ? formatScore(grade.score)
          : cell.latest
            ? "Belum dinilai"
            : "Belum kumpul";
        const rubricPart =
          grade &&
          typeof grade.totalScore === "number" &&
          typeof grade.maxScore === "number"
            ? `Rubrik ${grade.totalScore}/${grade.maxScore}`
            : null;
        const surveyPart = cell.hasSurvey
          ? cell.response
            ? "Survei OK"
            : "Survei belum"
          : null;
        const secondaryLabel = [rubricPart, surveyPart]
          .filter(Boolean)
          .join(" | ");

        page.drawText(
          truncatePdfText(
            primaryLabel,
            grade ? bold : regular,
            8,
            milestoneW - 10,
          ),
          {
            x: colX + 6,
            y: rowY + 18,
            size: 8,
            font: grade ? bold : regular,
            color: grade ? INK : MUTED,
          },
        );
        if (secondaryLabel) {
          page.drawText(
            truncatePdfText(secondaryLabel, regular, 6.8, milestoneW - 10),
            {
              x: colX + 6,
              y: rowY + 7,
              size: 6.8,
              font: regular,
              color: MUTED,
            },
          );
        }
        colX += milestoneW;
      });

      // Nilai akhir
      page.drawText(
        pdfSafe(entry.row.final === null ? "-" : formatScore(entry.row.final)),
        {
          x: colX + 6,
          y: rowY + 14,
          size: 9,
          font: bold,
          color: INK,
        },
      );
      colX += finalW;

      // Status KKM & sertifikat
      const kkmColor =
        entry.row.kkmStatus === "lulus"
          ? SUCCESS
          : entry.row.kkmStatus === "bawah"
            ? DANGER
            : MUTED;
      page.drawText(
        truncatePdfText(KKM_LABEL[entry.row.kkmStatus], bold, 8, statusW - 10),
        {
          x: colX + 6,
          y: rowY + 18,
          size: 8,
          font: bold,
          color: kkmColor,
        },
      );
      page.drawText(
        truncatePdfText(
          entry.row.certificate
            ? `Sertifikat: ${entry.row.certificate}`
            : "Sertifikat belum terbit",
          regular,
          7,
          statusW - 10,
        ),
        {
          x: colX + 6,
          y: rowY + 7,
          size: 7,
          font: regular,
          color: MUTED,
        },
      );

      cursorY = rowY;
    });

    // Baris Rata-rata
    const avgRowH = 26;
    if (cursorY - avgRowH < footerY + 24) {
      const next = createPage(false);
      page = next.page;
      cursorY = next.cursorY;
    }
    const avgY = cursorY - avgRowH;
    page.drawRectangle({
      x: marginX,
      y: avgY,
      width: usableWidth,
      height: avgRowH,
      color: PRIMARY_SOFT,
      borderColor: BORDER,
      borderWidth: 0.75,
    });
    let colX = marginX;
    page.drawText("Rata-rata", {
      x: colX + 6,
      y: avgY + 9,
      size: 8.5,
      font: bold,
      color: PRIMARY,
    });
    colX += nameW;
    page.drawText(pdfSafe(`${input.summary.avgProgressPct}%`), {
      x: colX + 6,
      y: avgY + 9,
      size: 8.5,
      font: bold,
      color: INK,
    });
    colX += progressW;
    shownMilestones.forEach((_, mIdx) => {
      const mAvg = input.summary.milestoneAverages[mIdx];
      page.drawText(
        pdfSafe(
          mAvg?.avgScore === null || mAvg?.avgScore === undefined
            ? "-"
            : formatScore(mAvg.avgScore),
        ),
        {
          x: colX + 6,
          y: avgY + 9,
          size: 8.5,
          font: bold,
          color: INK,
        },
      );
      colX += milestoneW;
    });
    page.drawText(
      pdfSafe(
        input.summary.avgFinalScore === null
          ? "-"
          : formatScore(input.summary.avgFinalScore),
      ),
      {
        x: colX + 6,
        y: avgY + 9,
        size: 9,
        font: bold,
        color: PRIMARY,
      },
    );
    colX += finalW;
    page.drawText(
      pdfSafe(
        `${input.summary.passedCount}/${input.summary.participantCount} lulus`,
      ),
      {
        x: colX + 6,
        y: avgY + 9,
        size: 8,
        font: bold,
        color: INK,
      },
    );
  }

  // Page numbers
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    const leftText = pdfSafe("Becraft - Laporan perkembangan acara");
    const rightText = pdfSafe(`Halaman ${idx + 1} dari ${totalPages}`);
    p.drawText(leftText, {
      x: marginX,
      y: footerY,
      size: 8,
      font: regular,
      color: MUTED,
    });
    p.drawText(rightText, {
      x: pageWidth - marginX - regular.widthOfTextAtSize(rightText, 8),
      y: footerY,
      size: 8,
      font: regular,
      color: MUTED,
    });
  });

  return pdf.save();
}

/* -------------------------------------------------------------------------- */
/*  Zero-dependency OOXML (.xlsx) generator using node:zlib                   */
/* -------------------------------------------------------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(
  entries: readonly { name: string; content: string }[],
): Uint8Array {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const rawBuf = Buffer.from(entry.content, "utf8");
    const compBuf = deflateRawSync(rawBuf);
    const checksum = crc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compBuf.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compBuf.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return new Uint8Array(Buffer.concat([...localParts, centralDir, eocd]));
}

type CellValue = string | number | null | undefined;

function columnLetter(index: number): string {
  let n = index + 1;
  let result = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function xmlEscape(value: string): string {
  // Hapus karakter kontrol ilegal pada XML 1.0 lalu escape entitas
  const cleaned = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
  return cleaned
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeExcelString(value: string): string {
  // Cegah formula injection di aplikasi spreadsheet
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function buildWorksheetXml(
  rows: readonly (readonly CellValue[])[],
  boldRowIndices: ReadonlySet<number>,
): string {
  const rowXml = rows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const styleAttr = boldRowIndices.has(rIdx) ? ' s="1"' : "";
      const cellsXml = cells
        .map((val, cIdx) => {
          if (val === null || val === undefined || val === "") return "";
          const ref = `${columnLetter(cIdx)}${rowNum}`;
          if (typeof val === "number" && Number.isFinite(val)) {
            return `<c r="${ref}"${styleAttr}><v>${val}</v></c>`;
          }
          const safe = xmlEscape(safeExcelString(String(val)));
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${safe}</t></is></c>`;
        })
        .filter(Boolean)
        .join("");
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rowXml}</sheetData>
</worksheet>`;
}

/** Menghasilkan berkas Microsoft Excel (.xlsx) valid dengan 2 lembar: Ringkasan & Detail per Milestone. */
export function renderReportXlsx(input: ReportExportInput): Uint8Array {
  const periodText =
    input.startsAt && input.endsAt
      ? `${formatDate(input.startsAt)} - ${formatDate(input.endsAt)}`
      : "Jadwal fleksibel";

  // Sheet 1: Ringkasan
  const summaryRows: CellValue[][] = [
    ["Laporan Perkembangan Acara"],
    ["Judul acara", input.eventTitle],
    ["Organisasi", input.organizationName],
    ["Periode", periodText],
    ["KKM", input.kkm],
    ["Cakupan filter", input.filterSummary],
    ["Dibuat pada", `${formatDateTime(input.generatedAt)} WIB`],
    [],
    ["Ringkasan indikator", "Nilai"],
    ["Jumlah peserta", input.summary.participantCount],
    [
      "Pekerjaan selesai",
      `${input.summary.completedTasks} / ${input.summary.totalTasks}`,
    ],
    ["Rata-rata progres (%)", input.summary.avgProgressPct],
    [
      "Rata-rata nilai akhir",
      input.summary.avgFinalScore === null
        ? "-"
        : Math.round(input.summary.avgFinalScore * 100) / 100,
    ],
    ["Peserta lulus KKM", input.summary.passedCount],
    ["Peserta di bawah KKM", input.summary.belowCount],
    ["Peserta belum lengkap", input.summary.pendingCount],
    [],
    [
      "Nama peserta",
      "Email",
      "Kelompok",
      "Progres selesai",
      "Progres (%)",
      "Penilaian selesai",
      "Nilai akhir",
      "Status KKM",
      "Nomor sertifikat",
    ],
  ];

  for (const entry of input.rows) {
    summaryRows.push([
      entry.row.name,
      entry.row.email,
      entry.row.team ?? "",
      `${entry.scopedDone} / ${entry.scopedCells.length}`,
      entry.scopedProgressPct,
      `${entry.scopedGraded} / ${entry.scopedCells.length}`,
      entry.row.final === null ? "" : Math.round(entry.row.final * 100) / 100,
      KKM_LABEL[entry.row.kkmStatus],
      entry.row.certificate ?? "Belum terbit",
    ]);
  }

  // Sheet 2: Detail per Milestone
  const detailHeader: CellValue[] = [
    "Nama peserta",
    "Email",
    "Kelompok",
    "Progres (%)",
  ];
  for (const m of input.milestones) {
    detailHeader.push(
      `M${m.order} Nilai (${m.title})`,
      `M${m.order} Skor rubrik`,
      `M${m.order} Penilai`,
      `M${m.order} Survei`,
    );
  }
  detailHeader.push("Nilai akhir", "Status KKM", "Nomor sertifikat");

  const detailRows: CellValue[][] = [detailHeader];
  for (const entry of input.rows) {
    const row: CellValue[] = [
      entry.row.name,
      entry.row.email,
      entry.row.team ?? "",
      entry.scopedProgressPct,
    ];
    for (const cell of entry.scopedCells) {
      const grade = cell.latest?.grade;
      row.push(
        grade
          ? Math.round(grade.score * 100) / 100
          : cell.latest
            ? "Belum dinilai"
            : "Belum mengumpulkan",
      );
      row.push(
        grade &&
          typeof grade.totalScore === "number" &&
          typeof grade.maxScore === "number"
          ? `${grade.totalScore} / ${grade.maxScore}`
          : "",
      );
      row.push(grade?.grader?.name ?? "");
      row.push(
        !cell.hasSurvey
          ? "Tanpa survei"
          : cell.response
            ? cell.instrument !== null
              ? `Terkirim (${cell.instrument}/5)`
              : "Terkirim"
            : "Belum diisi",
      );
    }
    row.push(
      entry.row.final === null ? "" : Math.round(entry.row.final * 100) / 100,
      KKM_LABEL[entry.row.kkmStatus],
      entry.row.certificate ?? "Belum terbit",
    );
    detailRows.push(row);
  }

  // Baris Rata-rata pada Sheet 2
  const avgDetailRow: CellValue[] = [
    "Rata-rata",
    "",
    "",
    input.summary.avgProgressPct,
  ];
  for (const mAvg of input.summary.milestoneAverages) {
    avgDetailRow.push(
      mAvg.avgScore === null ? "" : Math.round(mAvg.avgScore * 100) / 100,
      `${mAvg.gradedCount}/${input.summary.participantCount} dinilai`,
      "",
      `${mAvg.surveyDoneCount}/${input.summary.participantCount} survei`,
    );
  }
  avgDetailRow.push(
    input.summary.avgFinalScore === null
      ? ""
      : Math.round(input.summary.avgFinalScore * 100) / 100,
    `${input.summary.passedCount}/${input.summary.participantCount} lulus`,
    "",
  );
  detailRows.push(avgDetailRow);

  const sheet1Xml = buildWorksheetXml(summaryRows, new Set([0, 8, 17]));
  const sheet2Xml = buildWorksheetXml(
    detailRows,
    new Set([0, detailRows.length - 1]),
  );

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Ringkasan" sheetId="1" r:id="rId1"/>
    <sheet name="Detail per Milestone" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="2">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
  </cellXfs>
</styleSheet>`;

  return buildZip([
    { name: "[Content_Types].xml", content: contentTypesXml },
    { name: "_rels/.rels", content: relsXml },
    { name: "xl/workbook.xml", content: workbookXml },
    { name: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
    { name: "xl/styles.xml", content: stylesXml },
    { name: "xl/worksheets/sheet1.xml", content: sheet1Xml },
    { name: "xl/worksheets/sheet2.xml", content: sheet2Xml },
  ]);
}
