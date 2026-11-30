import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";

import { formatLongDate } from "@/lib/format";

export interface BeritaAcaraInput {
  /** Nomor surat, lihat `beritaAcaraNumber`. */
  number: string;
  eventTitle: string;
  organizationName: string;
  /** Nama pembuat acara beserta label perannya, mis. "Trainer". */
  creatorName: string;
  creatorRole: string;
  startsAt: Date | null;
  endsAt: Date | null;
  generatedAt: Date;
  /** Acara tim selalu memuat kolom Kelompok, juga saat belum ada peserta. */
  teamEvent?: boolean;
  participants: readonly { name: string; team: string | null }[];
}

const INK = rgb(0.067, 0.094, 0.153);
const MUTED = rgb(0.392, 0.455, 0.545);
const BORDER = rgb(0.6, 0.63, 0.68);
const HEADER_BG = rgb(0.94, 0.95, 0.97);

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 64;
const MARGIN_TOP = 64;
const MARGIN_BOTTOM = 56;
const ROW_HEIGHT = 20;
const SIGNATURE_HEIGHT = 170;

/** Mengubah teks ke Latin-1 aman untuk font standar PDF. */
function pdfSafe(text: string) {
  return text
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of pdfSafe(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitText(text: string, font: PDFFont, size: number, maxWidth: number) {
  let out = pdfSafe(text);
  if (font.widthOfTextAtSize(out, size) <= maxWidth) return out;
  while (
    out.length > 1 &&
    font.widthOfTextAtSize(`${out}...`, size) > maxWidth
  ) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
] as const;

/**
 * Nomor surat tetap per acara tanpa penyimpanan: enam karakter akhir ID acara,
 * lalu bulan (Romawi) dan tahun pelaksanaan dalam WIB, mis. "K3F9QZ/BA/XII/2026".
 */
export function beritaAcaraNumber(eventId: string, date: Date) {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const code = eventId.slice(-6).toUpperCase();
  return `${code}/BA/${ROMAN_MONTHS[wib.getUTCMonth()]}/${wib.getUTCFullYear()}`;
}

/** Berita acara pelaksanaan kegiatan (A4 potret) dari data acara dan daftar pesertanya. */
export async function renderBeritaAcaraPdf(
  input: BeritaAcaraInput,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Berita Acara ${input.eventTitle}`);
  pdf.setAuthor(input.organizationName);
  const regular = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const usableWidth = PAGE_WIDTH - MARGIN_X * 2;
  const hasTeams =
    Boolean(input.teamEvent) || input.participants.some((p) => p.team);

  const pages = [pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])];
  let page = pages[0]!;
  let y = PAGE_HEIGHT - MARGIN_TOP;

  const center = (text: string, size: number, font: PDFFont, color = INK) => {
    const safe = pdfSafe(text);
    page.drawText(safe, {
      x: (PAGE_WIDTH - font.widthOfTextAtSize(safe, size)) / 2,
      y,
      size,
      font,
      color,
    });
  };
  const paragraph = (text: string) => {
    for (const line of wrapText(text, regular, 12, usableWidth)) {
      page.drawText(line, { x: MARGIN_X, y, size: 12, font: regular });
      y -= 17;
    }
  };

  center("BERITA ACARA", 16, bold);
  y -= 19;
  center("PELAKSANAAN KEGIATAN", 13, bold);
  y -= 18;
  center(`Nomor: ${input.number}`, 12, regular);
  y -= 34;

  const sameDay =
    input.startsAt &&
    input.endsAt &&
    formatLongDate(input.startsAt) === formatLongDate(input.endsAt);
  paragraph(
    input.startsAt
      ? sameDay || !input.endsAt
        ? `Pada hari ${formatLongDate(input.startsAt)} telah dilaksanakan kegiatan dengan rincian sebagai berikut:`
        : `Pada hari ${formatLongDate(input.startsAt)} sampai dengan ${formatLongDate(input.endsAt)} telah dilaksanakan kegiatan dengan rincian sebagai berikut:`
      : "Telah dilaksanakan kegiatan dengan rincian sebagai berikut:",
  );
  y -= 6;

  const dateText = input.startsAt
    ? sameDay || !input.endsAt
      ? formatLongDate(input.startsAt)
      : `${formatLongDate(input.startsAt)} s.d. ${formatLongDate(input.endsAt)}`
    : "-";
  const details: [string, string][] = [
    ["Nama kegiatan", input.eventTitle],
    ["Penyelenggara", input.organizationName],
    ["Tanggal", dateText],
    [input.creatorRole, input.creatorName],
    ["Jumlah peserta", `${input.participants.length} orang`],
  ];
  const labelWidth = 118;
  for (const [label, value] of details) {
    page.drawText(pdfSafe(label), {
      x: MARGIN_X + 14,
      y,
      size: 12,
      font: regular,
    });
    page.drawText(":", {
      x: MARGIN_X + 14 + labelWidth,
      y,
      size: 12,
      font: regular,
    });
    const lines = wrapText(value, bold, 12, usableWidth - labelWidth - 28);
    for (const line of lines) {
      page.drawText(line, {
        x: MARGIN_X + 26 + labelWidth,
        y,
        size: 12,
        font: bold,
      });
      y -= 17;
    }
  }
  y -= 8;
  paragraph("Kegiatan tersebut diikuti oleh peserta sebagai berikut:");
  y -= 4;

  const noWidth = 34;
  const teamWidth = hasTeams ? 150 : 0;
  const noteWidth = 110;
  const nameWidth = usableWidth - noWidth - teamWidth - noteWidth;
  const columns = [
    { label: "No.", width: noWidth },
    { label: "Nama peserta", width: nameWidth },
    ...(hasTeams ? [{ label: "Kelompok", width: teamWidth }] : []),
    { label: "Keterangan", width: noteWidth },
  ];
  const drawRow = (cells: string[], header: boolean) => {
    const top = y;
    if (header) {
      page.drawRectangle({
        x: MARGIN_X,
        y: top - ROW_HEIGHT,
        width: usableWidth,
        height: ROW_HEIGHT,
        color: HEADER_BG,
      });
    }
    let x = MARGIN_X;
    columns.forEach((column, index) => {
      page.drawRectangle({
        x,
        y: top - ROW_HEIGHT,
        width: column.width,
        height: ROW_HEIGHT,
        borderColor: BORDER,
        borderWidth: 0.6,
      });
      const font = header ? bold : regular;
      const text = fitText(cells[index] ?? "", font, 11, column.width - 12);
      page.drawText(text, {
        x:
          index === 0
            ? x + (column.width - font.widthOfTextAtSize(text, 11)) / 2
            : x + 6,
        y: top - ROW_HEIGHT + 6,
        size: 11,
        font,
      });
      x += column.width;
    });
    y -= ROW_HEIGHT;
  };
  const newPage = () => {
    page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    pages.push(page);
    y = PAGE_HEIGHT - MARGIN_TOP;
  };
  const header = columns.map((c) => c.label);
  drawRow(header, true);
  if (input.participants.length === 0) {
    drawRow(["-", "Belum ada peserta", ...(hasTeams ? [""] : []), ""], false);
  }
  input.participants.forEach((participant, index) => {
    if (y - ROW_HEIGHT < MARGIN_BOTTOM) {
      newPage();
      drawRow(header, true);
    }
    drawRow(
      [
        String(index + 1),
        participant.name,
        ...(hasTeams ? [participant.team ?? "-"] : []),
        "",
      ],
      false,
    );
  });

  if (y - SIGNATURE_HEIGHT < MARGIN_BOTTOM) newPage();
  y -= 26;
  paragraph(
    "Demikian berita acara ini dibuat dengan sebenar-benarnya untuk dipergunakan sebagaimana mestinya.",
  );
  y -= 22;
  const leftX = MARGIN_X + 14;
  const rightX = PAGE_WIDTH - MARGIN_X - 200;
  const signY = y;
  page.drawText("Mengetahui,", { x: leftX, y: signY, size: 12, font: regular });
  page.drawText(
    pdfSafe(
      `.................., ${formatLongDate(input.generatedAt).replace(/^[^,]+, /, "")}`,
    ),
    { x: rightX, y: signY, size: 12, font: regular },
  );
  page.drawText(pdfSafe(input.creatorRole), {
    x: rightX,
    y: signY - 17,
    size: 12,
    font: regular,
  });
  const nameY = signY - 92;
  page.drawText("(......................................)", {
    x: leftX,
    y: nameY,
    size: 12,
    font: regular,
  });
  page.drawText(fitText(input.creatorName, bold, 12, 200), {
    x: rightX,
    y: nameY,
    size: 12,
    font: bold,
  });

  pages.forEach((p, index) => {
    const text = pdfSafe(`Halaman ${index + 1} dari ${pages.length}`);
    p.drawText(text, {
      x: PAGE_WIDTH - MARGIN_X - regular.widthOfTextAtSize(text, 9),
      y: 30,
      size: 9,
      font: regular,
      color: MUTED,
    });
  });

  return pdf.save();
}
