/* eslint-disable @next/next/no-img-element -- latar templat sertifikat kustom memakai endpoint file terautentikasi. */
"use client";

import { DownloadIcon, FileTextIcon, MinusIcon, PlusIcon } from "lucide-react";
import * as React from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  CERTIFICATE_SIGNATURE_BOX_RATIO,
  CERTIFICATE_SIGNATURE_KEYS,
  TELKOM_SIGNER_LAYOUTS,
  telkomSignerNameTop,
  visibleCertificateFields,
  type CertificateFieldKey,
  type CertificateLayoutConfig,
} from "@/lib/certificate-layout";

const MIN_ZOOM = 50;
const MAX_ZOOM = 150;
const ZOOM_STEP = 25;
const A4_WIDTH_PT = 841.89;
const A4_HEIGHT_PT = 595.28;

export type CertificateSignerView = {
  name: string;
  title: string;
  /** URL gambar tanda tangan, bila ada. */
  signatureSrc?: string | null;
};

export type CertificateCustomTemplateView = {
  fileId: string;
  contentType: string;
  layoutConfig: CertificateLayoutConfig;
};

export type CertificateViewerData = {
  number: string;
  issuer: string;
  title: string;
  recipient: string;
  eventTitle: string;
  issuedDateLabel: string;
  /** 1–3 penanda tangan, urut dari kiri ke kanan. */
  signers: CertificateSignerView[];
  /** Sebutan penerima di kalimat "Sebagai … dalam kegiatan". */
  role: string;
  finalScoreLabel: string;
  pdfHref: string;
  /** Kunci tampilan bawaan, mis. "telkom". */
  layout?: string;
  /** Tanggal terbit panjang untuk tampilan Telkom, mis. "12 Desember 2026". */
  issuedLongDateLabel?: string;
  customTemplate?: CertificateCustomTemplateView | null;
};

/** Pratinjau sertifikat A4 lanskap berbasis templat kustom (gambar + overlay atau PDF terender). */
export function CustomCertificateCanvas({
  template,
  recipient,
  role,
  eventTitle,
  issuedDateLabel,
  finalScoreLabel,
  pdfHref,
  signers,
}: {
  signers: CertificateSignerView[];
  template: CertificateCustomTemplateView;
  recipient: string;
  role: string;
  eventTitle: string;
  issuedDateLabel: string;
  finalScoreLabel: string;
  pdfHref: string;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(680);

  React.useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const measure = () => {
      const w = node.getBoundingClientRect().width;
      if (w > 0) setWidth(w);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (template.contentType === "application/pdf") {
    return (
      <article
        aria-label="Sertifikat kustom PDF"
        className="relative aspect-[1.414] w-full overflow-hidden border border-border bg-card shadow-sm"
      >
        <iframe
          src={`${pdfHref}?pratinjau=1#toolbar=0&navpanes=0`}
          title={`Pratinjau sertifikat ${recipient}`}
          className="size-full border-0"
        />
      </article>
    );
  }

  const values: Record<CertificateFieldKey, string> = {
    recipientName: recipient,
    role,
    eventTitle,
    issuedDate: issuedDateLabel,
    finalScore: `Nilai akhir: ${finalScoreLabel}`,
  };
  const scale = width / A4_WIDTH_PT;

  return (
    <article
      ref={containerRef}
      aria-label="Sertifikat"
      className="relative aspect-[1.414] w-full overflow-hidden border border-border bg-card shadow-sm select-none"
    >
      <img
        src={`/api/files/${template.fileId}`}
        alt={`Templat sertifikat ${eventTitle}`}
        className="size-full object-fill"
      />
      <div className="pointer-events-none absolute inset-0">
        {visibleCertificateFields(template.layoutConfig).map((field) => {
          const p = template.layoutConfig[field.key];
          const translateX =
            p.align === "left" ? "0%" : p.align === "right" ? "-100%" : "-50%";
          return (
            <span
              key={field.key}
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                transform: `translate(${translateX}, -50%)`,
                fontSize: `${Math.max(8, p.fontSize * scale)}px`,
                color: p.color,
                textAlign: p.align,
              }}
              className={`absolute leading-tight whitespace-nowrap ${field.bold ? "font-bold" : "font-normal"}`}
            >
              {values[field.key]}
            </span>
          );
        })}
        {CERTIFICATE_SIGNATURE_KEYS.map((key, index) => {
          const signer = signers[index];
          if (!signer?.signatureSrc) return null;
          const p = template.layoutConfig[key];
          return (
            <img
              key={key}
              src={signer.signatureSrc}
              alt={`Tanda tangan ${signer.name}`}
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: `${p.width}%`,
                aspectRatio: `1 / ${CERTIFICATE_SIGNATURE_BOX_RATIO}`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 object-contain"
            />
          );
        })}
      </div>
    </article>
  );
}

/**
 * Baris dan ukuran nama (cqw) mengikuti PDF: mengecil sampai 2,85 agar muat satu baris,
 * lebih panjang dari itu dipecah per kata menjadi paling banyak dua baris.
 */
function telkomNameLayout(name: string) {
  const words = name.trim().split(/\s+/);
  // Perkiraan lebar huruf kapital tebal (em); huruf lebar dan sempit dihitung terpisah.
  const width = (text: string) =>
    [...text.toUpperCase()].reduce(
      (sum, ch) =>
        sum + (/[MW]/.test(ch) ? 1 : /[I\s.,']/.test(ch) ? 0.4 : 0.78),
      0,
    );
  const wrap = (size: number) => {
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last !== undefined && width(`${last} ${word}`) * size <= 82) {
        lines[lines.length - 1] = `${last} ${word}`;
      } else {
        lines.push(word);
      }
    }
    return lines;
  };
  for (let size = 3.8; size > 0.8; size -= 0.05) {
    const lines = wrap(size);
    const fits = lines.every((line) => width(line) * size <= 82);
    if (fits && lines.length <= (size > 2.85 ? 1 : 2)) return { size, lines };
  }
  return { size: 0.8, lines: wrap(0.8).slice(0, 2) };
}

/** Penanda tangan templat bawaan: gambar tanda tangan, nama, lalu jabatan, berjajar dari kiri ke kanan. */
export function ClassicCertificateSigners({
  signers,
}: {
  signers: CertificateSignerView[];
}) {
  return (
    <div className="flex w-full items-end justify-evenly gap-2">
      {signers.map((signer, index) => (
        <div key={index} className="flex min-w-0 flex-1 flex-col items-center">
          {signer.signatureSrc && (
            <img
              src={signer.signatureSrc}
              alt={`Tanda tangan ${signer.name}`}
              className="h-8 w-24 object-contain sm:h-10 sm:w-32"
            />
          )}
          <span className="max-w-full font-semibold break-words text-foreground">
            {signer.name}
          </span>
          <span className="max-w-full break-words text-muted-foreground">
            {signer.title}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Ukuran huruf (cqw) yang mengecil seperti di PDF agar teks terpanjang muat di kolom penanda tangan. */
function telkomSignerFontSize(texts: string[], size: number, column: number) {
  const longest = Math.max(1, ...texts.map((text) => text.length));
  // Perkiraan lebar rata-rata huruf Helvetica: 0,52 em.
  const fitted = Math.min(size, column / (longest * 0.52));
  return `${(Math.max(8, fitted) / A4_WIDTH_PT) * 100}cqw`;
}

/** Tampilan bawaan "Telkom University": latar desain kampus, ukuran teks mengikuti lebar kanvas. */
export function TelkomCertificateCanvas({
  data,
}: {
  data: Pick<
    CertificateViewerData,
    | "number"
    | "recipient"
    | "eventTitle"
    | "issuer"
    | "signers"
    | "role"
    | "issuedDateLabel"
    | "issuedLongDateLabel"
  >;
}) {
  const name = telkomNameLayout(data.recipient);
  const signers = data.signers.slice(0, TELKOM_SIGNER_LAYOUTS.length);
  const signerLayout = TELKOM_SIGNER_LAYOUTS[Math.max(signers.length, 1) - 1]!;
  // Posisi vertikal (persen tinggi) dari jarak pt ke tepi atas halaman, sama dengan PDF.
  const top = (pt: number) => `${(pt / A4_HEIGHT_PT) * 100}%`;
  const lift = signerLayout.lift;
  const maxWidth = `${(signerLayout.column / A4_WIDTH_PT) * 100}%`;
  const titleSize = telkomSignerFontSize(
    signers.map((signer) => signer.title),
    signerLayout.fontSize,
    signerLayout.column,
  );
  const nameSize = telkomSignerFontSize(
    signers.map((signer) => signer.name),
    signerLayout.fontSize,
    signerLayout.column,
  );
  // Lebar huruf di atas hanya perkiraan; bila nama tetap lebih lebar dari kanvas, perkecil sesuai ukuran nyata.
  const nameRef = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const fit = () => {
      const el = nameRef.current;
      const available = el?.parentElement?.clientWidth;
      if (!el || !available) return;
      el.style.transform = "";
      const ratio = available / el.scrollWidth;
      if (ratio < 1) el.style.transform = `scale(${ratio})`;
    };
    fit();
    // Ukur ulang setelah font web selesai dimuat.
    void document.fonts?.ready.then(fit);
  }, [data.recipient]);
  return (
    <article
      aria-label="Sertifikat"
      className="@container relative aspect-[1.414] w-full overflow-hidden bg-card text-center text-black shadow-sm"
    >
      <img
        src="/images/sertifikat-telkom.jpg"
        alt=""
        className="absolute inset-0 size-full"
      />
      <span className="absolute top-[18.6%] left-[10%] text-[1.45cqw] leading-none">
        No: {data.number}
      </span>
      <div className="absolute inset-x-[9%] top-[22.8%] flex flex-col items-center gap-[2.2cqw] leading-none">
        <span className="text-[1.9cqw]">Diberikan Kepada</span>
        <span
          ref={nameRef}
          style={{ fontSize: `${name.size}cqw` }}
          className="flex flex-col items-center gap-[0.25em] font-bold whitespace-nowrap uppercase"
        >
          {name.lines.map((line, index) => (
            <span key={index}>{line}</span>
          ))}
        </span>
      </div>
      <div className="absolute inset-x-[9%] top-[40.8%] flex flex-col items-center gap-[0.7cqw] text-[1.9cqw] leading-tight">
        <span>
          Sebagai <strong>{data.role}</strong> dalam kegiatan:
        </span>
        <span className="line-clamp-2">{data.eventTitle}</span>
        <span className="line-clamp-2">
          yang diselenggarakan oleh {data.issuer}.
        </span>
      </div>
      <span
        style={{ top: top(387 - lift) }}
        className="absolute inset-x-[9%] text-[1.9cqw] leading-none"
      >
        {data.issuedLongDateLabel ?? data.issuedDateLabel}
      </span>
      {signers.map((signer, index) => {
        const left = `${50 + (signerLayout.offsets[index]! / A4_WIDTH_PT) * 100}%`;
        return (
          <React.Fragment key={index}>
            <span
              style={{
                left,
                top: top(421 - lift - signerLayout.fontSize * 0.8),
                fontSize: titleSize,
                maxWidth,
              }}
              className="absolute -translate-x-1/2 truncate leading-none"
            >
              {signer.title}
            </span>
            {signer.signatureSrc && (
              <img
                src={signer.signatureSrc}
                alt={`Tanda tangan ${signer.name}`}
                style={{
                  left,
                  top: top(430 - lift),
                  width: `${(signerLayout.box[0] / A4_WIDTH_PT) * 100}%`,
                  height: `${(signerLayout.box[1] / A4_HEIGHT_PT) * 100}%`,
                }}
                className="absolute -translate-x-1/2 object-contain"
              />
            )}
            <span
              style={{
                left,
                top: top(
                  telkomSignerNameTop(signerLayout) -
                    signerLayout.fontSize * 0.8,
                ),
                fontSize: nameSize,
                maxWidth,
              }}
              className="absolute -translate-x-1/2 truncate leading-none underline"
            >
              {signer.name}
            </span>
          </React.Fragment>
        );
      })}
    </article>
  );
}

/** Penampil pratinjau sertifikat A4 lanskap dengan kontrol zoom 50%–150% dan tombol unduh PDF. */
export function CertificateViewer({ data }: { data: CertificateViewerData }) {
  const [zoom, setZoom] = React.useState(100);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <h2 className="text-h3 text-foreground">Pratinjau sertifikat</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Kontrol perbesaran pratinjau"
            className="inline-flex items-center rounded-lg border border-input bg-card"
          >
            <button
              type="button"
              aria-label="Perkecil pratinjau"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
              className="inline-flex size-8 items-center justify-center rounded-l-lg text-foreground outline-none hover:bg-muted focus-visible:shadow-focus-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <MinusIcon aria-hidden="true" className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Atur ulang perbesaran ke 100%"
              onClick={() => setZoom(100)}
              className="min-w-13 px-2 text-center text-button-s text-foreground outline-none hover:bg-muted focus-visible:shadow-focus-ring"
            >
              {zoom}%
            </button>
            <button
              type="button"
              aria-label="Perbesar pratinjau"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
              className="inline-flex size-8 items-center justify-center rounded-r-lg text-foreground outline-none hover:bg-muted focus-visible:shadow-focus-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <PlusIcon aria-hidden="true" className="size-3.5" />
            </button>
          </div>
          <span className="text-small text-muted-foreground">1 / 1</span>
          <a href={data.pdfHref} className={buttonVariants({ size: "sm" })}>
            Unduh PDF
            <DownloadIcon aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="overflow-x-auto bg-muted p-3 sm:p-8">
        <div
          className="mx-auto transition-[width] duration-150"
          style={{
            width: zoom === 100 ? "100%" : `${zoom}%`,
            maxWidth: `${Math.round((768 * zoom) / 100)}px`,
          }}
        >
          {data.customTemplate ? (
            <CustomCertificateCanvas
              template={data.customTemplate}
              recipient={data.recipient}
              role={data.role}
              eventTitle={data.eventTitle}
              issuedDateLabel={data.issuedDateLabel}
              finalScoreLabel={data.finalScoreLabel}
              pdfHref={data.pdfHref}
              signers={data.signers}
            />
          ) : data.layout === "telkom" ? (
            <TelkomCertificateCanvas data={data} />
          ) : (
            <article
              aria-label="Sertifikat"
              className="flex min-h-64 w-full flex-col items-center justify-between gap-3 overflow-hidden border-t-8 border-primary-500 bg-card px-4 py-5 text-center shadow-sm sm:aspect-[1.414] sm:min-h-0 sm:gap-0 sm:px-10 sm:py-8"
            >
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-caption-strong text-primary-600 uppercase sm:text-small-strong">
                  {data.issuer}
                </span>
                <span className="text-caption-s font-normal text-muted-foreground sm:text-caption">
                  No. {data.number}
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                <span className="text-h2 tracking-wide text-foreground sm:text-display">
                  SERTIFIKAT
                </span>
                <span className="text-caption-s text-label uppercase sm:text-small-strong">
                  {data.title}
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                <span className="text-caption-s font-normal text-muted-foreground sm:text-small">
                  Diberikan kepada
                </span>
                <span className="text-h3 text-primary-600 sm:text-display">
                  {data.recipient}
                </span>
                <span className="text-caption-s font-normal text-muted-foreground sm:text-small">
                  Sebagai {data.role}, telah menyelesaikan seluruh milestone
                  pembelajaran pada acara
                </span>
                <span className="text-small-strong text-foreground sm:text-h2">
                  {data.eventTitle}
                </span>
              </div>
              {data.signers.length > 1 && (
                <div className="w-full text-caption-s font-normal sm:text-small">
                  <ClassicCertificateSigners signers={data.signers} />
                </div>
              )}
              <div className="grid w-full grid-cols-3 items-end gap-2 text-caption-s font-normal sm:text-small">
                <div className="flex flex-col">
                  <span className="font-semibold text-muted-foreground uppercase">
                    Tanggal terbit
                  </span>
                  <span className="text-foreground">
                    {data.issuedDateLabel}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  {data.signers.length === 1 && (
                    <ClassicCertificateSigners signers={data.signers} />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-muted-foreground uppercase">
                    Hasil pencapaian
                  </span>
                  <span className="text-foreground">
                    Nilai akhir: {data.finalScoreLabel}
                  </span>
                </div>
              </div>
            </article>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1 px-4 py-3 text-caption text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <span className="flex items-center gap-2">
          <FileTextIcon aria-hidden="true" className="size-4" />
          No. {data.number}
        </span>
        <span>PDF | A4 lanskap | 1 halaman</span>
      </div>
    </section>
  );
}
