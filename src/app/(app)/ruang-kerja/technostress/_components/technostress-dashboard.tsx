"use client";

import * as React from "react";
import {
  BarChart3Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleXIcon,
  ClipboardListIcon,
  DatabaseIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  FrownIcon,
  HistoryIcon,
  LineChartIcon,
  MehIcon,
  RefreshCwIcon,
  ScatterChartIcon,
  ShieldCheckIcon,
  SmileIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
  UsersIcon,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";

import { CorrelationScatterPlot } from "./correlation-scatter-plot";
import { LikertFluctuationLineChart } from "./likert-fluctuation-line-chart";
import { LikertScatterPlot } from "./likert-scatter-plot";
import { QuestionDistributionRecap } from "./question-distribution-recap";
import { StressCategoryStudentList } from "./stress-category-student-list";
import { StudentStressScoreChart } from "./student-stress-score-chart";
import { TablePaginationBar } from "./table-pagination-bar";
import { TopPhrasesChart } from "./top-phrases-chart";
import { WordCloudImageCard } from "./wordcloud-image-card";
import {
  analyzeTechnostressFile,
  deleteTechnostressUpload,
  fetchTechnostressSample,
  fetchTechnostressUploadDetail,
  fetchTechnostressUploads,
  type NgramMode,
  type QuestionStat,
  type ScatterAggregatedPoint,
  type StressCategory,
  type TechnostressAnalyzeResponse,
  type TechnostressStudent,
  type TechnostressUploadItem,
} from "./technostress-data";

type InputSource = "upload" | "sample" | "history";
type SortOrder = "desc" | "asc";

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
  bigram: "Frasa 2 Kata Saja",
  unigram: "Kata Tunggal Saja",
};

const SORT_LABELS: Record<SortOrder, string> = {
  desc: "Skor Tertinggi ke Terendah",
  asc: "Skor Terendah ke Tertinggi",
};

const MAX_WORDS_OPTIONS = ["20", "40", "60", "80", "100", "120"] as const;
const TABLE_PAGE_SIZE = 10;

const StopwordsInput = React.memo(function StopwordsInput({
  initialValue,
  onDebouncedChange,
}: {
  initialValue: string;
  onDebouncedChange: (value: string) => void;
}) {
  const [draft, setDraft] = React.useState(initialValue);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDraft(next);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      onDebouncedChange(next);
    }, 500);
  };

  return (
    <Input
      id="technostress-stopwords"
      className="bg-card"
      placeholder="contoh: aplikasi, sistem, belajar"
      value={draft}
      onChange={handleChange}
    />
  );
});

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
  const [source, setSource] = React.useState<InputSource>("upload");
  const [isLoading, setIsLoading] = React.useState(false);
  const [isUpdatingWordcloud, setIsUpdatingWordcloud] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [activeUploadId, setActiveUploadId] = React.useState<number | null>(
    null,
  );
  const [uploads, setUploads] = React.useState<TechnostressUploadItem[]>([]);
  const [isLoadingUploads, setIsLoadingUploads] = React.useState(false);
  const [pendingDeleteUpload, setPendingDeleteUpload] =
    React.useState<TechnostressUploadItem | null>(null);
  const [isDeletingUpload, setIsDeletingUpload] = React.useState(false);
  const [uploadsPage, setUploadsPage] = React.useState(1);
  const [analysis, setAnalysis] =
    React.useState<TechnostressAnalyzeResponse | null>(null);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [sourceNotice, setSourceNotice] = React.useState<string>("");

  // Extraction & chart controls
  const [ngramMode, setNgramMode] = React.useState<NgramMode>("both");
  const [maxWords, setMaxWords] = React.useState<number>(60);
  const [customStopwords, setCustomStopwords] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("desc");
  const [selectedCategories, setSelectedCategories] = React.useState<
    StressCategory[]
  >(["Tinggi", "Sedang", "Rendah"]);
  const [fluctuationShowAverage, setFluctuationShowAverage] =
    React.useState(true);
  const [fluctuationStudentIds, setFluctuationStudentIds] = React.useState<
    string[]
  >([]);
  const [showRawTable, setShowRawTable] = React.useState(false);
  const [tableQuery, setTableQuery] = React.useState("");
  const [tablePage, setTablePage] = React.useState(1);

  const skipParamEffectRef = React.useRef(false);

  const loadUploadsList = React.useCallback(async () => {
    setIsLoadingUploads(true);
    try {
      const res = await fetchTechnostressUploads();
      setUploads(res.uploads ?? []);
    } catch {
      // Abaikan diam-diam saat daftar gagal; user bisa klik Segarkan.
    } finally {
      setIsLoadingUploads(false);
    }
  }, []);

  const runFileAnalyze = React.useCallback(
    async (
      file: File,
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
        const result = await analyzeTechnostressFile(
          {
            file,
            ngram_mode: options?.ngram ?? ngramMode,
            cloud_theme: "white",
            max_words: options?.limit ?? maxWords,
            custom_stopwords: options?.stopwords ?? customStopwords,
          },
          options?.signal,
        );
        setAnalysis(result);
        setActiveUploadId(result.upload_id ?? null);
        setSourceNotice(
          `File "${file.name}" berhasil dianalisis dan disimpan ke riwayat.`,
        );
        void loadUploadsList();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setParseError(
          err instanceof Error
            ? err.message
            : "Gagal menganalisis file survei ke layanan analitik.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [ngramMode, maxWords, customStopwords, loadUploadsList],
  );

  const runOpenUpload = React.useCallback(
    async (
      uploadId: number,
      filenameLabel: string,
      options?: {
        ngram?: NgramMode;
        limit?: number;
        signal?: AbortSignal;
      },
    ) => {
      setIsLoading(true);
      setParseError(null);
      try {
        const result = await fetchTechnostressUploadDetail(
          uploadId,
          {
            ngram_mode: options?.ngram ?? ngramMode,
            cloud_theme: "white",
            max_words: options?.limit ?? maxWords,
          },
          options?.signal,
        );
        setAnalysis(result);
        setActiveUploadId(uploadId);
        setSelectedFile(null);
        setSourceNotice(`Menampilkan riwayat tersimpan "${filenameLabel}".`);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setParseError(
          err instanceof Error
            ? err.message
            : "Gagal memuat detail riwayat upload Technostress.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [ngramMode, maxWords],
  );

  // Re-run analysis when extraction settings change while file or upload history is active.
  React.useEffect(() => {
    if (skipParamEffectRef.current) {
      skipParamEffectRef.current = false;
      return;
    }
    if (!selectedFile && activeUploadId === null) return;

    const controller = new AbortController();
    const requestPromise = selectedFile
      ? analyzeTechnostressFile(
          {
            file: selectedFile,
            ngram_mode: ngramMode,
            cloud_theme: "white",
            max_words: maxWords,
            custom_stopwords: customStopwords,
          },
          controller.signal,
        )
      : activeUploadId !== null
        ? fetchTechnostressUploadDetail(
            activeUploadId,
            {
              ngram_mode: ngramMode,
              cloud_theme: "white",
              max_words: maxWords,
            },
            controller.signal,
          )
        : null;

    if (!requestPromise) return;

    requestPromise
      .then((result) => {
        setAnalysis(result);
        setParseError(null);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setParseError(
          err instanceof Error
            ? err.message
            : "Gagal memperbarui hasil analisis Technostress.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsUpdatingWordcloud(false);
        }
      });

    return () => controller.abort();
    // Hanya picu ulang saat parameter ekstraksi berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ngramMode, maxWords, customStopwords]);

  const handleStopwordsCommit = React.useCallback((next: string) => {
    setCustomStopwords((prev) => {
      if (prev === next) return prev;
      setIsUpdatingWordcloud(true);
      return next;
    });
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    skipParamEffectRef.current = true;
    setSelectedFile(file);
    void runFileAnalyze(file);
  };

  const escapeCsvCell = (value: unknown): string => {
    const str = value === null || value === undefined ? "" : String(value);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const buildSampleCsvFile = (sample: TechnostressAnalyzeResponse): File => {
    const questions =
      sample.summary.likert_questions_found &&
      sample.summary.likert_questions_found.length > 0
        ? sample.summary.likert_questions_found
        : Array.from(
            new Set(
              sample.students.flatMap((s) =>
                Object.keys(s.likert_answers ?? {}),
              ),
            ),
          );

    const headers = [
      "id",
      "name",
      "post_date",
      "kalkulasi",
      "kategori",
      ...questions.map((q) => `[Q][Likert] ${q}`),
      "[Q][Essay] Gabungan Esai",
    ];

    const rows = sample.students.map((s) => [
      s.id,
      s.name,
      s.post_date ?? "",
      s.kalkulasi ?? "",
      s.kategori ?? "",
      ...questions.map((q) => s.likert_answers?.[q] ?? ""),
      s.essay_text ?? "",
    ]);

    const csv = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((row) => row.map(escapeCsvCell).join(",")),
    ].join("\n");

    return new File([`\uFEFF${csv}`], "sample_technostress.csv", {
      type: "text/csv;charset=utf-8",
    });
  };

  const handleLoadSample = async () => {
    setIsLoading(true);
    setParseError(null);
    setSelectedFile(null);
    setActiveUploadId(null);
    try {
      const sample = await fetchTechnostressSample();
      const sampleFile = buildSampleCsvFile(sample);
      skipParamEffectRef.current = true;
      setSelectedFile(sampleFile);
      await runFileAnalyze(sampleFile);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil dan menganalisis data contoh Technostress.",
      );
      setIsLoading(false);
    }
  };

  const handleClearData = () => {
    setIsLoading(false);
    setParseError(null);
    setSelectedFile(null);
    setActiveUploadId(null);
    setAnalysis(null);
    setSourceNotice("");
    setTableQuery("");
    setTablePage(1);
  };

  const handleConfirmDeleteUpload = async () => {
    if (!pendingDeleteUpload) return;
    const target = pendingDeleteUpload;
    setIsDeletingUpload(true);
    setParseError(null);
    try {
      await deleteTechnostressUpload(target.id);
      setUploads((prev) => prev.filter((item) => item.id !== target.id));
      if (activeUploadId === target.id) {
        setActiveUploadId(null);
        setAnalysis(null);
        setSourceNotice("");
      }
      setPendingDeleteUpload(null);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : "Gagal menghapus riwayat upload Technostress.",
      );
      setPendingDeleteUpload(null);
    } finally {
      setIsDeletingUpload(false);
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
  const canRenderScatter = summary?.can_render_scatter ?? false;
  const canRenderWordcloud = summary?.can_render_wordcloud ?? false;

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

  const uploadsTotalPages = Math.max(
    1,
    Math.ceil(uploads.length / TABLE_PAGE_SIZE),
  );
  const currentUploadsPage = Math.min(uploadsPage, uploadsTotalPages);
  const paginatedUploads = React.useMemo(
    () =>
      uploads.slice(
        (currentUploadsPage - 1) * TABLE_PAGE_SIZE,
        currentUploadsPage * TABLE_PAGE_SIZE,
      ),
    [uploads, currentUploadsPage],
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

  const displayedQuestions = React.useMemo(
    () => analysis?.question_analysis?.questions ?? [],
    [analysis?.question_analysis?.questions],
  );

  const scatterAggregated = React.useMemo(
    () => analysis?.question_analysis?.scatter_aggregated ?? [],
    [analysis?.question_analysis?.scatter_aggregated],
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
        description="Dashboard visualisasi tingkat stres teknologi, scatter plot pertanyaan Likert, dan word cloud esai siswa."
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/technostress/template"
              download="template_technostress.xlsx"
              className={buttonVariants({ variant: "secondary" })}
            >
              <DownloadIcon aria-hidden="true" className="size-4" />
              Unduh Template (.xlsx)
            </a>
            <Button
              variant="secondary"
              onClick={handleClearData}
              disabled={isLoading || (!analysis && !parseError)}
            >
              <Trash2Icon aria-hidden="true" className="size-4" />
              Kosongkan
            </Button>
          </div>
        }
      />

      {/* Panel Sumber Data */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DatabaseIcon
              aria-hidden="true"
              className="size-4 text-primary-500"
            />
            <CardTitle>Sumber Data Survei</CardTitle>
          </div>
          <CardDescription>
            Unggah file survei CSV/Excel sesuai template, muat data contoh, atau
            buka riwayat upload tersimpan.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Tabs
            value={source}
            onValueChange={(val) => {
              const next = val as InputSource;
              setSource(next);
              setParseError(null);
              if (next === "history" && uploads.length === 0) {
                void loadUploadsList();
              }
            }}
          >
            <TabsList variant="line" className="flex-wrap overflow-visible">
              <TabsTrigger value="upload">
                <UploadIcon aria-hidden="true" className="size-4" />
                Upload File
              </TabsTrigger>
              <TabsTrigger value="sample">
                <FileSpreadsheetIcon aria-hidden="true" className="size-4" />
                Data Contoh
              </TabsTrigger>
              <TabsTrigger value="history">
                <HistoryIcon aria-hidden="true" className="size-4" />
                Riwayat Upload
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="pt-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="technostress-survey-file">
                    File Survei (.CSV, .XLSX, .XLS)
                  </Label>
                  <Input
                    id="technostress-survey-file"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileChange}
                    disabled={isLoading}
                  />
                  <p className="text-caption text-muted-foreground">
                    Gunakan header kolom <code>[Q][Likert]</code> dan{" "}
                    <code>[Q][Essay]</code> sesuai template Excel.
                  </p>
                </div>
                {selectedFile && (
                  <Button
                    type="button"
                    onClick={() => void runFileAnalyze(selectedFile)}
                    disabled={isLoading}
                  >
                    <UploadIcon aria-hidden="true" className="size-4" />
                    Analisis Ulang
                  </Button>
                )}
              </div>
            </TabsContent>

            <TabsContent value="sample" className="pt-3">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-small text-muted-foreground">
                  Muat dataset contoh (25 siswa) langsung dari backend Python
                  untuk melihat seluruh visualisasi tanpa mengunggah file.
                </p>
                <Button
                  type="button"
                  onClick={() => void handleLoadSample()}
                  disabled={isLoading}
                >
                  <FileSpreadsheetIcon aria-hidden="true" className="size-4" />
                  Muat Data Contoh
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="history" className="pt-3">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-small text-muted-foreground">
                    Riwayat file survei yang sudah tersimpan di database.
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void loadUploadsList()}
                    disabled={isLoadingUploads}
                  >
                    <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                    Segarkan
                  </Button>
                </div>

                {uploads.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-small text-muted-foreground">
                    {isLoadingUploads
                      ? "Memuat daftar riwayat upload…"
                      : "Belum ada riwayat upload tersimpan."}
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {paginatedUploads.map((item) => (
                        <div
                          key={item.id}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3",
                            activeUploadId === item.id &&
                              "border-primary-500 bg-primary-50/40",
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-small-strong text-foreground">
                              {item.filename}
                            </p>
                            <p className="text-caption text-muted-foreground">
                              {item.total_records} siswa ·{" "}
                              {new Date(item.created_at).toLocaleString(
                                "id-ID",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                              {/* {item.uploaded_by
                                ? ` · ${item.uploaded_by.name}`
                                : ""} */}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isLoading || isDeletingUpload}
                              onClick={() =>
                                void runOpenUpload(item.id, item.filename)
                              }
                            >
                              Buka
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isLoading || isDeletingUpload}
                              onClick={() => setPendingDeleteUpload(item)}
                              aria-label={`Hapus ${item.filename}`}
                              className="border-danger-300 text-danger-600 hover:bg-danger-50 hover:text-danger-700"
                            >
                              <Trash2Icon
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <TablePaginationBar
                      page={currentUploadsPage}
                      totalPages={uploadsTotalPages}
                      totalItems={uploads.length}
                      pageSize={TABLE_PAGE_SIZE}
                      itemLabel="riwayat"
                      onPageChange={setUploadsPage}
                    />
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <AlertDialog
        open={pendingDeleteUpload !== null}
        onOpenChange={(open) => {
          if (!open && !isDeletingUpload) {
            setPendingDeleteUpload(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Riwayat Upload?</AlertDialogTitle>
            <AlertDialogDescription>
              Riwayat &ldquo;{pendingDeleteUpload?.filename ?? ""}&rdquo; akan
              dihapus permanen dari server dan tidak dapat dikembalikan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingUpload}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              variant="danger"
              disabled={isDeletingUpload}
              onClick={() => void handleConfirmDeleteUpload()}
            >
              {isDeletingUpload ? "Menghapus…" : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
              <Button onClick={() => void handleLoadSample()}>
                <FileSpreadsheetIcon aria-hidden="true" className="size-4" />
                Muat Data Contoh
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : !analysis ? (
        <EmptyState
          icon={DatabaseIcon}
          title="Belum ada data technostress"
          description="Unggah file survei CSV/Excel, muat data contoh, atau pilih riwayat upload tersimpan untuk mulai menganalisis technostress siswa."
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
            <div className="flex flex-col gap-1">
              <span>{sourceNotice}</span>
              {(summary?.average_score !== null || summary?.scale_note) && (
                <span className="text-caption opacity-85">
                  {summary?.average_score !== null &&
                  summary?.average_score !== undefined
                    ? `Rata-rata indeks stres: ${summary.average_score.toFixed(2)} (${summary.kalkulasi_mode ?? "-"})`
                    : ""}
                  {summary?.scale_note ? ` · ${summary.scale_note}` : ""}
                </span>
              )}
            </div>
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
                  1. Visualisasi Grafik &amp; Analisis Likert Technostress Siswa
                </CardTitle>
              </div>
              <CardDescription>
                Sebaran tingkat stres siswa berdasarkan nilai kalkulasi
                kuesioner numerik (skala 1.00–5.00), kategori, serta pemetaan
                jawaban per pertanyaan Likert.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              {canRenderChart && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    icon={UsersIcon}
                    label="Total Responden"
                    value={total}
                    delta={
                      summary?.average_score !== null &&
                      summary?.average_score !== undefined
                        ? `Rata-rata ${summary.average_score.toFixed(2)}`
                        : "Siswa terdaftar"
                    }
                    tone="primary"
                  />
                  <StatCard
                    icon={FrownIcon}
                    label="Stres Tinggi"
                    value={highCount}
                    delta={`${pct(highCount)} · Skala 4–5`}
                    tone="warning"
                  />
                  <StatCard
                    icon={MehIcon}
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
              )}

              <Tabs defaultValue="stress-level" className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 border-b border-border pb-1 sm:flex-row sm:items-center sm:justify-between">
                  <TabsList
                    variant="line"
                    className="flex-wrap overflow-visible border-b-0"
                  >
                    <TabsTrigger value="stress-level">
                      <BarChart3Icon aria-hidden="true" className="size-4" />
                      Grafik Skor Stres
                    </TabsTrigger>
                    <TabsTrigger value="scatter">
                      <ScatterChartIcon aria-hidden="true" className="size-4" />
                      Scatter Plot Likert
                    </TabsTrigger>
                    <TabsTrigger value="fluctuation">
                      <LineChartIcon aria-hidden="true" className="size-4" />
                      Fluktuasi Nilai Likert
                    </TabsTrigger>
                    <TabsTrigger value="recap">
                      <ClipboardListIcon
                        aria-hidden="true"
                        className="size-4"
                      />
                      Rekap Pertanyaan
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent
                  value="stress-level"
                  className="flex flex-col gap-6 pt-2"
                >
                  {!canRenderChart ? (
                    <Alert
                      tone="warning"
                      title="Visualisasi grafik tidak tersedia"
                    >
                      Data kalkulasi numerik tidak ditemukan pada file survei.
                    </Alert>
                  ) : (
                    <>
                      <div className="flex flex-col gap-4 rounded-xl border border-border bg-muted/40 p-4 md:flex-row md:items-end md:justify-between">
                        <div className="flex flex-col gap-1.5">
                          <Label>Filter Kategori di Grafik</Label>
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
                          <Select
                            value={sortOrder}
                            onValueChange={(val) => {
                              if (val) setSortOrder(val as SortOrder);
                            }}
                          >
                            <SelectTrigger className="w-full bg-card">
                              <SelectValue>
                                {SORT_LABELS[sortOrder]}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="desc">
                                {SORT_LABELS.desc}
                              </SelectItem>
                              <SelectItem value="asc">
                                {SORT_LABELS.asc}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <StudentStressScoreChart
                        students={filteredAndSorted}
                        axisLabel="Skor Kalkulasi Stres (0.00 – 5.00)"
                        emptyTitle="Tidak ada siswa pada filter kategori"
                        emptyDescription="Pilih minimal satu kategori stres di atas untuk menampilkan grafik skor."
                      />

                      <StressCategoryStudentList
                        highStudents={highStudents}
                        medStudents={medStudents}
                        lowStudents={lowStudents}
                        title="Daftar Siswa Berdasarkan Kategori Interpretasi Pembulatan"
                      />
                    </>
                  )}
                </TabsContent>

                {(["scatter", "fluctuation", "recap"] as const).map(
                  (tabKey) => (
                    <TabsContent
                      key={tabKey}
                      value={tabKey}
                      className="flex flex-col gap-5 pt-2"
                    >
                      {!canRenderScatter || displayedQuestions.length === 0 ? (
                        <Alert
                          tone="info"
                          title="Pertanyaan Likert belum tersedia"
                        >
                          Data tidak memuat kolom pertanyaan skala 1–5 (
                          <code>[Q][Likert]</code>).
                        </Alert>
                      ) : (
                        <>
                          <p className="text-small text-muted-foreground">
                            Pemetaan sebaran jawaban siswa per pertanyaan (skala
                            1 = paling jelek/kurang, 5 = paling bagus).
                          </p>

                          {tabKey === "scatter" && (
                            <LikertScatterPlot
                              questions={displayedQuestions}
                              scatterPoints={scatterAggregated}
                              questionColumnLabel="Pertanyaan"
                              scaleLabelPrefix="Skala"
                              averageLabel="Rata-rata"
                              studentCountUnit="siswa"
                              selectedListLabel="Daftar siswa"
                              helperText="Klik atau arahkan kursor ke titik jumlah siswa untuk melihat persentase dan daftar nama siswa per skala (1 = paling jelek/kurang, 5 = paling bagus)."
                            />
                          )}

                          {tabKey === "fluctuation" && (
                            <LikertFluctuationLineChart
                              students={students}
                              questions={displayedQuestions}
                              title="Diagram Garis Fluktuasi Nilai Likert Antar Pertanyaan"
                              description="Memantau naik-turunnya nilai Likert (1–5) pada setiap soal dari tiap siswa dibandingkan dengan rata-rata kelas."
                              yAxisLabel="Nilai Likert"
                              averageSeriesLabel="Rata-rata Kelas"
                              helperText="Arahkan kursor ke titik pada garis untuk melihat detail soal dan nilai."
                              showAverage={fluctuationShowAverage}
                              onShowAverageChange={setFluctuationShowAverage}
                              selectedStudentIds={fluctuationStudentIds}
                              onSelectedStudentIdsChange={
                                setFluctuationStudentIds
                              }
                              className="border-t-0 pt-0"
                            />
                          )}

                          {tabKey === "recap" && (
                            <QuestionDistributionRecap
                              questions={displayedQuestions}
                              scatterPoints={scatterAggregated}
                              title="Rekap Distribusi Nilai & Nama Siswa per Pertanyaan"
                              averageLabel="Rata-rata"
                              scaleLabelPrefix="Skala"
                              studentCountUnit="siswa"
                              className="border-t-0 pt-0"
                            />
                          )}
                        </>
                      )}
                    </TabsContent>
                  ),
                )}
              </Tabs>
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
                  2. Visualisasi Word Cloud Komparatif &amp; Top Frasa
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
                  Kolom teks esai (<code>[Q][Essay]</code>) tidak ditemukan pada
                  data survei.
                </Alert>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/40 p-4 md:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                      <Label>Tampilan Kata &amp; Frasa</Label>
                      <Select
                        value={ngramMode}
                        onValueChange={(val) => {
                          if (val) {
                            setIsUpdatingWordcloud(true);
                            setNgramMode(val as NgramMode);
                          }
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
                          if (val) {
                            setIsUpdatingWordcloud(true);
                            setMaxWords(Number(val));
                          }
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
                      <StopwordsInput
                        initialValue={customStopwords}
                        onDebouncedChange={handleStopwordsCommit}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <WordCloudImageCard
                      title="Kelompok Technostress Tinggi (Keluhan & Kendala Utama)"
                      src={wordclouds.Tinggi}
                      isLoading={isUpdatingWordcloud}
                      headerClass="border-danger-500 bg-danger-50"
                      titleClass="text-danger-700"
                      badgeTone="danger"
                      badgeLabel={`${highCount} siswa`}
                    />
                    <WordCloudImageCard
                      title="Kelompok Technostress Sedang (Adaptasi & Kendala Ringan)"
                      src={wordclouds.Sedang}
                      isLoading={isUpdatingWordcloud}
                      headerClass="border-primary-500 bg-primary-50"
                      titleClass="text-primary-700"
                      badgeTone="primary"
                      badgeLabel={`${medCount} siswa`}
                    />
                    <WordCloudImageCard
                      title="Kelompok Technostress Rendah (Kepuasan & Kemudahan)"
                      src={wordclouds.Rendah}
                      isLoading={isUpdatingWordcloud}
                      headerClass="border-success-500 bg-success-50"
                      titleClass="text-success-700"
                      badgeTone="success"
                      badgeLabel={`${lowCount} siswa`}
                    />
                    <WordCloudImageCard
                      title="Semua Responden (Gabungan Kata Kunci)"
                      src={wordclouds.Semua}
                      isLoading={isUpdatingWordcloud}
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

          {/* Bagian 4: Inspeksi Data Lengkap (Collapsible) */}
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
                              {row.kalkulasi !== null &&
                              row.kalkulasi !== undefined
                                ? row.kalkulasi.toFixed(2)
                                : "-"}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {row.rounded_scale ?? "-"}
                            </TableCell>
                            <TableCell>
                              {row.kategori &&
                              row.kategori in CATEGORY_BADGE_TONE ? (
                                <Badge tone={CATEGORY_BADGE_TONE[row.kategori]}>
                                  {row.kategori}
                                </Badge>
                              ) : (
                                (row.kategori ?? "-")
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
                  pageSize={TABLE_PAGE_SIZE}
                  itemLabel="responden"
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
