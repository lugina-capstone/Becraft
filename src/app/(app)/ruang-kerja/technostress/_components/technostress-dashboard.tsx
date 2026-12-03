"use client";

import * as React from "react";
import {
  ActivityIcon,
  AlertTriangleIcon,
  BarChart3Icon,
  BrainIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleXIcon,
  DatabaseIcon,
  FileJsonIcon,
  GlobeIcon,
  ShieldCheckIcon,
  SmileIcon,
  SparklesIcon,
  Trash2Icon,
  UploadCloudIcon,
  UploadIcon,
  UsersIcon,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChoiceChip, ChoiceChipGroup } from "@/components/ui/choice-chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonStatGrid,
  SkeletonTable,
} from "@/components/ui/skeleton-patterns";
import { StatCard } from "@/components/ui/stat-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import {
  analyzeTechnostress,
  parseCustomStopwords,
  type NgramMode,
  type StressCategory,
  type TechnostressAnalyzeResponse,
  type TopNgramItem,
} from "./technostress-data";

type InputSource = "json" | "api";
type SortOrder = "desc" | "asc";

const CATEGORY_BAR_CLASS: Record<StressCategory, string> = {
  Tinggi: "bg-danger-500",
  Sedang: "bg-primary-500",
  Rendah: "bg-success-500",
};

const CATEGORY_BADGE_TONE: Record<
  StressCategory,
  "danger" | "primary" | "success"
> = {
  Tinggi: "danger",
  Sedang: "primary",
  Rendah: "success",
};

const NGRAM_LABELS: Record<NgramMode, string> = {
  both: "Semua (Kata & Frasa)",
  bigram: "Frasa 2 Kata",
  unigram: "Kata Tunggal",
};

const SORT_LABELS: Record<SortOrder, string> = {
  desc: "Skor Tertinggi ke Terendah",
  asc: "Skor Terendah ke Tertinggi",
};

const MAX_WORDS_OPTIONS = ["20", "40", "60", "80", "100", "120"] as const;
const TABLE_PAGE_SIZE = 10;

function visiblePages(current: number, total: number): Array<number | "gap"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, total, current]);
  if (current > 1) pages.add(current - 1);
  if (current < total) pages.add(current + 1);
  const sorted = Array.from(pages).sort((a, b) => a - b);
  const out: Array<number | "gap"> = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      out.push("gap");
    }
    out.push(sorted[i]);
  }
  return out;
}

function TablePaginationBar({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * TABLE_PAGE_SIZE + 1;
  const end = Math.min(page * TABLE_PAGE_SIZE, totalItems);

  return (
    <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
      <span className="text-small text-muted-foreground">
        Menampilkan {start}–{end} dari {totalItems} responden (Halaman {page}{" "}
        dari {totalPages})
      </span>
      <Pagination className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#prev"
              disabled={page <= 1}
              onClick={(e) => {
                e.preventDefault();
                if (page > 1) onPageChange(page - 1);
              }}
            />
          </PaginationItem>
          {visiblePages(page, totalPages).map((entry, idx) =>
            entry === "gap" ? (
              <PaginationItem key={`gap-${idx}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={entry}>
                <PaginationLink
                  href={`#page-${entry}`}
                  isActive={entry === page}
                  onClick={(e) => {
                    e.preventDefault();
                    onPageChange(entry);
                  }}
                >
                  {entry}
                </PaginationLink>
              </PaginationItem>
            ),
          )}
          <PaginationItem>
            <PaginationNext
              href="#next"
              disabled={page >= totalPages}
              onClick={(e) => {
                e.preventDefault();
                if (page < totalPages) onPageChange(page + 1);
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = React.useState(value);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

function WordCloudImageCard({
  title,
  src,
  headerClass,
  titleClass,
  badgeTone,
  badgeLabel,
}: {
  title: string;
  src?: string | null;
  headerClass: string;
  titleClass: string;
  badgeTone: "danger" | "primary" | "success" | "neutral";
  badgeLabel: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-lg border-l-4 px-3.5 py-2",
          headerClass,
        )}
      >
        <span className={cn("text-small-strong", titleClass)}>{title}</span>
        <Badge tone={badgeTone} size="sm">
          {badgeLabel}
        </Badge>
      </div>
      {src ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={title}
            className="h-auto w-full rounded-lg object-contain"
          />
        </div>
      ) : (
        <div className="flex min-h-56 items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-body text-muted-foreground">
          Data belum cukup untuk membuat Word Cloud kategori ini.
        </div>
      )}
    </div>
  );
}

function TopPhrasesChart({
  items,
  barClass,
  emptyLabel,
}: {
  items: TopNgramItem[];
  barClass: string;
  emptyLabel: string;
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-4 text-small text-muted-foreground">
        {emptyLabel}
      </p>
    );
  }

  const max = Math.max(...items.map((item) => item.Frekuensi), 1);

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item) => {
        const widthPct = Math.max(8, Math.round((item.Frekuensi / max) * 100));
        return (
          <div key={item.Frasa} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-small">
              <span className="truncate font-medium text-foreground">
                {item.Frasa}
              </span>
              <span className="shrink-0 text-caption-strong text-muted-foreground tabular-nums">
                {item.Frekuensi}x
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full transition-all", barClass)}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TechnostressSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat analisis technostress"
      className="flex flex-col gap-6"
    >
      <Skeleton shape="block" className="h-14 w-full rounded-lg" />

      <Card>
        <CardHeader>
          <Skeleton className="h-4 w-72 max-w-full" />
          <Skeleton className="h-3 w-96 max-w-full" />
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <SkeletonStatGrid count={4} />
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            {Array.from({ length: 6 }, (_, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[200px_1fr_64px]"
              >
                <Skeleton className="h-3 w-36" />
                <Skeleton shape="block" className="h-3 w-full rounded-full" />
                <Skeleton className="ml-auto h-3 w-10" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Skeleton className="h-4 w-64 max-w-full" />
          <Skeleton className="h-3 w-80 max-w-full" />
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton shape="block" className="h-56 w-full rounded-xl" />
          <Skeleton shape="block" className="h-56 w-full rounded-xl" />
        </CardContent>
      </Card>

      <SkeletonTable rows={4} columns={5} />
    </div>
  );
}

export function TechnostressDashboard() {
  const [source, setSource] = React.useState<InputSource>("api");
  const [isLoading, setIsLoading] = React.useState(false);
  const [rawPayload, setRawPayload] = React.useState<unknown>(null);
  const [analysis, setAnalysis] =
    React.useState<TechnostressAnalyzeResponse | null>(null);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [sourceNotice, setSourceNotice] = React.useState<string>("");

  // Input JSON / API states
  const [rawJson, setRawJson] = React.useState("");
  const [apiUrl, setApiUrl] = React.useState("");

  // Extraction & chart controls
  const [ngramMode, setNgramMode] = React.useState<NgramMode>("both");
  const [maxWords, setMaxWords] = React.useState<number>(60);
  const [customStopwords, setCustomStopwords] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("desc");
  const [selectedCategories, setSelectedCategories] = React.useState<
    StressCategory[]
  >(["Tinggi", "Sedang", "Rendah"]);
  const [showRawTable, setShowRawTable] = React.useState(false);
  const [tableQuery, setTableQuery] = React.useState("");
  const [tablePage, setTablePage] = React.useState(1);

  const debouncedStopwords = useDebouncedValue(customStopwords, 300);
  const skipParamEffectRef = React.useRef(false);

  const runAnalyze = React.useCallback(
    async (
      payloadData: unknown,
      noticeLabel: string,
      options?: {
        ngram?: NgramMode;
        limit?: number;
        stopwords?: string;
        signal?: AbortSignal;
      },
    ) => {
      setIsLoading(true);
      setParseError(null);
      try {
        const result = await analyzeTechnostress(
          {
            data: payloadData,
            ngram_mode: options?.ngram ?? ngramMode,
            cloud_theme: "white",
            max_words: options?.limit ?? maxWords,
            custom_stopwords: parseCustomStopwords(
              options?.stopwords ?? debouncedStopwords,
            ),
          },
          options?.signal,
        );
        setAnalysis(result);
        setSourceNotice(noticeLabel);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setParseError(
          err instanceof Error
            ? err.message
            : "Gagal menganalisis data ke server analitik.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [ngramMode, maxWords, debouncedStopwords],
  );

  // Re-run analysis when extraction settings change while data is already loaded.
  React.useEffect(() => {
    if (rawPayload === null) return;
    if (skipParamEffectRef.current) {
      skipParamEffectRef.current = false;
      return;
    }

    const controller = new AbortController();
    void runAnalyze(
      rawPayload,
      sourceNotice || "Data berhasil dianalisis ulang.",
      {
        ngram: ngramMode,
        limit: maxWords,
        stopwords: debouncedStopwords,
        signal: controller.signal,
      },
    );

    return () => controller.abort();
    // Hanya picu ulang saat parameter ekstraksi berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ngramMode, maxWords, debouncedStopwords]);

  const submitPayload = async (payloadData: unknown, noticeLabel: string) => {
    skipParamEffectRef.current = true;
    setRawPayload(payloadData);
    await runAnalyze(payloadData, noticeLabel);
  };

  const handleClearData = () => {
    setIsLoading(false);
    setParseError(null);
    setRawPayload(null);
    setAnalysis(null);
    setSourceNotice("");
    setTableQuery("");
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      await submitPayload(parsed, `Data dimuat dari berkas ${file.name}.`);
    } catch {
      setParseError("Format berkas JSON tidak valid.");
    }
  };

  const handleProcessRawJson = async () => {
    if (!rawJson.trim()) {
      setParseError("Tempelkan teks JSON terlebih dahulu sebelum memproses.");
      return;
    }
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      await submitPayload(parsed, "Data dimuat dari input teks JSON.");
    } catch {
      setParseError("Gagal mem-parsing JSON. Periksa sintaks JSON Anda.");
    }
  };

  const handleFetchApi = async () => {
    const targetUrl = apiUrl.trim();
    if (!targetUrl) {
      setParseError("Masukkan URL endpoint API terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    setParseError(null);
    try {
      const response = await fetch(targetUrl);
      if (!response.ok) {
        setParseError(
          `Endpoint API merespons dengan status ${response.status}.`,
        );
        setIsLoading(false);
        return;
      }
      const parsed = (await response.json()) as unknown;
      await submitPayload(
        parsed,
        `Data berhasil dimuat dari endpoint ${targetUrl}.`,
      );
    } catch {
      setParseError(
        "Gagal menghubungi endpoint API. Periksa URL atau pastikan endpoint mengizinkan akses dari browser (CORS).",
      );
      setIsLoading(false);
    }
  };

  const students = React.useMemo(
    () => analysis?.students ?? [],
    [analysis?.students],
  );
  const summary = analysis?.summary;
  const total = summary?.total_records ?? students.length;
  const stressCounts = summary?.stress_counts ?? {};
  const highCount =
    stressCounts.Tinggi ??
    students.filter((r) => r.kategori === "Tinggi").length;
  const medCount =
    stressCounts.Sedang ??
    students.filter((r) => r.kategori === "Sedang").length;
  const lowCount =
    stressCounts.Rendah ??
    students.filter((r) => r.kategori === "Rendah").length;

  const canRenderChart = summary?.can_render_chart ?? false;
  const canRenderWordcloud = summary?.can_render_wordcloud ?? false;
  const chartMissingParams = summary?.chart_missing_params ?? [];
  const wordcloudMissingParams = summary?.wordcloud_missing_params ?? [];

  const pct = (count: number) =>
    total > 0 ? `${Math.round((count / total) * 1000) / 10}%` : "0%";

  const searchedStudents = React.useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (row) =>
        row.id.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        (row.essay_text ?? "").toLowerCase().includes(q),
    );
  }, [students, tableQuery]);

  const tableTotalPages = Math.max(
    1,
    Math.ceil(searchedStudents.length / TABLE_PAGE_SIZE),
  );
  const currentTablePage = Math.min(tablePage, tableTotalPages);
  const paginatedStudents = React.useMemo(
    () =>
      searchedStudents.slice(
        (currentTablePage - 1) * TABLE_PAGE_SIZE,
        currentTablePage * TABLE_PAGE_SIZE,
      ),
    [searchedStudents, currentTablePage],
  );

  const filteredAndSorted = React.useMemo(() => {
    const filtered = students.filter(
      (r) => r.kategori && selectedCategories.includes(r.kategori),
    );
    return [...filtered].sort((a, b) =>
      sortOrder === "desc"
        ? (b.kalkulasi ?? 0) - (a.kalkulasi ?? 0)
        : (a.kalkulasi ?? 0) - (b.kalkulasi ?? 0),
    );
  }, [students, selectedCategories, sortOrder]);

  const highStudents = React.useMemo(
    () => students.filter((r) => r.kategori === "Tinggi"),
    [students],
  );
  const medStudents = React.useMemo(
    () => students.filter((r) => r.kategori === "Sedang"),
    [students],
  );
  const lowStudents = React.useMemo(
    () => students.filter((r) => r.kategori === "Rendah"),
    [students],
  );

  const highNgrams = analysis?.top_ngrams.high ?? [];
  const mediumNgrams =
    analysis?.top_ngrams.medium ?? analysis?.top_ngrams.sedang ?? [];
  const lowNgrams = analysis?.top_ngrams.low ?? [];
  const wordclouds = analysis?.wordclouds ?? {};

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Ruang kerja · Analitik"
        title="Technostress Siswa"
        description="Dashboard visualisasi tingkat stres teknologi dan analisis kata kunci esai siswa berbasis layanan analitik."
        actions={
          <Button
            variant="secondary"
            onClick={handleClearData}
            disabled={isLoading || (!analysis && !parseError)}
          >
            <Trash2Icon aria-hidden="true" className="size-4" />
            Kosongkan
          </Button>
        }
      />

      {/* Panel Sumber Data */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UploadCloudIcon
              aria-hidden="true"
              className="size-4 text-primary-500"
            />
            <CardTitle>Unggah Sumber Data</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Tabs
            value={source}
            onValueChange={(val) => {
              setSource(val as InputSource);
              setParseError(null);
            }}
          >
            <TabsList variant="line" className="flex-wrap overflow-visible">
              <TabsTrigger value="api">
                <GlobeIcon aria-hidden="true" className="size-4" />
                Endpoint API
              </TabsTrigger>
              <TabsTrigger value="json">
                <FileJsonIcon aria-hidden="true" className="size-4" />
                JSON
              </TabsTrigger>
            </TabsList>

            <TabsContent value="json" className="pt-3">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="technostress-json-file">
                    Upload Berkas .JSON
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="technostress-json-file"
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileUpload}
                    />
                  </div>
                  <p className="text-caption text-muted-foreground">
                    Format mendukung array objek atau{" "}
                    <code>{`{ "data": [...] }`}</code>.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="technostress-json-paste">
                    Atau Paste Teks JSON
                  </Label>
                  <Textarea
                    id="technostress-json-paste"
                    rows={4}
                    placeholder='{"data": [{"id": "RES-001", "name": "Aditya Pratama", "post_date": "2026-10-22 08:30:00", "kalkulasi": 4.3, "kategori": "Stress tinggi", "essay_1": "..."}]}'
                    value={rawJson}
                    onChange={(e) => setRawJson(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={handleProcessRawJson}
                      disabled={isLoading}
                    >
                      <UploadIcon aria-hidden="true" className="size-4" />
                      Proses JSON
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="api" className="pt-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="technostress-api-url">
                    URL Endpoint API (GET)
                  </Label>
                  <Input
                    id="technostress-api-url"
                    type="url"
                    placeholder="https://api.sekolah.id/v1/technostress-responses"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  onClick={handleFetchApi}
                  disabled={isLoading || !apiUrl.trim()}
                >
                  <GlobeIcon aria-hidden="true" className="size-4" />
                  Tarik Data API
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {isLoading ? (
        <TechnostressSkeleton />
      ) : parseError ? (
        <Card className="border-danger-200">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl bg-danger-50 text-danger-600">
              <CircleXIcon aria-hidden="true" className="size-6" />
            </span>
            <div className="flex max-w-md flex-col gap-1">
              <p className="text-h3 text-foreground">
                Gagal Memuat Data Technostress
              </p>
              <p className="text-body text-muted-foreground">{parseError}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button variant="secondary" onClick={handleClearData}>
                Reset State
              </Button>
              <Button
                onClick={handleFetchApi}
                disabled={isLoading || !apiUrl.trim()}
              >
                <GlobeIcon aria-hidden="true" className="size-4" />
                Tarik Data API
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : !analysis ? (
        <EmptyState
          icon={DatabaseIcon}
          title="Belum ada data technostress"
          description="Tarik data dari Endpoint API atau unggah/tempel berkas JSON untuk mulai menganalisis technostress siswa."
        />
      ) : (
        <>
          <Alert
            tone={canRenderChart && canRenderWordcloud ? "success" : "info"}
            icon={ShieldCheckIcon}
            title={
              canRenderChart && canRenderWordcloud
                ? `Data lengkap siap dianalisis (${total} siswa)`
                : `Sebagian data berhasil dimuat (${total} siswa)`
            }
          >
            {sourceNotice}
          </Alert>

          {/* Bagian 1: Visualisasi Grafik Tingkat Technostress Siswa */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BarChart3Icon
                  aria-hidden="true"
                  className="size-4.5 text-primary-500"
                />
                <CardTitle>
                  Visualisasi Grafik Tingkat Technostress Siswa
                </CardTitle>
              </div>
              <CardDescription>
                Sebaran tingkat stres siswa berdasarkan nilai kalkulasi
                kuesioner numerik (skala Likert 1.00–5.00) dan kategori.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              {!canRenderChart ? (
                <Alert tone="warning" title="Visualisasi grafik tidak tersedia">
                  Parameter wajib grafik belum lengkap:{" "}
                  <span className="font-semibold">
                    {chartMissingParams.join(", ")}
                  </span>
                  . Sertakan kolom <code>id</code>, <code>name</code>,{" "}
                  <code>post_date</code>, <code>kalkulasi</code>, dan{" "}
                  <code>kategori</code>.
                </Alert>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      icon={UsersIcon}
                      label="Total Responden"
                      value={total}
                      delta="Siswa terdaftar"
                      tone="primary"
                    />
                    <StatCard
                      icon={AlertTriangleIcon}
                      label="Stres Tinggi"
                      value={highCount}
                      delta={`${pct(highCount)} · Skala 4–5`}
                      tone="warning"
                    />
                    <StatCard
                      icon={ActivityIcon}
                      label="Stres Sedang"
                      value={medCount}
                      delta={`${pct(medCount)} · Skala 3`}
                      tone="neutral"
                    />
                    <StatCard
                      icon={SmileIcon}
                      label="Stres Rendah"
                      value={lowCount}
                      delta={`${pct(lowCount)} · Skala 1–2`}
                      tone="success"
                    />
                  </div>

                  <div className="flex flex-col md:flex-row md:items-end md:justify-between">
                    <div className="flex flex-col gap-1.5">
                      {/* <Label>Filter Kategori di Grafik</Label> */}
                      <ChoiceChipGroup
                        multiple
                        value={selectedCategories}
                        onValueChange={(next) =>
                          setSelectedCategories(next as StressCategory[])
                        }
                      >
                        <ChoiceChip value="Tinggi">
                          Tinggi ({highCount})
                        </ChoiceChip>
                        <ChoiceChip value="Sedang">
                          Sedang ({medCount})
                        </ChoiceChip>
                        <ChoiceChip value="Rendah">
                          Rendah ({lowCount})
                        </ChoiceChip>
                      </ChoiceChipGroup>
                    </div>

                    <div className="flex flex-col gap-1.5 md:w-72">
                      {/* <Label>Urutkan Siswa Berdasarkan</Label> */}
                      <Select
                        value={sortOrder}
                        onValueChange={(val) => {
                          if (val) setSortOrder(val as SortOrder);
                        }}
                      >
                        <SelectTrigger className="w-full bg-card">
                          <SelectValue>{SORT_LABELS[sortOrder]}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="desc">
                            {SORT_LABELS.desc}
                          </SelectItem>
                          <SelectItem value="asc">{SORT_LABELS.asc}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {filteredAndSorted.length === 0 ? (
                    <EmptyState
                      icon={BrainIcon}
                      title="Tidak ada siswa pada filter kategori"
                      description="Pilih minimal satu kategori stres di atas untuk menampilkan grafik skor."
                    />
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-muted-foreground">
                        <span>Skor Kalkulasi Likert (0.00 – 5.00)</span>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="size-2.5 rounded-full bg-danger-500" />
                            Tinggi (≥ 3.50)
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="size-2.5 rounded-full bg-primary-500" />
                            Sedang (2.50–3.49)
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="size-2.5 rounded-full bg-success-500" />
                            Rendah (&lt; 2.50)
                          </span>
                        </div>
                      </div>

                      <div className="relative flex flex-col gap-2.5 rounded-xl border border-border bg-card p-4">
                        {filteredAndSorted.map((student) => {
                          const score = student.kalkulasi ?? 0;
                          const widthPct = Math.min(
                            100,
                            Math.max(4, (score / 5) * 100),
                          );
                          const cat = student.kategori ?? "Sedang";
                          return (
                            <div
                              key={student.id}
                              className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[200px_1fr_76px] sm:gap-3"
                            >
                              <div className="flex items-center justify-between gap-2 sm:justify-start">
                                <span className="truncate text-small-medium text-foreground">
                                  {student.name}
                                </span>
                                <span className="shrink-0 text-caption text-muted-foreground">
                                  ({student.id})
                                </span>
                              </div>
                              <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
                                {/* Garis referensi batas 2.50 (50%) dan 3.50 (70%) */}
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-0 left-1/2 z-10 w-px bg-success-700/40"
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-0 left-[70%] z-10 w-px bg-danger-700/40"
                                />
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all",
                                    CATEGORY_BAR_CLASS[cat],
                                  )}
                                  style={{ width: `${widthPct}%` }}
                                  title={`${student.name} · Skor ${score.toFixed(2)} (${cat})`}
                                />
                              </div>
                              <div className="flex items-center justify-end gap-1.5">
                                <span className="text-small-strong text-foreground tabular-nums">
                                  {score.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-3">
                    <h3 className="text-h3 text-foreground">
                      Daftar Siswa Berdasarkan Kategori Interpretasi Pembulatan
                    </h3>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="danger">Stres Tinggi</Badge>
                          <span className="text-caption text-muted-foreground">
                            Skala 4–5 (≥ 3.50)
                          </span>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-small text-foreground">
                          {highStudents.map((s) => (
                            <li
                              key={s.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{s.name}</span>
                              <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
                                {s.kalkulasi !== undefined
                                  ? s.kalkulasi.toFixed(2)
                                  : "-"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="primary">Stres Sedang</Badge>
                          <span className="text-caption text-muted-foreground">
                            Skala 3 (2.50–3.49)
                          </span>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-small text-foreground">
                          {medStudents.map((s) => (
                            <li
                              key={s.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{s.name}</span>
                              <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
                                {s.kalkulasi !== undefined
                                  ? s.kalkulasi.toFixed(2)
                                  : "-"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="success">Stres Rendah</Badge>
                          <span className="text-caption text-muted-foreground">
                            Skala 1–2 (&lt; 2.50)
                          </span>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-small text-foreground">
                          {lowStudents.map((s) => (
                            <li
                              key={s.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{s.name}</span>
                              <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
                                {s.kalkulasi !== undefined
                                  ? s.kalkulasi.toFixed(2)
                                  : "-"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Bagian 2: Visualisasi Word Cloud Komparatif & Top Frasa */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <SparklesIcon
                  aria-hidden="true"
                  className="size-4.5 text-primary-500"
                />
                <CardTitle>
                  Visualisasi Word Cloud Komparatif &amp; Top Frasa
                </CardTitle>
              </div>
              <CardDescription>
                Ekstraksi narasi esai siswa untuk membandingkan kata kunci
                kendala pada kelompok stres tinggi, sedang, rendah, serta
                keseluruhan responden.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              {!canRenderWordcloud ? (
                <Alert
                  tone="warning"
                  title="Visualisasi word cloud tidak tersedia"
                >
                  Kolom teks esai tidak ditemukan pada payload:{" "}
                  <span className="font-semibold">
                    {wordcloudMissingParams.join(", ")}
                  </span>
                  .
                </Alert>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/40 p-4 md:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                      <Label>Tampilan Kata &amp; Frasa</Label>
                      <Select
                        value={ngramMode}
                        onValueChange={(val) => {
                          if (val) setNgramMode(val as NgramMode);
                        }}
                      >
                        <SelectTrigger className="w-full bg-card">
                          <SelectValue>{NGRAM_LABELS[ngramMode]}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="both">
                            {NGRAM_LABELS.both}
                          </SelectItem>
                          <SelectItem value="bigram">
                            {NGRAM_LABELS.bigram}
                          </SelectItem>
                          <SelectItem value="unigram">
                            {NGRAM_LABELS.unigram}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label>Maksimal Kata/Frasa</Label>
                      <Select
                        value={String(maxWords)}
                        onValueChange={(val) => {
                          if (val) setMaxWords(Number(val));
                        }}
                      >
                        <SelectTrigger className="w-full bg-card">
                          <SelectValue>{maxWords} kata/frasa</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {MAX_WORDS_OPTIONS.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt} kata/frasa
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="technostress-stopwords">Stopword</Label>
                      <Input
                        id="technostress-stopwords"
                        className="bg-card"
                        placeholder="contoh: aplikasi, sistem, belajar"
                        value={customStopwords}
                        onChange={(e) => setCustomStopwords(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <WordCloudImageCard
                      title="Kelompok Technostress Tinggi (Keluhan & Kendala Utama)"
                      src={wordclouds.Tinggi}
                      headerClass="border-danger-500 bg-danger-50"
                      titleClass="text-danger-700"
                      badgeTone="danger"
                      badgeLabel={`${highCount} siswa`}
                    />
                    <WordCloudImageCard
                      title="Kelompok Technostress Sedang (Adaptasi & Kendala Ringan)"
                      src={wordclouds.Sedang}
                      headerClass="border-primary-500 bg-primary-50"
                      titleClass="text-primary-700"
                      badgeTone="primary"
                      badgeLabel={`${medCount} siswa`}
                    />
                    <WordCloudImageCard
                      title="Kelompok Technostress Rendah (Kepuasan & Kemudahan)"
                      src={wordclouds.Rendah}
                      headerClass="border-success-500 bg-success-50"
                      titleClass="text-success-700"
                      badgeTone="success"
                      badgeLabel={`${lowCount} siswa`}
                    />
                    <WordCloudImageCard
                      title="Semua Responden (Gabungan Kata Kunci)"
                      src={wordclouds.Semua}
                      headerClass="border-border bg-muted"
                      titleClass="text-foreground"
                      badgeTone="neutral"
                      badgeLabel={`${total} siswa`}
                    />
                  </div>

                  <div className="flex flex-col gap-4 border-t border-border pt-5">
                    <h3 className="text-h3 text-foreground">
                      Top 10 Frasa / Kata Kunci Paling Sering Muncul
                    </h3>
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-body-strong text-foreground">
                            Top Frasa Stres Tinggi
                          </span>
                          <Badge tone="danger" size="sm">
                            Keluhan
                          </Badge>
                        </div>
                        <TopPhrasesChart
                          items={highNgrams}
                          barClass="bg-danger-500"
                          emptyLabel="Belum ada frasa pada kelompok stres tinggi."
                        />
                      </div>

                      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-body-strong text-foreground">
                            Top Frasa Stres Sedang
                          </span>
                          <Badge tone="primary" size="sm">
                            Adaptasi
                          </Badge>
                        </div>
                        <TopPhrasesChart
                          items={mediumNgrams}
                          barClass="bg-primary-500"
                          emptyLabel="Belum ada frasa pada kelompok stres sedang."
                        />
                      </div>

                      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-body-strong text-foreground">
                            Top Frasa Stres Rendah
                          </span>
                          <Badge tone="success" size="sm">
                            Positif
                          </Badge>
                        </div>
                        <TopPhrasesChart
                          items={lowNgrams}
                          barClass="bg-success-500"
                          emptyLabel="Belum ada frasa pada kelompok stres rendah."
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Bagian 3: Inspeksi Data Lengkap (Collapsible) */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <CardTitle>Inspeksi Data Responden Lengkap</CardTitle>
                  <CardDescription>
                    Menampilkan {students.length} baris data responden beserta
                    skor dan ringkasan esai.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowRawTable((prev) => !prev)}
                >
                  {showRawTable ? (
                    <>
                      <ChevronUpIcon aria-hidden="true" className="size-4" />
                      Sembunyikan Tabel
                    </>
                  ) : (
                    <>
                      <ChevronDownIcon aria-hidden="true" className="size-4" />
                      Tampilkan Tabel
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>

            {showRawTable && (
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <SearchInput
                    value={tableQuery}
                    onChange={(e) => {
                      setTableQuery(e.target.value);
                      setTablePage(1);
                    }}
                    placeholder="Cari ID, nama siswa, atau gabungan esai…"
                    aria-label="Cari ID, nama siswa, atau gabungan esai"
                    className="sm:max-w-sm"
                  />
                  <span className="text-small text-muted-foreground">
                    Menampilkan {searchedStudents.length} dari {students.length}{" "}
                    responden
                  </span>
                </div>

                <div className="overflow-x-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Nama Siswa</TableHead>
                        <TableHead>Waktu Submit</TableHead>
                        <TableHead className="text-right">Skor</TableHead>
                        <TableHead className="text-right">Skala</TableHead>
                        <TableHead>Kategori</TableHead>
                        <TableHead className="min-w-64">
                          Gabungan Esai
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedStudents.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="py-8 text-center text-body text-muted-foreground"
                          >
                            Tidak ada responden yang cocok dengan pencarian
                            &ldquo;{tableQuery.trim()}&rdquo;.
                          </TableCell>
                        </TableRow>
                      ) : (
                        paginatedStudents.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-medium tabular-nums">
                              {row.id}
                            </TableCell>
                            <TableCell>{row.name}</TableCell>
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {row.post_date ?? "-"}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {row.kalkulasi !== undefined
                                ? row.kalkulasi.toFixed(2)
                                : "-"}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {row.rounded_scale ?? "-"}
                            </TableCell>
                            <TableCell>
                              {row.kategori ? (
                                <Badge tone={CATEGORY_BADGE_TONE[row.kategori]}>
                                  {row.kategori}
                                </Badge>
                              ) : (
                                "-"
                              )}
                            </TableCell>
                            <TableCell className="max-w-md text-small text-muted-foreground">
                              {row.essay_text ?? "-"}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
                <TablePaginationBar
                  page={currentTablePage}
                  totalPages={tableTotalPages}
                  totalItems={searchedStudents.length}
                  onPageChange={setTablePage}
                />
              </CardContent>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
