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
  Upload,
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
  extractFrequencies,
  parseTechnostressPayload,
  type NgramMode,
  type StressCategory,
  type TechnostressRecord,
  type WordFrequency,
} from "./technostress-data";

type InputSource = "json" | "api";
type SortOrder = "desc" | "asc" | "name";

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
  name: "Berdasarkan Nama Siswa",
};

const MAX_WORDS_OPTIONS = ["20", "40", "60", "80", "100", "120"] as const;

function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = React.useState(value);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

function WordCloudCanvas({
  items,
  variant,
}: {
  items: WordFrequency[];
  variant: "high" | "low";
}) {
  if (items.length === 0) {
    return (
      <div className="flex min-h-56 items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-body text-muted-foreground">
        Tidak ada kata kunci yang cukup untuk kategori ini.
      </div>
    );
  }

  const maxCount = Math.max(...items.map((item) => item.count), 1);
  const minCount = Math.min(...items.map((item) => item.count), 1);

  return (
    <div className="flex min-h-56 flex-wrap items-center justify-center gap-x-3 gap-y-2.5 rounded-xl border border-border bg-card p-5">
      {items.map((item, idx) => {
        const ratio =
          maxCount === minCount
            ? 0.65
            : (item.count - minCount) / (maxCount - minCount);
        const tier =
          ratio >= 0.75
            ? "text-h2 font-bold"
            : ratio >= 0.45
              ? "text-h3 font-semibold"
              : ratio >= 0.2
                ? "text-body-strong"
                : "text-small-medium";

        const colorClass =
          variant === "high"
            ? idx % 3 === 0
              ? "text-danger-600"
              : idx % 3 === 1
                ? "text-danger-500"
                : "text-warning-700"
            : idx % 3 === 0
              ? "text-success-600"
              : idx % 3 === 1
                ? "text-tone-sage-fg"
                : "text-primary-600";

        return (
          <span
            key={item.phrase}
            title={`${item.phrase} (${item.count}x)`}
            className={cn(
              "inline-flex cursor-default items-baseline gap-1 rounded-md px-1.5 py-0.5 leading-tight transition-transform hover:scale-105",
              tier,
              colorClass,
            )}
          >
            <span>{item.phrase}</span>
            <span className="text-caption opacity-65">({item.count})</span>
          </span>
        );
      })}
    </div>
  );
}

function TopPhrasesChart({
  items,
  barClass,
  emptyLabel,
}: {
  items: WordFrequency[];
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

  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item) => {
        const widthPct = Math.max(8, Math.round((item.count / max) * 100));
        return (
          <div key={item.phrase} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-small">
              <span className="truncate font-medium text-foreground">
                {item.phrase}
              </span>
              <span className="shrink-0 text-caption-strong text-muted-foreground tabular-nums">
                {item.count}x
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
  const loadingTimerRef = React.useRef<number | null>(null);
  const [records, setRecords] = React.useState<TechnostressRecord[]>([]);
  const [canRenderChart, setCanRenderChart] = React.useState(false);
  const [canRenderWordcloud, setCanRenderWordcloud] = React.useState(false);
  const [chartMissingParams, setChartMissingParams] = React.useState<string[]>(
    [],
  );
  const [wordcloudMissingParams, setWordcloudMissingParams] = React.useState<
    string[]
  >([]);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [sourceNotice, setSourceNotice] = React.useState<string>("");

  // Input JSON / API states (frontend-only)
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

  const searchedRecords = React.useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (row) =>
        row.id.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        (row.essay_text ?? "").toLowerCase().includes(q),
    );
  }, [records, tableQuery]);

  React.useEffect(() => {
    return () => {
      if (loadingTimerRef.current !== null) {
        window.clearTimeout(loadingTimerRef.current);
      }
    };
  }, []);

  const runWithLoading = React.useCallback((action: () => void) => {
    if (loadingTimerRef.current !== null) {
      window.clearTimeout(loadingTimerRef.current);
    }
    setIsLoading(true);
    loadingTimerRef.current = window.setTimeout(() => {
      action();
      setIsLoading(false);
      loadingTimerRef.current = null;
    }, 400);
  }, []);

  const applyParsedJson = React.useCallback((raw: unknown, label: string) => {
    const parsed = parseTechnostressPayload(raw);
    if (!parsed.success) {
      setParseError(parsed.errorMessage);
      return;
    }
    setParseError(null);
    setRecords(parsed.records);
    setCanRenderChart(parsed.canRenderChart);
    setCanRenderWordcloud(parsed.canRenderWordcloud);
    setChartMissingParams(parsed.chartMissingParams);
    setWordcloudMissingParams(parsed.wordcloudMissingParams);
    setSourceNotice(label);
  }, []);

  const handleClearData = () => {
    if (loadingTimerRef.current !== null) {
      window.clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
    setIsLoading(false);
    setParseError(null);
    setRecords([]);
    setCanRenderChart(false);
    setCanRenderWordcloud(false);
    setChartMissingParams([]);
    setWordcloudMissingParams([]);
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
      runWithLoading(() =>
        applyParsedJson(parsed, `Data dimuat dari berkas ${file.name}.`),
      );
    } catch {
      runWithLoading(() => setParseError("Format berkas JSON tidak valid."));
    }
  };

  const handleProcessRawJson = () => {
    if (!rawJson.trim()) {
      setParseError("Tempelkan teks JSON terlebih dahulu sebelum memproses.");
      return;
    }
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      runWithLoading(() =>
        applyParsedJson(parsed, "Data dimuat dari input teks JSON."),
      );
    } catch {
      runWithLoading(() =>
        setParseError("Gagal mem-parsing JSON. Periksa sintaks JSON Anda."),
      );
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
        return;
      }
      const parsed = (await response.json()) as unknown;
      applyParsedJson(
        parsed,
        `Data berhasil dimuat dari endpoint ${targetUrl}.`,
      );
    } catch {
      setParseError(
        "Gagal menghubungi endpoint API. Periksa URL atau pastikan endpoint mengizinkan akses dari browser (CORS).",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const total = records.length;
  const highCount = records.filter((r) => r.kategori === "Tinggi").length;
  const medCount = records.filter((r) => r.kategori === "Sedang").length;
  const lowCount = records.filter((r) => r.kategori === "Rendah").length;

  const pct = (count: number) =>
    total > 0 ? `${Math.round((count / total) * 1000) / 10}%` : "0%";

  const filteredAndSorted = React.useMemo(() => {
    const filtered = records.filter(
      (r) => r.kategori && selectedCategories.includes(r.kategori),
    );
    return [...filtered].sort((a, b) => {
      if (sortOrder === "desc") {
        return (b.kalkulasi ?? 0) - (a.kalkulasi ?? 0);
      }
      if (sortOrder === "asc") {
        return (a.kalkulasi ?? 0) - (b.kalkulasi ?? 0);
      }
      return a.name.localeCompare(b.name, "id");
    });
  }, [records, selectedCategories, sortOrder]);

  const highStudents = React.useMemo(
    () => records.filter((r) => r.kategori === "Tinggi"),
    [records],
  );
  const medStudents = React.useMemo(
    () => records.filter((r) => r.kategori === "Sedang"),
    [records],
  );
  const lowStudents = React.useMemo(
    () => records.filter((r) => r.kategori === "Rendah"),
    [records],
  );

  const debouncedStopwords = useDebouncedValue(customStopwords, 300);

  const highFreqs = React.useMemo(
    () =>
      extractFrequencies(
        records,
        "Tinggi",
        ngramMode,
        debouncedStopwords,
        maxWords,
      ),
    [records, ngramMode, debouncedStopwords, maxWords],
  );

  const lowFreqs = React.useMemo(
    () =>
      extractFrequencies(
        records,
        "Rendah",
        ngramMode,
        debouncedStopwords,
        maxWords,
      ),
    [records, ngramMode, debouncedStopwords, maxWords],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Ruang kerja · Analitik"
        title="Technostress Siswa"
        description="Dashboard visualisasi tingkat stres teknologi dan analisis kata kunci esai siswa berbasis payload JSON."
        actions={
          <Button
            variant="secondary"
            onClick={handleClearData}
            disabled={isLoading || (records.length === 0 && !parseError)}
          >
            <Trash2Icon aria-hidden="true" className="size-4" />
            Kosongkan
          </Button>
        }
      />

      {/* Panel Sumber Data (menggantikan sidebar Streamlit) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Upload aria-hidden="true" className="size-4 text-primary-500" />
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
                    placeholder='{"data": [{"id": "S-001", "name": "Budi", "post_date": "2026-11-20", "kalkulasi": 4.2, "kategori": "Tinggi", "essay_1": "..."}]}'
                    value={rawJson}
                    onChange={(e) => setRawJson(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button type="button" onClick={handleProcessRawJson}>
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
          </CardContent>
        </Card>
      ) : records.length === 0 ? (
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
                kuesioner numerik (skala Likert 1.00–5.00) dan kategorinya.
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

                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-col gap-2">
                      {/* <Label>Filter</Label> */}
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
                    <div className="flex flex-col gap-2 md:w-72">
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
                          <SelectItem value="name">
                            {SORT_LABELS.name}
                          </SelectItem>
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
                                {/* Nama Siswa */}
                                <span className="truncate text-small-medium text-foreground">
                                  {student.name}
                                </span>
                                {/* ID Siswa */}
                                {/* <span className="shrink-0 text-caption text-muted-foreground">
                                  ({student.id})
                                </span> */}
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
                                {s.id}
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
                                {s.id}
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
                                {s.id}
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
                kendala pada kelompok stres tinggi vs pengalaman belajar pada
                kelompok stres rendah.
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
                      <Label htmlFor="technostress-stopwords">
                        Stopword Tambahan
                      </Label>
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
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2 rounded-lg border-l-4 border-success-500 bg-success-50 px-3.5 py-2">
                        <span className="text-small-strong text-success-700">
                          Kelompok Technostress Rendah (Kepuasan &amp;
                          Kemudahan)
                        </span>
                        <Badge tone="success" size="sm">
                          {lowFreqs.length} kata/frasa
                        </Badge>
                      </div>
                      <WordCloudCanvas items={lowFreqs} variant="low" />
                    </div>

                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2 rounded-lg border-l-4 border-danger-500 bg-danger-50 px-3.5 py-2">
                        <span className="text-small-strong text-danger-700">
                          Kelompok Technostress Tinggi (Keluhan &amp; Kendala
                          Utama)
                        </span>
                        <Badge tone="danger" size="sm">
                          {highFreqs.length} kata/frasa
                        </Badge>
                      </div>
                      <WordCloudCanvas items={highFreqs} variant="high" />
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 border-t border-border pt-5">
                    <h3 className="text-h3 text-foreground">
                      Top 10 Frasa/ Kata Kunci Paling Sering Muncul
                    </h3>
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
                          items={lowFreqs.slice(0, 10)}
                          barClass="bg-success-500"
                          emptyLabel="Belum ada frasa pada kelompok stres rendah."
                        />
                      </div>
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
                          items={highFreqs.slice(0, 10)}
                          barClass="bg-danger-500"
                          emptyLabel="Belum ada frasa pada kelompok stres tinggi."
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
                    Menampilkan {records.length} baris data responden beserta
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
                    onChange={(e) => setTableQuery(e.target.value)}
                    placeholder="Cari ID, nama siswa, atau gabungan esai…"
                    aria-label="Cari ID, nama siswa, atau gabungan esai"
                    className="sm:max-w-sm"
                  />
                  <span className="text-small text-muted-foreground">
                    Menampilkan {searchedRecords.length} dari {records.length}{" "}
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
                      {searchedRecords.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="py-8 text-center text-body text-muted-foreground"
                          >
                            Tidak ada responden yang cocok dengan pencarian
                            &ldquo;
                            {tableQuery.trim()}&rdquo;.
                          </TableCell>
                        </TableRow>
                      ) : (
                        searchedRecords.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-medium tabular-nums">
                              {row.id}
                            </TableCell>
                            <TableCell>{row.name}</TableCell>
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {row.post_date}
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
              </CardContent>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
