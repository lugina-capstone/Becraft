/* eslint-disable @next/next/no-img-element -- pratinjau gambar templat memakai endpoint file terautentikasi. */
"use client";

import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  AwardIcon,
  CircleCheckIcon,
  FileTextIcon,
  MoveIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import * as React from "react";

import { SectionCard } from "@/app/(app)/_components/section-card";
import type { Errors } from "@/app/(app)/ruang-kerja/acara/_wizard/event-wizard";
import type { WizardData } from "@/app/(app)/ruang-kerja/acara/_wizard/load";
import { SectionTitle } from "@/app/(app)/ruang-kerja/acara/_wizard/step-info";
import {
  ClassicCertificateSigners,
  TelkomCertificateCanvas,
} from "@/app/(app)/sertifikat/[number]/_components/certificate-viewer";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CERTIFICATE_COLOR_SWATCHES,
  CERTIFICATE_FIELD_META,
  CERTIFICATE_SIGNATURE_BOX_RATIO,
  CERTIFICATE_SIGNATURE_KEYS,
  clampFontSize,
  clampPercent,
  clampSignatureWidth,
  DEFAULT_CERTIFICATE_LAYOUT,
  DEFAULT_CERTIFICATE_SIGNER_TITLE,
  defaultSignaturePlacements,
  isAllowedCertificateMime,
  isAllowedSignatureMime,
  MAX_CERTIFICATE_SIGNATURE_SIZE,
  MAX_CERTIFICATE_SIGNERS,
  MAX_CERTIFICATE_TEMPLATE_SIZE,
  visibleCertificateFields,
  type CertificateFieldKey,
  type CertificateFieldPlacement,
  type CertificateLayoutConfig,
  type CertificateSignatureKey,
  type CertificateSignaturePlacement,
  type CertificateTextAlign,
  DEFAULT_CERTIFICATE_ROLE,
} from "@/lib/certificate-layout";
import { formatDate, formatFileSize, formatLongDate } from "@/lib/format";
import {
  INVALID_FILE_MESSAGE,
  uploadFileWithReason,
} from "@/lib/upload-client";
import { cn } from "@/lib/utils";

type Certificate = WizardData["certificate"];

/**
 * Posisi tanda tangan templat kustom setelah jumlah penanda tangan berubah. Posisi yang belum
 * digeser mengikuti susunan awal untuk jumlah baru; yang sudah digeser dipertahankan.
 */
function resizeSignaturePlacements(
  layout: CertificateLayoutConfig,
  count: number,
  nextCount: number,
  removedIndex?: number,
): CertificateLayoutConfig {
  const current = CERTIFICATE_SIGNATURE_KEYS.map((key) => layout[key]);
  const untouched = defaultSignaturePlacements(count)
    .slice(0, count)
    .every(
      (p, i) =>
        p.x === current[i]!.x &&
        p.y === current[i]!.y &&
        p.width === current[i]!.width,
    );
  const defaults = defaultSignaturePlacements(nextCount);
  const kept = current
    .slice(0, count)
    .filter((_, index) => index !== removedIndex);
  const next = untouched ? defaults : [...kept, ...defaults.slice(kept.length)];
  const result = { ...layout };
  CERTIFICATE_SIGNATURE_KEYS.forEach((key, index) => {
    result[key] = { ...next[index]! };
  });
  return result;
}

const A4_WIDTH_PT = 841.89;

const ALIGN_OPTIONS: {
  value: CertificateTextAlign;
  label: string;
  icon: typeof AlignLeftIcon;
}[] = [
  { value: "left", label: "Kiri", icon: AlignLeftIcon },
  { value: "center", label: "Tengah", icon: AlignCenterIcon },
  { value: "right", label: "Kanan", icon: AlignRightIcon },
];

/** Langkah 4: ambang kelulusan (KKM), rincian sertifikat, atau unggah templat A4 + pemetaan posisi. */
function StepCertificate({
  data,
  title,
  value,
  onChange,
  onUploadingChange,
  errors,
}: {
  /** Dipanggil saat unggahan templat atau tanda tangan mulai dan selesai. */
  onUploadingChange?: (uploading: boolean) => void;
  data: WizardData;
  title: string;
  value: Certificate;
  onChange: (value: Certificate) => void;
  errors: Errors;
}) {
  const [selectedField, setSelectedField] =
    React.useState<CertificateFieldKey>("recipientName");
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  /** Indeks penanda tangan yang tanda tangannya sedang dipilih di kanvas templat kustom. */
  const [signatureSelected, setSignatureSelected] = React.useState<
    number | null
  >(null);
  /** Indeks penanda tangan yang tanda tangannya sedang diunggah. */
  const [uploadingSigner, setUploadingSigner] = React.useState<number | null>(
    null,
  );
  const signatureUploading = uploadingSigner !== null;
  const [signatureErrors, setSignatureErrors] = React.useState<
    Record<number, string>
  >({});
  const signatureInputRef = React.useRef<HTMLInputElement>(null);
  const signatureTargetRef = React.useRef(0);
  const [canvasWidth, setCanvasWidth] = React.useState(640);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const draggingRef = React.useRef<
    CertificateFieldKey | CertificateSignatureKey | null
  >(null);

  React.useEffect(() => {
    const node = canvasRef.current;
    if (!node) return;
    const updateWidth = () => {
      const next = node.getBoundingClientRect().width;
      if (next > 0) setCanvasWidth(next);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, [value.certificateMode, value.certificateEnabled]);

  const anyUploading = uploading || signatureUploading;
  React.useEffect(() => {
    onUploadingChange?.(anyUploading);
    return () => onUploadingChange?.(false);
  }, [anyUploading, onUploadingChange]);

  const set = <K extends keyof Certificate>(key: K, next: Certificate[K]) =>
    onChange({ ...value, [key]: next });
  // Isian terbaru untuk dipakai setelah unggahan selesai, agar ketikan selama unggah tidak tertimpa.
  const latestValue = React.useRef(value);
  React.useEffect(() => {
    latestValue.current = value;
  }, [value]);

  const templates = data.templates.map((t) => ({ value: t.id, label: t.name }));
  const selectedTemplateLayout = data.templates.find(
    (t) => t.id === value.certificateTemplateId,
  )?.layout;
  const layout = value.customTemplateLayout;
  const signers = value.certificateSigners;
  /** Penanda tangan yang sudah punya gambar, beserta kunci posisinya di templat kustom. */
  const signatureMarkers = signers.flatMap((signer, index) => {
    const key = CERTIFICATE_SIGNATURE_KEYS[index];
    return signer.signatureFile && key
      ? [
          {
            index,
            key,
            label:
              signers.length > 1 ? `Tanda tangan ${index + 1}` : "Tanda tangan",
            src: `/api/files/${signer.signatureFile.id}`,
            placement: layout[key],
          },
        ]
      : [];
  });
  const activeSignature =
    signatureMarkers.find((marker) => marker.index === signatureSelected) ??
    null;
  const signatureActive = activeSignature !== null;
  const previewSigners = signers.map((signer, index) => ({
    name:
      signer.name.trim() ||
      (index === 0 ? data.creatorName : "Nama penanda tangan"),
    title: signer.title.trim() || DEFAULT_CERTIFICATE_SIGNER_TITLE,
    signatureSrc: signer.signatureFile
      ? `/api/files/${signer.signatureFile.id}`
      : null,
  }));
  const visibleFields = visibleCertificateFields(layout);
  const activePlacement = layout[selectedField];
  const activeMeta = CERTIFICATE_FIELD_META.find(
    (m) => m.key === selectedField,
  )!;

  const roleValue = value.certificateRole.trim() || DEFAULT_CERTIFICATE_ROLE;
  const sampleValues: Record<CertificateFieldKey, string> = {
    recipientName: "Aisyah Putri",
    role: roleValue,
    eventTitle: title.trim() || "Desain Identitas Visual",
    issuedDate: formatDate(new Date()),
    finalScore: `Nilai akhir: ${Number.isNaN(value.kkm) ? 80 : Math.min(100, Math.max(value.kkm + 5, 80))}`,
  };

  function updateFieldPlacement(
    fieldKey: CertificateFieldKey,
    patch: Partial<CertificateFieldPlacement>,
  ) {
    onChange({
      ...value,
      customTemplateLayout: {
        ...layout,
        [fieldKey]: {
          ...layout[fieldKey],
          ...patch,
        },
      },
    });
  }

  function updateSignaturePlacement(
    key: CertificateSignatureKey,
    patch: Partial<CertificateSignaturePlacement>,
  ) {
    onChange({
      ...value,
      customTemplateLayout: {
        ...layout,
        [key]: { ...layout[key], ...patch },
      },
    });
  }

  function updateSigner(
    index: number,
    patch: Partial<Certificate["certificateSigners"][number]>,
  ) {
    set(
      "certificateSigners",
      signers.map((signer, i) =>
        i === index ? { ...signer, ...patch } : signer,
      ),
    );
  }

  function addSigner() {
    if (signers.length >= MAX_CERTIFICATE_SIGNERS) return;
    onChange({
      ...value,
      certificateSigners: [
        ...signers,
        { name: "", title: "", signatureFile: null },
      ],
      customTemplateLayout: resizeSignaturePlacements(
        layout,
        signers.length,
        signers.length + 1,
      ),
    });
  }

  function removeSigner(index: number) {
    if (signers.length <= 1) return;
    setSignatureErrors({});
    setSignatureSelected(null);
    onChange({
      ...value,
      certificateSigners: signers.filter((_, i) => i !== index),
      customTemplateLayout: resizeSignaturePlacements(
        layout,
        signers.length,
        signers.length - 1,
        index,
      ),
    });
  }

  const setSignatureError = (index: number, message: string | null) =>
    setSignatureErrors((current) => {
      const next = { ...current };
      if (message) next[index] = message;
      else delete next[index];
      return next;
    });

  async function handleSignatureUpload(index: number, file: File | undefined) {
    if (!file) return;
    setSignatureError(index, null);
    if (!isAllowedSignatureMime(file.type)) {
      setSignatureError(index, "Format tanda tangan harus PNG atau JPG.");
      return;
    }
    if (file.size > MAX_CERTIFICATE_SIGNATURE_SIZE) {
      setSignatureError(
        index,
        "Ukuran berkas tanda tangan melebihi batas 1 MB.",
      );
      return;
    }
    setUploadingSigner(index);
    const result = await uploadFileWithReason(file);
    setUploadingSigner(null);
    if (!result.file) {
      setSignatureError(
        index,
        result.reason === "invalid"
          ? INVALID_FILE_MESSAGE
          : "Gagal mengunggah tanda tangan. Coba lagi.",
      );
      return;
    }
    const signatureFile = {
      id: result.file.id,
      name: result.file.name,
      size: result.file.size,
    };
    const latest = latestValue.current;
    onChange({
      ...latest,
      certificateSigners: latest.certificateSigners.map((signer, i) =>
        i === index ? { ...signer, signatureFile } : signer,
      ),
    });
  }

  function pickSignature(index: number) {
    signatureTargetRef.current = index;
    signatureInputRef.current?.click();
  }

  const roleField = (
    <FormField
      id="cert-role"
      label="Sebagai"
      description="Sebutan penerima di sertifikat, berlaku untuk semua peserta acara ini. Tidak dapat diubah setelah acara diterbitkan."
      error={errors.certificateRole}
    >
      <Input
        id="cert-role"
        value={value.certificateRole}
        maxLength={60}
        placeholder={DEFAULT_CERTIFICATE_ROLE}
        onChange={(e) => set("certificateRole", e.target.value)}
        aria-invalid={Boolean(errors.certificateRole)}
      />
    </FormField>
  );
  const showSignerNames = value.certificateMode === "details";
  const signersField = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-small-strong text-foreground">
          Penanda tangan
        </span>
        <p className="text-caption text-muted-foreground">
          {showSignerNames
            ? `Paling banyak ${MAX_CERTIFICATE_SIGNERS} orang, dicetak berjajar dari kiri ke kanan. `
            : `Paling banyak ${MAX_CERTIFICATE_SIGNERS} tanda tangan; posisinya diatur di kanvas di bawah. `}
          Tanda tangan opsional: PNG atau JPG, maksimal 1 MB dan 2000 × 2000
          piksel. PNG berlatar transparan disarankan.
        </p>
      </div>
      <input
        ref={signatureInputRef}
        type="file"
        aria-label="Berkas tanda tangan"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        className="sr-only"
        onChange={(e) => {
          void handleSignatureUpload(
            signatureTargetRef.current,
            e.target.files?.[0],
          );
          e.target.value = "";
        }}
      />
      {signers.map((signer, index) => {
        const file = signer.signatureFile;
        const signatureError =
          signatureErrors[index] ??
          errors[`certificateSigners.${index}.signatureFileId`];
        const nameError = errors[`certificateSigners.${index}.name`];
        const titleError = errors[`certificateSigners.${index}.title`];
        return (
          <div
            key={index}
            className="flex flex-col gap-3 rounded-xl border border-border p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-small-strong text-foreground">
                Penanda tangan {index + 1}
              </span>
              {signers.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={signatureUploading}
                  aria-label={`Hapus penanda tangan ${index + 1}`}
                  onClick={() => removeSigner(index)}
                >
                  <Trash2Icon aria-hidden="true" />
                  Hapus
                </Button>
              )}
            </div>
            {showSignerNames && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  id={`cert-signer-name-${index}`}
                  label="Nama"
                  required={signers.length > 1}
                  error={nameError}
                >
                  <Input
                    id={`cert-signer-name-${index}`}
                    value={signer.name}
                    maxLength={120}
                    onChange={(e) =>
                      updateSigner(index, { name: e.target.value })
                    }
                    aria-invalid={Boolean(nameError)}
                  />
                </FormField>
                <FormField
                  id={`cert-signer-title-${index}`}
                  label="Jabatan"
                  error={titleError}
                >
                  <Input
                    id={`cert-signer-title-${index}`}
                    value={signer.title}
                    maxLength={80}
                    placeholder={DEFAULT_CERTIFICATE_SIGNER_TITLE}
                    onChange={(e) =>
                      updateSigner(index, { title: e.target.value })
                    }
                    aria-invalid={Boolean(titleError)}
                  />
                </FormField>
              </div>
            )}
            {file ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={`/api/files/${file.id}`}
                    alt={`Tanda tangan penanda tangan ${index + 1}`}
                    className="h-12 w-24 shrink-0 rounded-lg border border-border bg-card object-contain p-1"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-small-strong text-foreground">
                      {file.name}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={signatureUploading}
                    onClick={() => pickSignature(index)}
                  >
                    <UploadIcon aria-hidden="true" />
                    Ganti
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={signatureUploading}
                    onClick={() => {
                      setSignatureError(index, null);
                      setSignatureSelected(null);
                      updateSigner(index, { signatureFile: null });
                    }}
                  >
                    <Trash2Icon aria-hidden="true" />
                    Hapus tanda tangan
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="secondary"
                className="w-fit"
                disabled={signatureUploading}
                onClick={() => pickSignature(index)}
              >
                <UploadIcon aria-hidden="true" />
                {uploadingSigner === index
                  ? "Mengunggah..."
                  : "Unggah tanda tangan"}
              </Button>
            )}
            {signatureError && <Alert tone="danger">{signatureError}</Alert>}
          </div>
        );
      })}
      {signers.length < MAX_CERTIFICATE_SIGNERS && (
        <Button
          type="button"
          variant="secondary"
          className="w-fit"
          disabled={signatureUploading}
          onClick={addSigner}
        >
          <PlusIcon aria-hidden="true" />
          Tambah penanda tangan
        </Button>
      )}
      {errors.certificateSigners && (
        <Alert tone="danger">{errors.certificateSigners}</Alert>
      )}
    </div>
  );

  function resetLayout() {
    // Hanya posisi yang diatur ulang; pilihan menampilkan nilai akhir dipertahankan.
    const [signature, signature2, signature3] = defaultSignaturePlacements(
      signers.length,
    );
    set("customTemplateLayout", {
      ...structuredClone(DEFAULT_CERTIFICATE_LAYOUT),
      signature: signature!,
      signature2: signature2!,
      signature3: signature3!,
      showFinalScore: layout.showFinalScore,
      showRole: layout.showRole,
    });
  }

  async function handleTemplateUpload(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    if (!isAllowedCertificateMime(file.type)) {
      setUploadError(
        "Format templat tidak didukung. Gunakan PDF, JPG, atau PNG.",
      );
      return;
    }
    if (file.size > MAX_CERTIFICATE_TEMPLATE_SIZE) {
      setUploadError("Ukuran berkas templat melebihi batas 5 MB.");
      return;
    }
    setUploading(true);
    const result = await uploadFileWithReason(file);
    setUploading(false);
    if (!result.file) {
      setUploadError(
        result.reason === "invalid"
          ? INVALID_FILE_MESSAGE
          : "Gagal mengunggah templat sertifikat. Coba lagi.",
      );
      return;
    }
    set("customTemplateFile", {
      id: result.file.id,
      name: result.file.name,
      size: result.file.size,
      contentType: file.type,
    });
  }

  function moveDraggedMarker(clientX: number, clientY: number) {
    const fieldKey = draggingRef.current;
    const node = canvasRef.current;
    if (!fieldKey || !node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nextX = clampPercent(((clientX - rect.left) / rect.width) * 100);
    const nextY = clampPercent(((clientY - rect.top) / rect.height) * 100);
    if (
      fieldKey === "signature" ||
      fieldKey === "signature2" ||
      fieldKey === "signature3"
    ) {
      updateSignaturePlacement(fieldKey, { x: nextX, y: nextY });
    } else {
      updateFieldPlacement(fieldKey, { x: nextX, y: nextY });
    }
  }

  const fontScale = canvasWidth / A4_WIDTH_PT;
  const customFile = value.customTemplateFile;
  const isImageTemplate = Boolean(
    customFile && customFile.contentType.startsWith("image/"),
  );
  const isPdfTemplate = customFile?.contentType === "application/pdf";

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <SectionCard
          title={<SectionTitle number="01" title="Syarat penerbitan" />}
          description="Nilai akhir = rata-rata nilai semua milestone."
          bodyClassName="gap-4 px-4 pb-5 sm:px-5"
        >
          <FormField
            id="cert-kkm"
            label="Ambang nilai kelulusan (0–100)"
            required
            description="Peserta dengan nilai akhir sama atau di atas ambang ini dinyatakan lulus."
            error={errors.kkm}
          >
            <Input
              id="cert-kkm"
              type="number"
              min={0}
              max={100}
              className="text-h2 sm:max-w-40"
              value={Number.isNaN(value.kkm) ? "" : value.kkm}
              onChange={(e) => set("kkm", e.target.valueAsNumber)}
              aria-invalid={Boolean(errors.kkm)}
            />
          </FormField>
        </SectionCard>

        <SectionCard
          title={
            <SectionTitle number="02" title="Desain & rincian sertifikat" />
          }
          bodyClassName="gap-5 px-4 pb-5 sm:px-5"
        >
          <label className="flex items-start gap-3 rounded-lg border border-border p-3.5">
            <Checkbox
              checked={value.certificateEnabled}
              onCheckedChange={(checked) => set("certificateEnabled", checked)}
            />
            <span>
              <span className="block text-small-strong text-foreground">
                Terbitkan sertifikat otomatis
              </span>
              <span className="text-caption text-muted-foreground">
                Sertifikat bernomor terbit setelah semua milestone dinilai dan
                nilai akhir mencapai ambang.
              </span>
            </span>
          </label>

          {value.certificateEnabled && (
            <>
              <div className="flex flex-col gap-2">
                <span className="text-small-strong text-foreground">
                  Metode pembuatan sertifikat
                </span>
                <SegmentedControl
                  value={[value.certificateMode]}
                  onValueChange={(next) => {
                    const mode = next[0];
                    if (mode === "details" || mode === "template") {
                      set("certificateMode", mode);
                    }
                  }}
                >
                  <SegmentedControlItem value="details">
                    Isi rincian sertifikat
                  </SegmentedControlItem>
                  <SegmentedControlItem value="template">
                    Unggah templat
                  </SegmentedControlItem>
                </SegmentedControl>
              </div>

              {value.certificateMode === "details" ? (
                <>
                  {templates.length > 0 && (
                    <FormField id="cert-template" label="Templat bawaan">
                      <Select
                        items={templates}
                        value={value.certificateTemplateId ?? ""}
                        onValueChange={(next) =>
                          set(
                            "certificateTemplateId",
                            String(next ?? "") || null,
                          )
                        }
                      >
                        <SelectTrigger id="cert-template" className="w-full">
                          <SelectValue placeholder="Pilih templat" />
                        </SelectTrigger>
                        <SelectContent>
                          {templates.map((t) => (
                            <SelectItem key={t.value} value={t.value}>
                              {t.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormField>
                  )}
                  <FormField
                    id="cert-title"
                    label="Nama sertifikat"
                    required
                    error={errors.certificateTitle}
                  >
                    <Input
                      id="cert-title"
                      value={value.certificateTitle}
                      maxLength={120}
                      onChange={(e) => set("certificateTitle", e.target.value)}
                      aria-invalid={Boolean(errors.certificateTitle)}
                    />
                  </FormField>
                  <FormField
                    id="cert-issuer"
                    label="Penyelenggara"
                    required
                    error={errors.certificateIssuer}
                  >
                    <Input
                      id="cert-issuer"
                      value={value.certificateIssuer}
                      maxLength={120}
                      onChange={(e) => set("certificateIssuer", e.target.value)}
                      aria-invalid={Boolean(errors.certificateIssuer)}
                    />
                  </FormField>
                  {roleField}
                  {signersField}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      id="cert-event"
                      label="Judul acara"
                      description="Otomatis"
                    >
                      <Input id="cert-event" value={title} disabled readOnly />
                    </FormField>
                    <FormField
                      id="cert-date"
                      label="Tanggal terbit"
                      description="Otomatis"
                    >
                      <Input
                        id="cert-date"
                        value="Saat sertifikat terbit"
                        disabled
                        readOnly
                      />
                    </FormField>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="custom-cert-file">
                      Templat sertifikat (PDF, JPG, atau PNG) *
                    </Label>
                    <p className="text-caption text-muted-foreground">
                      Gunakan ukuran A4 lanskap (297 × 210 mm), maksimal 5 MB.
                      Kosongkan area untuk nama peserta, judul acara, tanggal
                      terbit, dan nilai akhir.
                    </p>
                    <input
                      ref={fileInputRef}
                      id="custom-cert-file"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      className="sr-only"
                      onChange={(e) => {
                        void handleTemplateUpload(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />

                    {customFile ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                            <FileTextIcon
                              aria-hidden="true"
                              className="size-5"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-small-strong text-foreground">
                              {customFile.name}
                            </p>
                            <p className="text-caption text-muted-foreground">
                              {formatFileSize(customFile.size)} |{" "}
                              {isPdfTemplate ? "PDF" : "Gambar"} | A4 lanskap
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={uploading}
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <UploadIcon aria-hidden="true" />
                            Ganti templat
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={uploading}
                            onClick={() => {
                              setUploadError(null);
                              set("customTemplateFile", null);
                            }}
                          >
                            <Trash2Icon aria-hidden="true" />
                            Hapus
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-8 text-center transition-colors hover:border-primary-300 hover:bg-primary-50/40 focus-visible:shadow-focus-ring focus-visible:outline-none disabled:opacity-60"
                      >
                        <UploadIcon
                          aria-hidden="true"
                          className="size-6 text-primary-500"
                        />
                        <span className="text-small-strong text-foreground">
                          {uploading
                            ? "Mengunggah templat..."
                            : "Pilih berkas templat sertifikat"}
                        </span>
                        <span className="text-caption text-muted-foreground">
                          PDF, JPG, atau PNG | A4 lanskap (297 × 210 mm) | Maks.
                          5 MB
                        </span>
                      </button>
                    )}

                    {(uploadError || errors.customTemplateFileId) && (
                      <Alert tone="danger">
                        {uploadError ?? errors.customTemplateFileId}
                      </Alert>
                    )}
                  </div>

                  {signersField}

                  <label className="flex items-start gap-3 rounded-lg border border-border p-3.5">
                    <Checkbox
                      checked={layout.showRole}
                      onCheckedChange={(checked) => {
                        if (!checked && selectedField === "role") {
                          setSelectedField("recipientName");
                        }
                        set("customTemplateLayout", {
                          ...layout,
                          showRole: checked,
                        });
                      }}
                    />
                    <span>
                      <span className="block text-small-strong text-foreground">
                        Tampilkan sebutan penerima di sertifikat
                      </span>
                      <span className="text-caption text-muted-foreground">
                        Mencetak isi kolom &quot;Sebagai&quot; di posisi yang
                        Anda atur.
                      </span>
                    </span>
                  </label>
                  {layout.showRole && roleField}

                  <label className="flex items-start gap-3 rounded-lg border border-border p-3.5">
                    <Checkbox
                      checked={layout.showFinalScore}
                      onCheckedChange={(checked) => {
                        if (!checked && selectedField === "finalScore") {
                          setSelectedField("recipientName");
                        }
                        set("customTemplateLayout", {
                          ...layout,
                          showFinalScore: checked,
                        });
                      }}
                    />
                    <span>
                      <span className="block text-small-strong text-foreground">
                        Tampilkan nilai akhir di sertifikat
                      </span>
                      <span className="text-caption text-muted-foreground">
                        Matikan jika sertifikat tidak perlu mencantumkan nilai
                        akhir peserta.
                      </span>
                    </span>
                  </label>

                  {/* Editor Pemetaan Posisi */}
                  <div className="flex flex-col gap-4 rounded-xl border border-border bg-muted/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <h3 className="text-h3 text-foreground">
                          Pemetaan posisi teks
                        </h3>
                        <p className="text-caption text-muted-foreground">
                          Pilih bidang lalu seret penanda di kanvas A4 atau ubah
                          koordinat X/Y secara presisi.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={resetLayout}
                      >
                        <RotateCcwIcon aria-hidden="true" />
                        Atur ulang posisi
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {visibleFields.map((field) => {
                        const isSelected =
                          !signatureActive && field.key === selectedField;
                        const p = layout[field.key];
                        return (
                          <button
                            key={field.key}
                            type="button"
                            onClick={() => {
                              setSignatureSelected(null);
                              setSelectedField(field.key);
                            }}
                            className={cn(
                              "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-small transition-colors outline-none focus-visible:shadow-focus-ring",
                              isSelected
                                ? "border-primary-500 bg-primary-50 text-small-strong text-primary-700"
                                : "border-border bg-card text-foreground hover:bg-muted",
                            )}
                          >
                            <span
                              className={cn(
                                "inline-flex size-5 items-center justify-center rounded-full text-caption-strong",
                                isSelected
                                  ? "bg-primary-500 text-white"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              {field.order}
                            </span>
                            <span>{field.label}</span>
                            <span className="text-caption text-muted-foreground">
                              ({p.x}%, {p.y}%)
                            </span>
                          </button>
                        );
                      })}
                      {signatureMarkers.map((marker) => (
                        <button
                          key={marker.key}
                          type="button"
                          onClick={() => setSignatureSelected(marker.index)}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-small transition-colors outline-none focus-visible:shadow-focus-ring",
                            marker === activeSignature
                              ? "border-primary-500 bg-primary-50 text-small-strong text-primary-700"
                              : "border-border bg-card text-foreground hover:bg-muted",
                          )}
                        >
                          <span>{marker.label}</span>
                          <span className="text-caption text-muted-foreground">
                            ({marker.placement.x}%, {marker.placement.y}%)
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Interactive A4 Landscape Canvas */}
                    <div
                      ref={canvasRef}
                      onPointerMove={(e) => {
                        if (draggingRef.current) {
                          moveDraggedMarker(e.clientX, e.clientY);
                        }
                      }}
                      onPointerUp={() => {
                        draggingRef.current = null;
                      }}
                      onPointerCancel={() => {
                        draggingRef.current = null;
                      }}
                      className="relative aspect-[1.414] w-full overflow-hidden rounded-xl border border-border bg-card shadow-xs select-none"
                    >
                      {isImageTemplate && customFile && (
                        <img
                          src={`/api/files/${customFile.id}`}
                          alt="Latar belakang templat sertifikat"
                          className="pointer-events-none size-full object-fill"
                        />
                      )}
                      {isPdfTemplate && customFile && (
                        <iframe
                          src={`/api/files/${customFile.id}?pratinjau=1#toolbar=0&navpanes=0&scrollbar=0`}
                          title="Pratinjau latar templat PDF"
                          className="pointer-events-none size-full border-0"
                        />
                      )}
                      {!customFile && (
                        <div className="pointer-events-none relative flex size-full flex-col items-start justify-start bg-muted/35 p-3 sm:p-4">
                          <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-dashed border-border/80 sm:inset-3.5" />
                          <div className="relative flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <Badge size="sm" tone="neutral">
                              Kanvas A4 Lanskap | 297 × 210 mm
                            </Badge>
                            <span className="text-caption text-muted-foreground">
                              Unggah templat PDF, JPG, atau PNG sebagai desain
                              latar.
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Subtle interactive guide layer */}
                      <div className="absolute inset-0">
                        {visibleFields.map((field) => {
                          const p = layout[field.key];
                          const isSelected =
                            !signatureActive && field.key === selectedField;
                          const translateX =
                            p.align === "left"
                              ? "0%"
                              : p.align === "right"
                                ? "-100%"
                                : "-50%";
                          return (
                            <button
                              key={field.key}
                              type="button"
                              aria-label={`Seret posisi ${field.label}`}
                              onPointerDown={(e) => {
                                e.preventDefault();
                                setSignatureSelected(null);
                                setSelectedField(field.key);
                                draggingRef.current = field.key;
                                e.currentTarget.setPointerCapture(e.pointerId);
                              }}
                              onClick={() => {
                                setSignatureSelected(null);
                                setSelectedField(field.key);
                              }}
                              style={{
                                left: `${p.x}%`,
                                top: `${p.y}%`,
                                transform: `translate(${translateX}, -50%)`,
                                fontSize: `${Math.max(8, p.fontSize * fontScale)}px`,
                                color: p.color,
                                textAlign: p.align,
                              }}
                              className={cn(
                                "group absolute cursor-grab rounded px-1 py-0 leading-tight whitespace-nowrap transition-shadow active:cursor-grabbing sm:px-1.5 sm:py-0.5",
                                field.bold ? "font-bold" : "font-normal",
                                isSelected
                                  ? "ring-2 ring-primary-500 ring-offset-1"
                                  : "ring-1 ring-primary-300/70 hover:ring-primary-500",
                              )}
                            >
                              <span className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 rounded bg-primary-600 px-1 py-0.5 text-[9px] leading-none font-semibold text-white opacity-95 sm:-top-4 sm:px-1.5 sm:text-[10px]">
                                {field.order}. {field.label}
                              </span>
                              {sampleValues[field.key]}
                            </button>
                          );
                        })}
                        {signatureMarkers.map((marker) => (
                          <button
                            key={marker.key}
                            type="button"
                            aria-label={`Seret posisi ${marker.label.toLowerCase()}`}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              setSignatureSelected(marker.index);
                              draggingRef.current = marker.key;
                              e.currentTarget.setPointerCapture(e.pointerId);
                            }}
                            onClick={() => setSignatureSelected(marker.index)}
                            style={{
                              left: `${marker.placement.x}%`,
                              top: `${marker.placement.y}%`,
                              width: `${marker.placement.width}%`,
                              aspectRatio: `1 / ${CERTIFICATE_SIGNATURE_BOX_RATIO}`,
                            }}
                            className={cn(
                              "absolute -translate-x-1/2 -translate-y-1/2 cursor-grab rounded transition-shadow active:cursor-grabbing",
                              marker === activeSignature
                                ? "ring-2 ring-primary-500 ring-offset-1"
                                : "ring-1 ring-primary-300/70 hover:ring-primary-500",
                            )}
                          >
                            <span className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 rounded bg-primary-600 px-1 py-0.5 text-[9px] leading-none font-semibold whitespace-nowrap text-white opacity-95 sm:-top-4 sm:px-1.5 sm:text-[10px]">
                              {marker.label}
                            </span>
                            <img
                              src={marker.src}
                              alt=""
                              className="pointer-events-none size-full object-contain"
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {activeSignature && (
                      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-small-strong text-foreground">
                            {activeSignature.label}
                          </span>
                          <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
                            <MoveIcon aria-hidden="true" className="size-3.5" />
                            Seret langsung atau isi koordinat
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="flex flex-col gap-1.5">
                            <Label htmlFor="signature-pos-x">
                              Posisi X (%)
                            </Label>
                            <Input
                              id="signature-pos-x"
                              type="number"
                              min={5}
                              max={95}
                              value={activeSignature.placement.x}
                              onChange={(e) =>
                                updateSignaturePlacement(activeSignature.key, {
                                  x: clampPercent(e.target.valueAsNumber),
                                })
                              }
                            />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <Label htmlFor="signature-pos-y">
                              Posisi Y (%)
                            </Label>
                            <Input
                              id="signature-pos-y"
                              type="number"
                              min={5}
                              max={95}
                              value={activeSignature.placement.y}
                              onChange={(e) =>
                                updateSignaturePlacement(activeSignature.key, {
                                  y: clampPercent(e.target.valueAsNumber),
                                })
                              }
                            />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <Label htmlFor="signature-width">Lebar (%)</Label>
                            <Input
                              id="signature-width"
                              type="number"
                              min={8}
                              max={40}
                              value={activeSignature.placement.width}
                              onChange={(e) =>
                                updateSignaturePlacement(activeSignature.key, {
                                  width: clampSignatureWidth(
                                    e.target.valueAsNumber,
                                  ),
                                })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Inspector Controls for Selected Field */}
                    <div
                      className={cn(
                        "flex flex-col gap-4 rounded-xl border border-border bg-card p-4",
                        signatureActive && "hidden",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge size="sm" tone="primary">
                            Bidang {activeMeta.order}
                          </Badge>
                          <span className="text-small-strong text-foreground">
                            {activeMeta.label}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
                          <MoveIcon aria-hidden="true" className="size-3.5" />
                          Seret langsung atau isi koordinat
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="field-pos-x">Posisi X (%)</Label>
                          <Input
                            id="field-pos-x"
                            type="number"
                            min={5}
                            max={95}
                            value={activePlacement.x}
                            onChange={(e) =>
                              updateFieldPlacement(selectedField, {
                                x: clampPercent(e.target.valueAsNumber),
                              })
                            }
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="field-pos-y">Posisi Y (%)</Label>
                          <Input
                            id="field-pos-y"
                            type="number"
                            min={5}
                            max={95}
                            value={activePlacement.y}
                            onChange={(e) =>
                              updateFieldPlacement(selectedField, {
                                y: clampPercent(e.target.valueAsNumber),
                              })
                            }
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="field-font-size">
                            Ukuran teks (pt)
                          </Label>
                          <Input
                            id="field-font-size"
                            type="number"
                            min={10}
                            max={48}
                            value={activePlacement.fontSize}
                            onChange={(e) =>
                              updateFieldPlacement(selectedField, {
                                fontSize: clampFontSize(e.target.valueAsNumber),
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                          <span
                            id="field-align-label"
                            className="text-sm leading-none font-medium text-foreground select-none"
                          >
                            Perataan teks
                          </span>
                          <div
                            role="group"
                            aria-labelledby="field-align-label"
                            className="flex items-center gap-1.5"
                          >
                            {ALIGN_OPTIONS.map((opt) => {
                              const Icon = opt.icon;
                              const active =
                                activePlacement.align === opt.value;
                              return (
                                <Button
                                  key={opt.value}
                                  type="button"
                                  size="sm"
                                  variant={active ? "primary" : "secondary"}
                                  onClick={() =>
                                    updateFieldPlacement(selectedField, {
                                      align: opt.value,
                                    })
                                  }
                                >
                                  <Icon aria-hidden="true" />
                                  {opt.label}
                                </Button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="field-color">Warna teks</Label>
                          <div className="flex flex-wrap items-center gap-2">
                            {CERTIFICATE_COLOR_SWATCHES.map((swatch) => (
                              <button
                                key={swatch.hex}
                                type="button"
                                title={swatch.label}
                                aria-label={`Pilih warna ${swatch.label}`}
                                onClick={() =>
                                  updateFieldPlacement(selectedField, {
                                    color: swatch.hex,
                                  })
                                }
                                style={{ backgroundColor: swatch.hex }}
                                className={cn(
                                  "size-7 rounded-full border border-border transition-transform hover:scale-105 focus-visible:shadow-focus-ring focus-visible:outline-none",
                                  activePlacement.color.toUpperCase() ===
                                    swatch.hex &&
                                    "ring-2 ring-primary-500 ring-offset-2",
                                )}
                              />
                            ))}
                            <input
                              id="field-color"
                              type="color"
                              aria-label="Pilih warna kustom"
                              value={activePlacement.color}
                              onChange={(e) =>
                                updateFieldPlacement(selectedField, {
                                  color: e.target.value.toUpperCase(),
                                })
                              }
                              className="h-8 w-10 cursor-pointer rounded-md border border-input bg-card p-0.5"
                            />
                            <span className="font-mono text-caption text-muted-foreground">
                              {activePlacement.color}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </SectionCard>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-24 xl:self-start">
        {value.certificateEnabled &&
        value.certificateMode === "details" &&
        selectedTemplateLayout === "telkom" ? (
          <div className="overflow-hidden rounded-2xl border border-border shadow-xs">
            <TelkomCertificateCanvas
              data={{
                number: `BCR-${new Date().getFullYear()}-XXXXXXXX`,
                recipient: "Nama Peserta",
                eventTitle: title || "Judul acara",
                issuer: value.certificateIssuer || data.organization.name,
                signers: previewSigners,
                role: roleValue,
                issuedDateLabel: formatDate(new Date()),
                issuedLongDateLabel: formatLongDate(new Date()).replace(
                  /^[^,]+, /,
                  "",
                ),
              }}
            />
          </div>
        ) : value.certificateMode === "details" || !value.certificateEnabled ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border-4 border-double border-primary-200 bg-card p-6 text-center shadow-xs">
            <AwardIcon aria-hidden="true" className="size-8 text-primary-500" />
            <p className="text-overline text-primary-500">
              {value.certificateEnabled
                ? value.certificateTitle || "Sertifikat"
                : "Tanpa sertifikat"}
            </p>
            <p className="text-caption text-muted-foreground">
              Diberikan kepada
            </p>
            <p className="text-h3 text-foreground">Nama Peserta</p>
            <p className="text-small text-muted-foreground">
              sebagai {roleValue} atas penyelesaian{" "}
              <span className="text-small-strong">{title || "acara"}</span>
            </p>
            {value.certificateEnabled && (
              <div className="w-full text-caption">
                <ClassicCertificateSigners signers={previewSigners} />
              </div>
            )}
            <p className="text-caption text-subtle">
              {value.certificateIssuer || data.organization.name} |{" "}
              {formatDate(new Date())}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-small-strong text-foreground">
                Ringkasan posisi bidang
              </span>
              <Badge size="sm" tone={customFile ? "success" : "warning"}>
                {customFile ? "Templat siap" : "Belum diunggah"}
              </Badge>
            </div>
            <dl className="flex flex-col gap-2 text-caption">
              {visibleFields.map((field) => {
                const p = layout[field.key];
                return (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5"
                  >
                    <dt className="text-foreground">
                      {field.order}. {field.label}
                    </dt>
                    <dd className="text-muted-foreground">
                      X {p.x}% | Y {p.y}% | {p.fontSize}pt
                    </dd>
                  </div>
                );
              })}
              {signatureMarkers.map((marker) => (
                <div
                  key={marker.key}
                  className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5"
                >
                  <dt className="text-foreground">{marker.label}</dt>
                  <dd className="text-muted-foreground">
                    X {marker.placement.x}% | Y {marker.placement.y}% | lebar{" "}
                    {marker.placement.width}%
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <ul className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 text-small shadow-xs">
          {[
            "Semua milestone dikumpulkan",
            "Survei setiap milestone diisi",
            "Semua milestone sudah dinilai",
            `Nilai akhir ≥ ${Number.isNaN(value.kkm) ? "–" : value.kkm}`,
          ].map((item) => (
            <li key={item} className="flex items-center gap-2 text-foreground">
              <CircleCheckIcon
                aria-hidden="true"
                className="size-4 text-success-600"
              />
              {item}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export { StepCertificate };
