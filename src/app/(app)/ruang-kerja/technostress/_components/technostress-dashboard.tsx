"use client";

import * as React from "react";
import {
  CircleXIcon,
  DatabaseIcon,
  DownloadIcon,
  ShieldCheckIcon,
  Trash2Icon,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonStatGrid,
  SkeletonTable,
} from "@/components/ui/skeleton-patterns";
import { cn } from "@/lib/utils";

import {
  analyzeTechnostressFile,
  deleteTechnostressUpload,
  fetchTechnostressUploadDetail,
  fetchTechnostressUploads,
  type NgramMode,
  type StressCategory,
  type TechnostressAnalyzeResponse,
  type TechnostressUploadItem,
} from "./technostress-data";
import {
  TechnostressOverviewSection,
  type TechnostressSortOrder,
} from "./technostress-overview-section";
import { TechnostressRespondentTable } from "./technostress-respondent-table";
import { TechnostressSourcePanel } from "./technostress-source-panel";
import { TechnostressWordcloudSection } from "./technostress-wordcloud-section";

type InputSource = "upload" | "history";

const TABLE_PAGE_SIZE = 10;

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
  const [sortOrder, setSortOrder] =
    React.useState<TechnostressSortOrder>("desc");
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
      <TechnostressSourcePanel
        source={source}
        onSourceChange={(next) => {
          setSource(next);
          setParseError(null);
          if (next === "history" && uploads.length === 0) {
            void loadUploadsList();
          }
        }}
        isLoading={isLoading}
        selectedFile={selectedFile}
        onFileChange={handleFileChange}
        onReanalyzeFile={(file) => void runFileAnalyze(file)}
        uploadsCount={uploads.length}
        paginatedUploads={paginatedUploads}
        isLoadingUploads={isLoadingUploads}
        onRefreshUploads={() => void loadUploadsList()}
        activeUploadId={activeUploadId}
        onOpenUpload={(id, filename) => void runOpenUpload(id, filename)}
        pendingDeleteUpload={pendingDeleteUpload}
        onPendingDeleteUploadChange={setPendingDeleteUpload}
        isDeletingUpload={isDeletingUpload}
        onConfirmDeleteUpload={() => void handleConfirmDeleteUpload()}
        uploadsPage={currentUploadsPage}
        uploadsTotalPages={uploadsTotalPages}
        pageSize={TABLE_PAGE_SIZE}
        onUploadsPageChange={setUploadsPage}
      />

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
            </div>
          </CardContent>
        </Card>
      ) : !analysis ? (
        <EmptyState
          icon={DatabaseIcon}
          title="Belum ada data technostress"
          description="Unggah file survei CSV/Excel atau pilih riwayat upload tersimpan untuk mulai menganalisis technostress siswa."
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
          <TechnostressOverviewSection
            canRenderChart={canRenderChart}
            canRenderScatter={canRenderScatter}
            summary={summary}
            total={total}
            highCount={highCount}
            medCount={medCount}
            lowCount={lowCount}
            formatPct={pct}
            selectedCategories={selectedCategories}
            onSelectedCategoriesChange={setSelectedCategories}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
            filteredAndSorted={filteredAndSorted}
            highStudents={highStudents}
            medStudents={medStudents}
            lowStudents={lowStudents}
            students={students}
            displayedQuestions={displayedQuestions}
            scatterAggregated={scatterAggregated}
            fluctuationShowAverage={fluctuationShowAverage}
            onFluctuationShowAverageChange={setFluctuationShowAverage}
            fluctuationStudentIds={fluctuationStudentIds}
            onFluctuationStudentIdsChange={setFluctuationStudentIds}
          />

          {/* Bagian 2: Visualisasi Word Cloud Komparatif & Top Frasa */}
          <TechnostressWordcloudSection
            canRenderWordcloud={canRenderWordcloud}
            ngramMode={ngramMode}
            onNgramModeChange={(mode) => {
              setIsUpdatingWordcloud(true);
              setNgramMode(mode);
            }}
            maxWords={maxWords}
            onMaxWordsChange={(limit) => {
              setIsUpdatingWordcloud(true);
              setMaxWords(limit);
            }}
            customStopwords={customStopwords}
            onStopwordsCommit={handleStopwordsCommit}
            isUpdatingWordcloud={isUpdatingWordcloud}
            wordclouds={wordclouds}
            total={total}
            highCount={highCount}
            medCount={medCount}
            lowCount={lowCount}
            highNgrams={highNgrams}
            mediumNgrams={mediumNgrams}
            lowNgrams={lowNgrams}
          />

          {/* Bagian 4: Inspeksi Data Lengkap (Collapsible) */}
          <TechnostressRespondentTable
            totalStudents={students.length}
            searchedCount={searchedStudents.length}
            paginatedStudents={paginatedStudents}
            showRawTable={showRawTable}
            onToggleRawTable={() => setShowRawTable((prev) => !prev)}
            tableQuery={tableQuery}
            onTableQueryChange={(query) => {
              setTableQuery(query);
              setTablePage(1);
            }}
            page={currentTablePage}
            totalPages={tableTotalPages}
            pageSize={TABLE_PAGE_SIZE}
            onPageChange={setTablePage}
          />
        </>
      )}
    </div>
  );
}
