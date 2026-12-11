import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  PDFDocument,
  rgb,
  StandardFonts,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";

import type { CertificateData } from "@/lib/certificate";
import {
  CERTIFICATE_SIGNATURE_BOX_RATIO,
  CERTIFICATE_SIGNATURE_KEYS,
  CLASSIC_SIGNER_LAYOUTS,
  hexToRgbRatio,
  isOversizedSignaturePng,
  TELKOM_SIGNER_LAYOUTS,
  telkomSignerNameTop,
  visibleCertificateFields,
  type CertificateFieldKey,
} from "@/lib/certificate-layout";
import { formatDate, formatLongDate, formatScore } from "@/lib/format";
import { readObjectBytes } from "@/lib/storage";

const PRIMARY = rgb(0.145, 0.388, 0.922);
const INK = rgb(0.067, 0.094, 0.153);
const MUTED = rgb(0.392, 0.455, 0.545);
const A4_WIDTH = 841.89;
const A4_HEIGHT = 595.28;

/** Font standar PDF hanya mendukung Latin-1; karakter lain diganti "?". */
function latin1(text: string) {
  return text.replace(/[–—]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

/** Gambar tanda tangan tiap penanda tangan; `null` bila tidak ada atau berkasnya gagal dibaca (sertifikat tetap terbit). */
function embedSignatures(pdf: PDFDocument, data: CertificateData) {
  return Promise.all(
    data.signers.map((signer) => embedSignature(pdf, data, signer.signature)),
  );
}

async function embedSignature(
  pdf: PDFDocument,
  data: CertificateData,
  signature: CertificateData["signers"][number]["signature"],
) {
  if (!signature) return null;
  try {
    const bytes = await readObjectBytes(signature.fileKey);
    if (signature.contentType !== "image/png") return await pdf.embedJpg(bytes);
    if (isOversizedSignaturePng(bytes)) throw new Error("PNG terlalu besar");
    return await pdf.embedPng(bytes);
  } catch (error) {
    console.error(
      `Tanda tangan sertifikat ${data.number} gagal dimuat; dicetak tanpa tanda tangan.`,
      error instanceof Error ? `${error.name}: ${error.message}` : "unknown",
    );
    return null;
  }
}

const MIN_FITTED_SIZE = 8;

/** Ukuran huruf terbesar (paling kecil 8 pt) agar teks muat dalam `maxWidth`. */
function fitSize(text: string, font: PDFFont, size: number, maxWidth: number) {
  let fitted = size;
  while (
    fitted > MIN_FITTED_SIZE &&
    font.widthOfTextAtSize(text, fitted) > maxWidth
  ) {
    fitted -= 0.5;
  }
  return fitted;
}

/** Memotong teks dengan "..." bila pada ukuran itu masih lebih lebar dari `maxWidth`. */
function clipText(text: string, font: PDFFont, size: number, maxWidth: number) {
  let clipped = latin1(text);
  if (font.widthOfTextAtSize(clipped, size) <= maxWidth) return clipped;
  while (
    clipped.length > 1 &&
    font.widthOfTextAtSize(`${clipped}...`, size) > maxWidth
  ) {
    clipped = clipped.slice(0, -1).trimEnd();
  }
  return `${clipped}...`;
}

/** Menggambar gambar utuh di tengah kotak; `top` adalah jarak tepi atas kotak dari tepi atas halaman. */
function drawContained(
  page: PDFPage,
  image: PDFImage,
  box: { centerX: number; top: number; width: number; height: number },
) {
  const scale = Math.min(box.width / image.width, box.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  page.drawImage(image, {
    x: box.centerX - width / 2,
    y: A4_HEIGHT - box.top - (box.height + height) / 2,
    width,
    height,
  });
}

/** Menggambar 4 bidang dinamis di atas templat sertifikat kustom (PDF/JPG/PNG). */
async function renderCustomCertificatePdf(data: CertificateData) {
  const custom = data.customTemplate!;
  const bytes = await readObjectBytes(custom.fileKey);
  if (bytes.length === 0) throw new Error("Empty template bytes");

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Sertifikat ${data.number}`);
  pdf.setAuthor(data.issuer);
  const page = pdf.addPage([A4_WIDTH, A4_HEIGHT]);

  if (custom.contentType === "application/pdf") {
    const srcPdf = await PDFDocument.load(bytes);
    const srcPages = srcPdf.getPages();
    if (srcPages.length === 0) throw new Error("Empty source PDF");
    const embedded = await pdf.embedPage(srcPages[0]!);
    page.drawPage(embedded, {
      x: 0,
      y: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    });
  } else if (custom.contentType === "image/png") {
    const img = await pdf.embedPng(bytes);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    });
  } else if (custom.contentType === "image/jpeg") {
    const img = await pdf.embedJpg(bytes);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    });
  } else {
    throw new Error("Unsupported custom template content type");
  }

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const values: Record<CertificateFieldKey, string> = {
    recipientName: data.recipient,
    role: data.role,
    eventTitle: data.eventTitle,
    issuedDate: formatDate(data.issuedAt),
    finalScore: `Nilai akhir: ${formatScore(data.finalScore)}`,
  };

  for (const field of visibleCertificateFields(custom.layoutConfig)) {
    const placement = custom.layoutConfig[field.key];
    const font = field.bold ? bold : regular;
    const text = latin1(values[field.key]);
    const textWidth = font.widthOfTextAtSize(text, placement.fontSize);
    const anchorX = (placement.x / 100) * A4_WIDTH;
    const x =
      placement.align === "left"
        ? anchorX
        : placement.align === "right"
          ? anchorX - textWidth
          : anchorX - textWidth / 2;
    const y =
      A4_HEIGHT - (placement.y / 100) * A4_HEIGHT - placement.fontSize * 0.35;
    const { r, g, b } = hexToRgbRatio(placement.color);
    page.drawText(text, {
      x,
      y,
      size: placement.fontSize,
      font,
      color: rgb(r, g, b),
    });
  }

  const signatures = await embedSignatures(pdf, data);
  signatures.forEach((signature, index) => {
    const key = CERTIFICATE_SIGNATURE_KEYS[index];
    if (!signature || !key) return;
    const placement = custom.layoutConfig[key];
    const width = (placement.width / 100) * A4_WIDTH;
    const height = width * CERTIFICATE_SIGNATURE_BOX_RATIO;
    drawContained(page, signature, {
      centerX: (placement.x / 100) * A4_WIDTH,
      top: (placement.y / 100) * A4_HEIGHT - height / 2,
      width,
      height,
    });
  });

  return pdf.save();
}

function wrapLines(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
) {
  const lines: string[] = [];
  let line = "";
  for (const word of latin1(text).split(/\s+/)) {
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

/** Templat bawaan "Telkom University": latar desain kampus dengan teks sertifikat di tengah. */
async function renderTelkomCertificatePdf(data: CertificateData) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Sertifikat ${data.number}`);
  pdf.setAuthor(data.issuer);
  const page = pdf.addPage([A4_WIDTH, A4_HEIGHT]);
  const background = await pdf.embedJpg(
    await readFile(
      path.join(process.cwd(), "public/images/sertifikat-telkom.jpg"),
    ),
  );
  page.drawImage(background, {
    x: 0,
    y: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
  });
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const black = rgb(0, 0, 0);
  const mid = A4_WIDTH / 2;
  const maxWidth = A4_WIDTH - 150;
  /** `top` adalah jarak garis dasar teks dari tepi atas halaman. */
  const center = (
    text: string,
    top: number,
    size: number,
    font: PDFFont,
    centerX = mid,
  ) => {
    const safe = latin1(text);
    const width = font.widthOfTextAtSize(safe, size);
    page.drawText(safe, {
      x: centerX - width / 2,
      y: A4_HEIGHT - top,
      size,
      font,
      color: black,
    });
    return width;
  };

  page.drawText(latin1(`No: ${data.number}`), {
    x: 84,
    y: A4_HEIGHT - 122,
    size: 12,
    font: regular,
    color: black,
  });
  center("Diberikan Kepada", 149, 16, regular);
  // Nama mengecil sampai 24 pt agar muat satu baris; lebih panjang dari itu dipecah paling banyak dua baris.
  const name = data.recipient.toUpperCase();
  let nameSize = 32;
  while (
    nameSize > 24 &&
    bold.widthOfTextAtSize(latin1(name), nameSize) > maxWidth
  ) {
    nameSize -= 1;
  }
  let nameLines = wrapLines(name, bold, nameSize, maxWidth);
  const nameOverflows = () =>
    nameLines.length > 2 ||
    nameLines.some((l) => bold.widthOfTextAtSize(l, nameSize) > maxWidth);
  while (nameOverflows() && nameSize > 8) {
    nameSize -= 1;
    nameLines = wrapLines(name, bold, nameSize, maxWidth);
  }
  if (nameLines.length < 2) {
    center(name, 208, nameSize, bold);
  } else {
    center(nameLines[0], 196, nameSize, bold);
    center(nameLines[1], 196 + nameSize * 1.25, nameSize, bold);
  }

  const prefix = "Sebagai ";
  const role = latin1(data.role);
  const suffix = " dalam kegiatan:";
  const total =
    regular.widthOfTextAtSize(prefix + suffix, 16) +
    bold.widthOfTextAtSize(role, 16);
  let x = mid - total / 2;
  for (const [text, font] of [
    [prefix, regular],
    [role, bold],
    [suffix, regular],
  ] as const) {
    page.drawText(text, {
      x,
      y: A4_HEIGHT - 256,
      size: 16,
      font,
      color: black,
    });
    x += font.widthOfTextAtSize(text, 16);
  }
  let top = 287;
  for (const line of [
    ...wrapLines(data.eventTitle, regular, 16, maxWidth).slice(0, 2),
    ...wrapLines(
      `yang diselenggarakan oleh ${data.issuer}.`,
      regular,
      16,
      maxWidth,
    ).slice(0, 2),
  ]) {
    center(line, top, 16, regular);
    top += 22;
  }
  const signers = data.signers.slice(0, TELKOM_SIGNER_LAYOUTS.length);
  const layout = TELKOM_SIGNER_LAYOUTS[signers.length - 1]!;
  const nameTop = telkomSignerNameTop(layout);
  const signatures = await embedSignatures(pdf, data);
  center(
    formatLongDate(data.issuedAt).replace(/^[^,]+, /, ""),
    400 - layout.lift,
    16,
    regular,
  );
  // Satu ukuran huruf per baris agar nama dan jabatan semua penanda tangan seragam.
  const fit = (texts: string[]) =>
    Math.min(
      ...texts.map((text) =>
        fitSize(latin1(text), regular, layout.fontSize, layout.column),
      ),
    );
  const titleSize = fit(signers.map((signer) => signer.title));
  const signerNameSize = fit(signers.map((signer) => signer.name));
  signers.forEach((signer, index) => {
    const centerX = mid + layout.offsets[index]!;
    center(
      clipText(signer.title, regular, titleSize, layout.column),
      429 - layout.lift,
      titleSize,
      regular,
      centerX,
    );
    const signature = signatures[index];
    if (signature) {
      drawContained(page, signature, {
        centerX,
        top: 436 - layout.lift,
        width: layout.box[0],
        height: layout.box[1],
      });
    }
    const nameWidth = center(
      clipText(signer.name, regular, signerNameSize, layout.column),
      nameTop,
      signerNameSize,
      regular,
      centerX,
    );
    page.drawLine({
      start: { x: centerX - nameWidth / 2, y: A4_HEIGHT - nameTop - 3 },
      end: { x: centerX + nameWidth / 2, y: A4_HEIGHT - nameTop - 3 },
      thickness: 0.8,
      color: black,
    });
  });
  return pdf.save();
}

/** Sertifikat A4 lanskap satu halaman (templat kustom jika diatur, fallback bawaan). */
export async function renderCertificatePdf(data: CertificateData) {
  if (data.customTemplate) {
    try {
      return await renderCustomCertificatePdf(data);
    } catch (error) {
      // Fallback ke templat bawaan jika berkas templat kustom gagal dibaca; catat agar bisa ditelusuri.
      console.error(
        `Templat sertifikat kustom gagal dipakai untuk ${data.number}; memakai templat bawaan.`,
        error instanceof Error ? `${error.name}: ${error.message}` : "unknown",
      );
    }
  }
  if (data.layout === "telkom") return renderTelkomCertificatePdf(data);
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Sertifikat ${data.number}`);
  pdf.setAuthor(data.issuer);
  const page = pdf.addPage([A4_WIDTH, A4_HEIGHT]);
  const { width, height } = page.getSize();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const center = (
    text: string,
    y: number,
    size: number,
    font: PDFFont,
    color = INK,
    x = width / 2,
  ) => {
    const safe = latin1(text);
    page.drawText(safe, {
      x: x - font.widthOfTextAtSize(safe, size) / 2,
      y,
      size,
      font,
      color,
    });
  };

  page.drawRectangle({
    x: 0,
    y: height - 14,
    width,
    height: 14,
    color: PRIMARY,
  });
  center(data.issuer.toUpperCase(), height - 80, 14, bold, PRIMARY);
  center(`No. ${data.number}`, height - 100, 10, regular, MUTED);
  center("SERTIFIKAT", height - 160, 44, bold);
  center(data.title.toUpperCase(), height - 190, 14, bold, MUTED);
  center("Diberikan kepada", height - 230, 12, regular, MUTED);
  center(data.recipient, height - 275, 34, bold, PRIMARY);
  center(
    `Sebagai ${data.role}, telah menyelesaikan seluruh milestone pembelajaran pada acara`,
    height - 305,
    12,
    regular,
    MUTED,
  );
  center(data.eventTitle, height - 340, 20, bold);
  const signers = data.signers.slice(0, CLASSIC_SIGNER_LAYOUTS.length);
  const layout = CLASSIC_SIGNER_LAYOUTS[signers.length - 1]!;
  const signatures = await embedSignatures(pdf, data);
  // Dengan tanda tangan, nama penanda tangan turun agar gambar muat di atasnya.
  const signerShift = signatures.some(Boolean) ? 14 : 0;
  signers.forEach((signer, index) => {
    const centerX = (width * layout.centers[index]!) / 100;
    const signature = signatures[index];
    if (signature) {
      drawContained(page, signature, {
        centerX,
        top: 352,
        width: layout.box[0],
        height: layout.box[1],
      });
    }
    const nameSize = fitSize(
      latin1(signer.name),
      bold,
      layout.nameSize,
      layout.column,
    );
    const titleSize = fitSize(latin1(signer.title), regular, 10, layout.column);
    center(
      clipText(signer.name, bold, nameSize, layout.column),
      height - 395 - signerShift,
      nameSize,
      bold,
      INK,
      centerX,
    );
    center(
      clipText(signer.title, regular, titleSize, layout.column),
      height - 412 - signerShift,
      titleSize,
      regular,
      MUTED,
      centerX,
    );
  });
  center("TANGGAL TERBIT", height - 455, 9, bold, MUTED, width * 0.3);
  center(
    formatDate(data.issuedAt),
    height - 475,
    12,
    regular,
    INK,
    width * 0.3,
  );
  center("HASIL PENCAPAIAN", height - 455, 9, bold, MUTED, width * 0.7);
  center(
    `Nilai akhir: ${formatScore(data.finalScore)}`,
    height - 475,
    12,
    regular,
    INK,
    width * 0.7,
  );
  center("Becraft - Pembelajaran berbasis proyek", 40, 9, regular, MUTED);
  return pdf.save();
}
