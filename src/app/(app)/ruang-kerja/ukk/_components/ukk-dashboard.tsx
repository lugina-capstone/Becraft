"use client";

import * as React from "react";
import {
  AwardIcon,
  BarChart3Icon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleXIcon,
  DownloadIcon,
  FileJsonIcon,
  FilterIcon,
  GlobeIcon,
  GraduationCapIcon,
  LayersIcon,
  LineChartIcon,
  TableIcon,
  Trash2Icon,
  UploadCloud,
  UploadIcon,
} from "lucide-react";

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
  analyzeUkkJson,
  UKK_CATEGORIES,
  uploadUkkFiles,
  type UkkAnalyzeResponse,
  type UkkCategory,
} from "./ukk-data";

type UploadedFileConfig = {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
  headerRow: number;
  manualYear: string;
  scoreMode: "single" | "bucket";
  expanded: boolean;
};

const CATEGORY_BAR_CLASS: Record<UkkCategory, string> = {
  "Sangat Kompeten": "bg-success-600",
  Kompeten: "bg-primary-500",
  "Cukup Kompeten": "bg-warning-500",
  "Belum Kompeten": "bg-danger-500",
};

const CATEGORY_BADGE_TONE: Record<
  UkkCategory,
  "success" | "primary" | "warning" | "danger"
> = {
  "Sangat Kompeten": "success",
  Kompeten: "primary",
  "Cukup Kompeten": "warning",
  "Belum Kompeten": "danger",
};

const SCORE_BINS: ReadonlyArray<{
  category: UkkCategory;
  label: string;
  tone: string;
}> = [
  {
    category: "Belum Kompeten",
    label: "< 61 (Belum Kompeten)",
    tone: "bg-danger-500",
  },
  {
    category: "Cukup Kompeten",
    label: "61–74 (Cukup Kompeten)",
    tone: "bg-warning-500",
  },
  {
    category: "Kompeten",
    label: "75–90 (Kompeten)",
    tone: "bg-primary-500",
  },
  {
    category: "Sangat Kompeten",
    label: "91–100 (Sangat Kompeten)",
    tone: "bg-success-600",
  },
];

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
        Menampilkan {start}–{end} dari {totalItems} data (Halaman {page} dari{" "}
        {totalPages})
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

function UkkSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat analisis UKK"
      className="flex flex-col gap-6"
    >
      <Skeleton shape="block" className="h-14 w-full rounded-lg" />
      <SkeletonStatGrid count={4} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton shape="block" className="h-64 w-full rounded-xl" />
        <Skeleton shape="block" className="h-64 w-full rounded-xl" />
      </div>
      <SkeletonTable rows={5} columns={6} />
    </div>
  );
}

export function UkkDashboard() {
  const [analysis, setAnalysis] = React.useState<UkkAnalyzeResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = React.useState<
    UploadedFileConfig[]
  >([]);
  const [inputSource, setInputSource] = React.useState<
    "api" | "upload" | "json"
  >("api");
  const [apiUrl, setApiUrl] = React.useState("");
  const [rawJson, setRawJson] = React.useState("");
  const [selectedYears, setSelectedYears] = React.useState<string[]>([]);
  const [activeTab, setActiveTab] = React.useState("tren");
  const [selectedPaketYear, setSelectedPaketYear] = React.useState<string>("");
  const [tableQuery, setTableQuery] = React.useState("");
  const [summaryPage, setSummaryPage] = React.useState(1);
  const [studentPage, setStudentPage] = React.useState(1);

  const applyResponse = React.useCallback((res: UkkAnalyzeResponse) => {
    setAnalysis(res);
    setSelectedYears(res.years.map(String));
    setErrorMessage(null);
  }, []);

  const processUploadedConfigs = React.useCallback(
    async (configs: UploadedFileConfig[]) => {
      if (configs.length === 0) return;

      setIsLoading(true);
      setErrorMessage(null);
      try {
        const firstCfg = configs[0];
        const parsedManualYear = firstCfg.manualYear.trim()
          ? Number.parseInt(firstCfg.manualYear.trim(), 10)
          : undefined;
        const validManualYear =
          parsedManualYear !== undefined && Number.isFinite(parsedManualYear)
            ? parsedManualYear
            : undefined;

        const isJsonOnly =
          configs.length === 1 && firstCfg.name.toLowerCase().endsWith(".json");

        if (isJsonOnly) {
          const text = await firstCfg.file.text();
          const parsed = JSON.parse(text) as unknown;
          const rows = Array.isArray(parsed)
            ? (parsed as Record<string, unknown>[])
            : typeof parsed === "object" &&
                parsed !== null &&
                "data" in parsed &&
                Array.isArray((parsed as { data: unknown }).data)
              ? ((parsed as { data: Record<string, unknown>[] }).data ?? [])
              : null;

          if (!rows) {
            throw new Error(
              "Format berkas JSON harus berupa array data atau objek dengan properti 'data'.",
            );
          }

          const res = await analyzeUkkJson({
            data: rows,
            tahun_manual: validManualYear,
            source_name: firstCfg.name,
          });
          applyResponse(res);
        } else {
          const res = await uploadUkkFiles(
            configs.map((c) => c.file),
            {
              headerRow: firstCfg.headerRow,
              tahunManual: validManualYear,
            },
          );
          applyResponse(res);
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Gagal memproses berkas UKK ke layanan analitik.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [applyResponse],
  );

  const availableYears = React.useMemo(
    () => (analysis?.years ?? []).map(String),
    [analysis?.years],
  );

  const selectedYearNums = React.useMemo(
    () => new Set(selectedYears.map(Number)),
    [selectedYears],
  );

  const summaries = React.useMemo(
    () =>
      (analysis?.summary_by_year ?? []).filter((s) =>
        selectedYearNums.has(s.tahun),
      ),
    [analysis?.summary_by_year, selectedYearNums],
  );

  const categoryProportions = React.useMemo(
    () =>
      (analysis?.category_proportions ?? []).filter((p) =>
        selectedYearNums.has(p.tahun),
      ),
    [analysis?.category_proportions, selectedYearNums],
  );

  const boxStats = React.useMemo(
    () =>
      (analysis?.distribution_stats ?? []).filter((d) =>
        selectedYearNums.has(d.tahun),
      ),
    [analysis?.distribution_stats, selectedYearNums],
  );

  const paketSummary = React.useMemo(
    () =>
      (analysis?.paket_analysis.summary ?? []).filter((p) =>
        selectedYearNums.has(p.tahun),
      ),
    [analysis?.paket_analysis.summary, selectedYearNums],
  );

  const paketComposition = React.useMemo(
    () =>
      (analysis?.paket_analysis.composition ?? []).filter((p) =>
        selectedYearNums.has(p.tahun),
      ),
    [analysis?.paket_analysis.composition, selectedYearNums],
  );

  const filteredStudents = React.useMemo(
    () =>
      (analysis?.students ?? []).filter((s) => selectedYearNums.has(s.tahun)),
    [analysis?.students, selectedYearNums],
  );

  const yearsWithPaket = React.useMemo(
    () =>
      Array.from(new Set(paketComposition.map((p) => String(p.tahun)))).sort(),
    [paketComposition],
  );

  const effectivePaketYear = yearsWithPaket.includes(selectedPaketYear)
    ? selectedPaketYear
    : (yearsWithPaket[yearsWithPaket.length - 1] ?? "");

  const searchedStudents = React.useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    if (!q) return filteredStudents;
    return filteredStudents.filter(
      (row) =>
        (row.nama ?? "").toLowerCase().includes(q) ||
        String(row.tahun).includes(q) ||
        (row.paket ?? "").toLowerCase().includes(q) ||
        (row.sumber ?? "").toLowerCase().includes(q) ||
        row.kesimpulan.toLowerCase().includes(q),
    );
  }, [filteredStudents, tableQuery]);

  const summaryTotalPages = Math.max(
    1,
    Math.ceil(summaries.length / TABLE_PAGE_SIZE),
  );
  const currentSummaryPage = Math.min(summaryPage, summaryTotalPages);
  const paginatedSummaries = React.useMemo(
    () =>
      summaries.slice(
        (currentSummaryPage - 1) * TABLE_PAGE_SIZE,
        currentSummaryPage * TABLE_PAGE_SIZE,
      ),
    [summaries, currentSummaryPage],
  );

  const studentTotalPages = Math.max(
    1,
    Math.ceil(searchedStudents.length / TABLE_PAGE_SIZE),
  );
  const currentStudentPage = Math.min(studentPage, studentTotalPages);
  const paginatedStudents = React.useMemo(
    () =>
      searchedStudents.slice(
        (currentStudentPage - 1) * TABLE_PAGE_SIZE,
        currentStudentPage * TABLE_PAGE_SIZE,
      ),
    [searchedStudents, currentStudentPage],
  );

  const submitJsonPayload = React.useCallback(
    async (parsed: unknown, sourceName: string) => {
      const rows = Array.isArray(parsed)
        ? (parsed as Record<string, unknown>[])
        : typeof parsed === "object" &&
            parsed !== null &&
            "data" in parsed &&
            Array.isArray((parsed as { data: unknown }).data)
          ? ((parsed as { data: Record<string, unknown>[] }).data ?? [])
          : null;

      if (!rows) {
        setErrorMessage(
          "Format JSON harus berupa array objek atau objek dengan properti 'data'.",
        );
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await analyzeUkkJson({
          data: rows,
          source_name: sourceName,
        });
        applyResponse(res);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Gagal menganalisis data JSON ke layanan analitik UKK.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [applyResponse],
  );

  const handleJsonFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      await submitJsonPayload(parsed, file.name);
    } catch {
      setErrorMessage("Format berkas JSON tidak valid.");
    }
  };

  const handleProcessRawJson = async () => {
    if (!rawJson.trim()) {
      setErrorMessage("Tempelkan teks JSON terlebih dahulu sebelum memproses.");
      return;
    }
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      await submitJsonPayload(parsed, "json_payload");
    } catch {
      setErrorMessage("Gagal mem-parsing JSON. Periksa sintaks JSON Anda.");
    }
  };

  const handleFetchApi = async () => {
    const targetUrl = apiUrl.trim();
    if (!targetUrl) {
      setErrorMessage("Masukkan URL endpoint API terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch(targetUrl);
      if (!response.ok) {
        setErrorMessage(
          `Endpoint API merespons dengan status ${response.status}.`,
        );
        setIsLoading(false);
        return;
      }
      const parsed = (await response.json()) as unknown;
      await submitJsonPayload(parsed, targetUrl);
    } catch {
      setErrorMessage(
        "Gagal menghubungi endpoint API. Periksa URL atau pastikan endpoint mengizinkan akses dari browser (CORS).",
      );
      setIsLoading(false);
    }
  };

  const handleFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const nextConfigs: UploadedFileConfig[] = Array.from(fileList).map(
      (file, idx) => {
        const yearMatch = file.name.match(/(20\d{2}|19\d{2})/);
        return {
          id: `${Date.now()}-${idx}-${file.name}`,
          file,
          name: file.name,
          sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          headerRow: -1,
          manualYear: yearMatch ? yearMatch[1] : "",
          scoreMode: "single",
          expanded: fileList.length <= 3,
        };
      },
    );

    setUploadedFiles(nextConfigs);
    void processUploadedConfigs(nextConfigs);
  };

  const handleClearData = () => {
    setAnalysis(null);
    setSelectedYears([]);
    setUploadedFiles([]);
    setErrorMessage(null);
    setTableQuery("");
  };

  const handleDownloadSummaryCsv = () => {
    const headers = [
      "Tahun",
      "Jumlah siswa",
      "Rata-rata",
      "Median",
      "Min",
      "Maks",
      "% Kompeten ke atas",
      "% Belum Kompeten",
    ];
    const rows = summaries.map((s) => [
      s.tahun,
      s.jumlah,
      s.rata2.toFixed(1),
      s.median.toFixed(1),
      s.minimum.toFixed(1),
      s.maksimum.toFixed(1),
      s.pct_kompeten.toFixed(1),
      s.pct_belum.toFixed(1),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ringkasan_tren_ukk.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalFilteredCount = React.useMemo(
    () => summaries.reduce((acc, s) => acc + s.jumlah, 0),
    [summaries],
  );

  const groupedPaketSummary = React.useMemo(() => {
    const map = new Map<
      string,
      { totalWeighted: number; totalCount: number }
    >();
    for (const item of paketSummary) {
      const current = map.get(item.paket) ?? {
        totalWeighted: 0,
        totalCount: 0,
      };
      current.totalWeighted += item.rata2 * item.jumlah;
      current.totalCount += item.jumlah;
      map.set(item.paket, current);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([paket, stats]) => ({
        paket,
        rata2:
          stats.totalCount > 0 ? stats.totalWeighted / stats.totalCount : 0,
        jumlah: stats.totalCount,
      }));
  }, [paketSummary]);

  const rubrikColors = analysis?.rubrik_colors ?? {};

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Ruang kerja · Analitik"
        title="Tren Ujian Kompetensi (UKK)"
        description="Pemetaan hasil nilai UKK SMK per tahun, klasifikasi rubrik kompetensi, sebaran nilai, dan perbandingan antar paket soal."
        actions={
          <Button
            variant="secondary"
            onClick={handleClearData}
            disabled={isLoading || (!analysis && !errorMessage)}
          >
            <Trash2Icon aria-hidden="true" className="size-4" />
            Kosongkan
          </Button>
        }
      />

      {/* Panel Upload & Filter Tahun */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UploadCloud
              aria-hidden="true"
              className="size-4 text-primary-500"
            />
            <CardTitle>Unggah Data</CardTitle>
          </div>
          {/* <CardDescription>
            Unggah beberapa file CSV, Excel, atau JSON sekaligus untuk setiap
            tahun ujian, lalu saring tahun yang ingin dianalisis.
          </CardDescription> */}
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Tabs
            value={inputSource}
            onValueChange={(val) => {
              setInputSource(val as "api" | "upload" | "json");
              setErrorMessage(null);
            }}
          >
            <TabsList variant="line" className="flex-wrap overflow-visible">
              <TabsTrigger value="api">
                <GlobeIcon aria-hidden="true" className="size-4" />
                Endpoint API
              </TabsTrigger>
              <TabsTrigger value="upload">
                <UploadIcon aria-hidden="true" className="size-4" />
                Upload File
              </TabsTrigger>
              <TabsTrigger value="json">
                <FileJsonIcon aria-hidden="true" className="size-4" />
                JSON
              </TabsTrigger>
            </TabsList>

            <TabsContent value="api" className="pt-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="ukk-api-url">URL Endpoint API (GET)</Label>
                  <Input
                    id="ukk-api-url"
                    type="url"
                    placeholder="https://api.sekolah.id/v1/ukk-scores"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                <Button
                  type="button"
                  onClick={() => void handleFetchApi()}
                  disabled={isLoading || !apiUrl.trim()}
                >
                  <GlobeIcon aria-hidden="true" className="size-4" />
                  Tarik Data API
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="upload" className="pt-3">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ukk-file-upload">
                    Upload File Data (.CSV, .XLSX, .XLS)
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="ukk-file-upload"
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      multiple
                      onChange={handleFilesSelected}
                      disabled={isLoading}
                    />
                  </div>
                  <p className="text-caption text-muted-foreground">
                    Tahun dapat dibaca otomatis dari nama file, kolom di dalam
                    file, atau diisi manual.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1.5">
                    <FilterIcon
                      aria-hidden="true"
                      className="size-3.5 text-muted-foreground"
                    />
                    <Label>Filter Tahun Analisis</Label>
                  </div>
                  {availableYears.length > 0 ? (
                    <ChoiceChipGroup
                      multiple
                      value={selectedYears}
                      onValueChange={setSelectedYears}
                    >
                      {availableYears.map((yr) => (
                        <ChoiceChip key={yr} value={yr}>
                          {yr}
                        </ChoiceChip>
                      ))}
                    </ChoiceChipGroup>
                  ) : (
                    <p className="text-small text-muted-foreground">
                      Belum ada tahun tersedia.
                    </p>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="json" className="pt-3">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ukk-json-file">Upload Berkas .JSON</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="ukk-json-file"
                      type="file"
                      accept=".json,application/json"
                      onChange={handleJsonFileUpload}
                      disabled={isLoading}
                    />
                  </div>
                  <p className="text-caption text-muted-foreground">
                    Format mendukung array objek atau{" "}
                    <code>{`{ "data": [...] }`}</code>.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="ukk-json-paste">Atau Paste Teks JSON</Label>
                  <Textarea
                    id="ukk-json-paste"
                    rows={4}
                    placeholder='{"data": [{"nama": "Ahmad Fauzan", "tahun": 2024, "nilai": 78.5, "paket": "Paket 1"}]}'
                    value={rawJson}
                    onChange={(e) => setRawJson(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => void handleProcessRawJson()}
                      disabled={isLoading}
                    >
                      <UploadIcon aria-hidden="true" className="size-4" />
                      Proses JSON
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {uploadedFiles.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-small-strong text-foreground">
                  Konfigurasi Berkas Terpilih ({uploadedFiles.length} file)
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isLoading}
                  onClick={() => void processUploadedConfigs(uploadedFiles)}
                >
                  <UploadIcon aria-hidden="true" className="size-3.5" />
                  Proses Ulang File
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {uploadedFiles.map((fileCfg) => (
                  <div
                    key={fileCfg.id}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <UploadIcon
                          aria-hidden="true"
                          className="size-4 shrink-0 text-primary-500"
                        />
                        <span className="truncate text-small-strong text-foreground">
                          {fileCfg.name}
                        </span>
                        <span className="shrink-0 text-caption text-muted-foreground">
                          ({fileCfg.sizeLabel})
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setUploadedFiles((prev) =>
                            prev.map((item) =>
                              item.id === fileCfg.id
                                ? { ...item, expanded: !item.expanded }
                                : item,
                            ),
                          )
                        }
                      >
                        {fileCfg.expanded ? (
                          <ChevronUpIcon className="size-4" />
                        ) : (
                          <ChevronDownIcon className="size-4" />
                        )}
                      </Button>
                    </div>

                    {fileCfg.expanded && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <Label className="text-caption">
                            Baris Header (-1 = otomatis)
                          </Label>
                          <Input
                            type="number"
                            min={-1}
                            value={fileCfg.headerRow}
                            onChange={(e) => {
                              const nextVal = Number(e.target.value);
                              setUploadedFiles((prev) =>
                                prev.map((item) =>
                                  item.id === fileCfg.id
                                    ? { ...item, headerRow: nextVal }
                                    : item,
                                ),
                              );
                            }}
                            className="h-9 bg-card"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <Label className="text-caption">
                            Tahun Manual (Opsional)
                          </Label>
                          <Input
                            value={fileCfg.manualYear}
                            onChange={(e) =>
                              setUploadedFiles((prev) =>
                                prev.map((item) =>
                                  item.id === fileCfg.id
                                    ? { ...item, manualYear: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            placeholder="Otomatis"
                            className="h-9 bg-card"
                          />
                        </div>

                        <div className="flex flex-col gap-1 sm:col-span-2">
                          <Label className="text-caption">Format Nilai</Label>
                          <SegmentedControl
                            value={[fileCfg.scoreMode]}
                            onValueChange={(next) => {
                              const mode = next[0];
                              if (mode === "single" || mode === "bucket") {
                                setUploadedFiles((prev) =>
                                  prev.map((item) =>
                                    item.id === fileCfg.id
                                      ? { ...item, scoreMode: mode }
                                      : item,
                                  ),
                                );
                              }
                            }}
                            className="w-full"
                          >
                            <SegmentedControlItem
                              value="single"
                              className="flex-1"
                            >
                              Satu kolom nilai
                            </SegmentedControlItem>
                            <SegmentedControlItem
                              value="bucket"
                              className="flex-1"
                            >
                              Tersebar di kolom rentang
                            </SegmentedControlItem>
                          </SegmentedControl>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <UkkSkeleton />
      ) : errorMessage ? (
        <Card className="border-danger-200">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl bg-danger-50 text-danger-600">
              <CircleXIcon aria-hidden="true" className="size-6" />
            </span>
            <div className="flex max-w-md flex-col gap-1">
              <p className="text-h3 text-foreground">
                Gagal Memuat Data Analisis UKK
              </p>
              <p className="text-body text-muted-foreground">{errorMessage}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button variant="secondary" onClick={handleClearData}>
                Reset State
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : !analysis ? (
        <EmptyState
          icon={GraduationCapIcon}
          title="Belum ada data UKK"
          description="Tarik data dari Endpoint API, unggah file CSV/Excel, atau unggah/tempel berkas JSON untuk mulai menganalisis tren ujian kompetensi."
        />
      ) : summaries.length === 0 ? (
        <EmptyState
          icon={CalendarIcon}
          title="Tidak ada tahun yang dipilih"
          description="Pilih minimal satu tahun pada Filter Tahun di atas untuk menampilkan ringkasan dan grafik."
        />
      ) : (
        <>
          {/* Ringkasan per Tahun */}
          <section className="flex flex-col gap-3">
            <h2 className="text-h2 text-foreground">Ringkasan per Tahun</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {summaries.map((item) => {
                const diff = item.delta_rata2;
                const diffText =
                  diff !== null
                    ? `${diff >= 0 ? "+" : ""}${diff.toFixed(1)} vs sebelumnya`
                    : `${item.jumlah} siswa`;

                return (
                  <StatCard
                    key={item.tahun}
                    icon={AwardIcon}
                    label={`Rata-rata ${item.tahun}`}
                    value={item.rata2.toFixed(1)}
                    delta={`${diffText} · ${Math.round(item.pct_kompeten)}% Kompeten+`}
                    tone={
                      diff === null
                        ? "primary"
                        : diff >= 0
                          ? "success"
                          : "warning"
                    }
                  />
                );
              })}
            </div>
          </section>

          {/* 4 Tab Analitik Utama */}
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val)}
            className="gap-4"
          >
            <TabsList variant="line" className="flex-wrap overflow-visible">
              <TabsTrigger value="tren">
                <LineChartIcon aria-hidden="true" className="size-4" />
                Tren
              </TabsTrigger>
              <TabsTrigger value="distribusi">
                <BarChart3Icon aria-hidden="true" className="size-4" />
                Distribusi nilai
              </TabsTrigger>
              <TabsTrigger value="paket">
                <LayersIcon aria-hidden="true" className="size-4" />
                Paket soal
              </TabsTrigger>
              <TabsTrigger value="data">
                <TableIcon aria-hidden="true" className="size-4" />
                Data
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Tren */}
            <TabsContent value="tren" className="flex flex-col gap-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Rata-rata & Median per Tahun */}
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Rata-rata &amp; Median Nilai per Tahun
                    </CardTitle>
                    <CardDescription>
                      Skala nilai 0–100 dengan garis batas kategori (61, 75,
                      91).
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-4 text-caption text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-primary-500" />
                        Rata-rata
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-success-600" />
                        Median
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      {summaries.map((s) => (
                        <div
                          key={s.tahun}
                          className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3"
                        >
                          <div className="flex items-center justify-between text-small-strong text-foreground">
                            <span>Tahun {s.tahun}</span>
                            <span className="text-caption text-muted-foreground">
                              {s.jumlah} siswa
                            </span>
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <div className="grid grid-cols-[72px_1fr_44px] items-center gap-2 text-caption">
                              <span className="text-muted-foreground">
                                Rata-rata
                              </span>
                              <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-primary-500"
                                  style={{
                                    width: `${Math.min(100, s.rata2)}%`,
                                  }}
                                />
                              </div>
                              <span className="text-right font-semibold text-foreground tabular-nums">
                                {s.rata2.toFixed(1)}
                              </span>
                            </div>
                            <div className="grid grid-cols-[72px_1fr_44px] items-center gap-2 text-caption">
                              <span className="text-muted-foreground">
                                Median
                              </span>
                              <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-success-600"
                                  style={{
                                    width: `${Math.min(100, s.median)}%`,
                                  }}
                                />
                              </div>
                              <span className="text-right font-semibold text-foreground tabular-nums">
                                {s.median.toFixed(1)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Proporsi Kesimpulan per Tahun (100%) */}
                <Card>
                  <CardHeader>
                    <CardTitle>Proporsi Kesimpulan per Tahun (100%)</CardTitle>
                    <CardDescription>
                      Sebaran persentase siswa di setiap kategori kelulusan UKK.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-wrap gap-3 text-caption text-muted-foreground">
                      {UKK_CATEGORIES.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1.5"
                        >
                          <span
                            className={cn(
                              "size-2.5 rounded-full",
                              !rubrikColors[cat] && CATEGORY_BAR_CLASS[cat],
                            )}
                            style={
                              rubrikColors[cat]
                                ? { backgroundColor: rubrikColors[cat] }
                                : undefined
                            }
                          />
                          {cat}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-col gap-3">
                      {summaries.map((s) => {
                        const yearProps = categoryProportions.filter(
                          (p) => p.tahun === s.tahun,
                        );
                        return (
                          <div
                            key={s.tahun}
                            className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/30 p-3"
                          >
                            <div className="flex items-center justify-between text-small-strong text-foreground">
                              <span>Tahun {s.tahun}</span>
                              <span className="text-caption text-muted-foreground">
                                {Math.round(s.pct_kompeten)}% Kompeten+
                              </span>
                            </div>
                            <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted">
                              {UKK_CATEGORIES.map((cat) => {
                                const match = yearProps.find(
                                  (p) => p.kesimpulan === cat,
                                );
                                const pct = match?.persen ?? 0;
                                const count = match?.n ?? 0;
                                if (pct === 0) return null;
                                const barColor =
                                  match?.warna || rubrikColors[cat];
                                return (
                                  <div
                                    key={cat}
                                    className={cn(
                                      "h-full transition-all",
                                      !barColor && CATEGORY_BAR_CLASS[cat],
                                    )}
                                    style={{
                                      width: `${pct}%`,
                                      ...(barColor
                                        ? { backgroundColor: barColor }
                                        : {}),
                                    }}
                                    title={`${cat}: ${pct.toFixed(1)}% (${count} siswa)`}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Persentase Tiap Kategori Antar Tahun (Matriks) */}
              <Card>
                <CardHeader>
                  <CardTitle>Persentase Tiap Kategori Antar Tahun</CardTitle>
                  <CardDescription>
                    Perbandingan persentase siswa (%) di setiap kategori dari
                    tahun ke tahun.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Kesimpulan</TableHead>
                          {summaries.map((s) => (
                            <TableHead key={s.tahun} className="text-right">
                              {s.tahun}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {UKK_CATEGORIES.map((cat) => (
                          <TableRow key={cat}>
                            <TableCell>
                              <Badge tone={CATEGORY_BADGE_TONE[cat]}>
                                {cat}
                              </Badge>
                            </TableCell>
                            {summaries.map((s) => {
                              const match = categoryProportions.find(
                                (p) =>
                                  p.tahun === s.tahun && p.kesimpulan === cat,
                              );
                              const pct = match?.persen ?? 0;
                              return (
                                <TableCell
                                  key={s.tahun}
                                  className="text-right font-medium tabular-nums"
                                >
                                  {pct.toFixed(1)}%
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Distribusi Nilai */}
            <TabsContent
              value="distribusi"
              className="grid grid-cols-1 gap-6 lg:grid-cols-2"
            >
              <Card>
                <CardHeader>
                  <CardTitle>Sebaran Nilai per Tahun (Box Plot)</CardTitle>
                  <CardDescription>
                    Menampilkan rentang minimum–maksimum, kuartil (Q1–Q3), dan
                    median pada skala 0–100.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3">
                    {boxStats.map((box) => (
                      <div
                        key={box.tahun}
                        className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3.5"
                      >
                        <div className="flex items-center justify-between text-small-strong text-foreground">
                          <span>Tahun {box.tahun}</span>
                          <span className="text-caption text-muted-foreground tabular-nums">
                            Min {box.min.toFixed(1)} · Med{" "}
                            {box.median.toFixed(1)} · Maks {box.max.toFixed(1)}
                          </span>
                        </div>
                        <div className="relative h-6 w-full rounded-full bg-muted">
                          {/* Garis batas 61, 75, 91 */}
                          {[61, 75, 91].map((mark) => (
                            <span
                              key={mark}
                              aria-hidden="true"
                              className="absolute inset-y-0 w-px bg-border"
                              style={{ left: `${mark}%` }}
                            />
                          ))}
                          {/* Whisker min-max */}
                          <div
                            className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-primary-400"
                            style={{
                              left: `${box.min}%`,
                              width: `${Math.max(1, box.max - box.min)}%`,
                            }}
                          />
                          {/* Box Q1-Q3 */}
                          <div
                            className="absolute top-1 bottom-1 rounded-md bg-primary-500/85"
                            style={{
                              left: `${box.q1}%`,
                              width: `${Math.max(2, box.q3 - box.q1)}%`,
                            }}
                            title={`Q1: ${box.q1.toFixed(1)} | Median: ${box.median.toFixed(1)} | Q3: ${box.q3.toFixed(1)}`}
                          />
                          {/* Median marker */}
                          <span
                            className="absolute top-0.5 bottom-0.5 w-0.5 bg-card"
                            style={{ left: `${box.median}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Histogram Rentang Nilai</CardTitle>
                  <CardDescription>
                    Distribusi jumlah siswa pada tiap rentang nilai rubrik UKK.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {SCORE_BINS.map((bin) => {
                    const count = categoryProportions
                      .filter((p) => p.kesimpulan === bin.category)
                      .reduce((acc, p) => acc + p.n, 0);
                    const pct =
                      totalFilteredCount > 0
                        ? (count / totalFilteredCount) * 100
                        : 0;
                    return (
                      <div key={bin.label} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-small">
                          <span className="font-medium text-foreground">
                            {bin.label}
                          </span>
                          <span className="text-caption-strong text-muted-foreground tabular-nums">
                            {count} siswa ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn("h-full rounded-full", bin.tone)}
                            style={{ width: `${Math.max(2, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 3: Paket Soal */}
            <TabsContent
              value="paket"
              className="grid grid-cols-1 gap-6 lg:grid-cols-2"
            >
              {yearsWithPaket.length === 0 ? (
                <div className="lg:col-span-2">
                  <EmptyState
                    icon={LayersIcon}
                    title="Belum ada kolom paket soal"
                    description="Tambahkan kolom 'paket' pada data UKK untuk membandingkan nilai antar paket soal."
                  />
                </div>
              ) : (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle>Rata-rata Nilai per Paket Soal</CardTitle>
                      <CardDescription>
                        Perbandingan rata-rata nilai antar paket soal per tahun.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      {groupedPaketSummary.map((item) => (
                        <div
                          key={item.paket}
                          className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/30 p-3"
                        >
                          <div className="flex items-center justify-between text-small">
                            <span className="font-semibold text-foreground">
                              {item.paket}
                            </span>
                            <span className="text-caption-strong text-muted-foreground tabular-nums">
                              Rata-rata {item.rata2.toFixed(1)} ({item.jumlah}{" "}
                              siswa)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary-500"
                              style={{ width: `${Math.min(100, item.rata2)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Komposisi Kesimpulan per Paket</CardTitle>
                      <CardDescription>
                        Proporsi tingkat kompetensi siswa per paket soal pada
                        tahun terpilih.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5 sm:w-56">
                        <Label>Tahun</Label>
                        <Select
                          value={effectivePaketYear}
                          onValueChange={(val) => {
                            if (val) setSelectedPaketYear(val);
                          }}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue>{effectivePaketYear}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {yearsWithPaket.map((yr) => (
                              <SelectItem key={yr} value={yr}>
                                {yr}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex flex-col gap-3">
                        {Array.from(
                          new Set(
                            paketComposition
                              .filter(
                                (p) => String(p.tahun) === effectivePaketYear,
                              )
                              .map((p) => p.paket),
                          ),
                        )
                          .sort()
                          .map((paket) => {
                            const sub = paketComposition.filter(
                              (p) =>
                                String(p.tahun) === effectivePaketYear &&
                                p.paket === paket,
                            );
                            const paketTotal = sub.reduce(
                              (acc, item) => acc + item.n,
                              0,
                            );
                            return (
                              <div
                                key={paket}
                                className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/30 p-3"
                              >
                                <div className="flex items-center justify-between text-small-strong text-foreground">
                                  <span>{paket}</span>
                                  <span className="text-caption text-muted-foreground">
                                    {paketTotal} siswa
                                  </span>
                                </div>
                                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-muted">
                                  {UKK_CATEGORIES.map((cat) => {
                                    const match = sub.find(
                                      (p) => p.kesimpulan === cat,
                                    );
                                    const pct = match?.persen ?? 0;
                                    if (pct === 0) return null;
                                    const barColor = rubrikColors[cat];
                                    return (
                                      <div
                                        key={cat}
                                        className={cn(
                                          "h-full",
                                          !barColor && CATEGORY_BAR_CLASS[cat],
                                        )}
                                        style={{
                                          width: `${pct}%`,
                                          ...(barColor
                                            ? { backgroundColor: barColor }
                                            : {}),
                                        }}
                                        title={`${cat}: ${pct.toFixed(1)}%`}
                                      />
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </TabsContent>

            {/* Tab 4: Data */}
            <TabsContent value="data" className="flex flex-col gap-6">
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <CardTitle>Tabel Ringkasan per Tahun</CardTitle>
                      <CardDescription>
                        Statistik lengkap nilai UKK per tahun yang dipilih.
                      </CardDescription>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleDownloadSummaryCsv}
                    >
                      <DownloadIcon aria-hidden="true" className="size-4" />
                      Download Ringkasan (CSV)
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tahun</TableHead>
                          <TableHead className="text-right">
                            Jumlah Siswa
                          </TableHead>
                          <TableHead className="text-right">
                            Rata-rata
                          </TableHead>
                          <TableHead className="text-right">Median</TableHead>
                          <TableHead className="text-right">Min</TableHead>
                          <TableHead className="text-right">Maks</TableHead>
                          <TableHead className="text-right">
                            % Kompeten+
                          </TableHead>
                          <TableHead className="text-right">
                            % Belum Kompeten
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedSummaries.map((s) => (
                          <TableRow key={s.tahun}>
                            <TableCell className="font-semibold tabular-nums">
                              {s.tahun}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {s.jumlah}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {s.rata2.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {s.median.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {s.minimum.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {s.maksimum.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {s.pct_kompeten.toFixed(1)}%
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {s.pct_belum.toFixed(1)}%
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <TablePaginationBar
                    page={currentSummaryPage}
                    totalPages={summaryTotalPages}
                    totalItems={summaries.length}
                    onPageChange={setSummaryPage}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Data Siswa Gabungan (Setelah Filter)</CardTitle>
                  <CardDescription>
                    Menampilkan {searchedStudents.length} dari{" "}
                    {filteredStudents.length} baris data siswa.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <SearchInput
                    value={tableQuery}
                    onChange={(e) => {
                      setTableQuery(e.target.value);
                      setStudentPage(1);
                    }}
                    placeholder="Cari nama siswa, tahun, paket, sumber, atau kesimpulan…"
                    aria-label="Cari data siswa UKK"
                    className="sm:max-w-sm"
                  />

                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nama Siswa</TableHead>
                          <TableHead className="text-right">Tahun</TableHead>
                          <TableHead>Paket Soal</TableHead>
                          <TableHead>Sumber</TableHead>
                          <TableHead className="text-right">Nilai</TableHead>
                          <TableHead>Kesimpulan</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedStudents.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={6}
                              className="py-8 text-center text-body text-muted-foreground"
                            >
                              Tidak ada data siswa yang cocok dengan pencarian
                              &ldquo;{tableQuery.trim()}&rdquo;.
                            </TableCell>
                          </TableRow>
                        ) : (
                          paginatedStudents.map((row, idx) => (
                            <TableRow
                              key={`${row.tahun}-${row.nama ?? "siswa"}-${idx}`}
                            >
                              <TableCell className="font-medium">
                                {row.nama ?? "-"}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {row.tahun}
                              </TableCell>
                              <TableCell>{row.paket ?? "-"}</TableCell>
                              <TableCell className="text-muted-foreground">
                                {row.sumber ?? "-"}
                              </TableCell>
                              <TableCell className="text-right font-semibold tabular-nums">
                                {row.nilai.toFixed(1)}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  tone={CATEGORY_BADGE_TONE[row.kesimpulan]}
                                >
                                  {row.kesimpulan}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                  <TablePaginationBar
                    page={currentStudentPage}
                    totalPages={studentTotalPages}
                    totalItems={searchedStudents.length}
                    onPageChange={setStudentPage}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
