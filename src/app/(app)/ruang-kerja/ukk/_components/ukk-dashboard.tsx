"use client";

import * as React from "react";
import {
  BarChart3Icon,
  CalendarIcon,
  CircleXIcon,
  GraduationCapIcon,
  LayersIcon,
  LineChartIcon,
  TableIcon,
  Trash2Icon,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonStatGrid,
  SkeletonTable,
} from "@/components/ui/skeleton-patterns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { TABLE_PAGE_SIZE } from "./table-pagination-bar";
import {
  analyzeUkkJson,
  deleteUkkUpload,
  fetchUkkUploadDetail,
  fetchUkkUploads,
  uploadUkkFiles,
  type UkkAnalyzeResponse,
  type UkkUploadItem,
} from "./ukk-data";
import { UkkDistributionTab } from "./ukk-distribution-tab";
import { UkkPaketTab } from "./ukk-paket-tab";
import { UkkSourcePanel, type UploadedFileConfig } from "./ukk-source-panel";
import { UkkStudentTableCard } from "./ukk-student-table-card";
import { UkkSummaryTableTab } from "./ukk-summary-table-tab";
import { UkkTrendTab } from "./ukk-trend-tab";
import { UkkYearSummaryCards } from "./ukk-year-summary-cards";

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
  const [inputSource, setInputSource] = React.useState<"upload" | "history">(
    "upload",
  );
  const [uploads, setUploads] = React.useState<UkkUploadItem[]>([]);
  const [isLoadingUploads, setIsLoadingUploads] = React.useState(false);
  const [activeUploadId, setActiveUploadId] = React.useState<number | null>(
    null,
  );
  const [pendingDeleteUpload, setPendingDeleteUpload] =
    React.useState<UkkUploadItem | null>(null);
  const [isDeletingUpload, setIsDeletingUpload] = React.useState(false);
  const [uploadsPage, setUploadsPage] = React.useState(1);
  const [sourceNotice, setSourceNotice] = React.useState("");
  const [selectedYears, setSelectedYears] = React.useState<string[]>([]);
  const [activeTab, setActiveTab] = React.useState("tren");
  const [selectedPaketYear, setSelectedPaketYear] = React.useState<string>("");
  const [tableQuery, setTableQuery] = React.useState("");
  const [summaryPage, setSummaryPage] = React.useState(1);
  const [studentPage, setStudentPage] = React.useState(1);

  const loadUploadsList = React.useCallback(async () => {
    setIsLoadingUploads(true);
    try {
      const res = await fetchUkkUploads();
      setUploads(res.uploads);
    } catch {
      // Abaikan jika gagal memuat riwayat saat inisialisasi/refresh diam-diam.
    } finally {
      setIsLoadingUploads(false);
    }
  }, []);

  const applyResponse = React.useCallback(
    (res: UkkAnalyzeResponse, customNotice?: string) => {
      setAnalysis(res);
      setSelectedYears(res.years.map(String));
      setActiveUploadId(res.upload_id ?? null);
      setErrorMessage(null);
      if (customNotice) {
        setSourceNotice(customNotice);
      } else if (res.upload_id) {
        setSourceNotice(
          `Analisis berhasil disimpan ke database (Upload ID #${res.upload_id} · ${res.total_records} siswa).`,
        );
        void loadUploadsList();
      } else {
        setSourceNotice("");
      }
    },
    [loadUploadsList],
  );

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
    setActiveUploadId(null);
    setSourceNotice("");
    setErrorMessage(null);
    setTableQuery("");
  };

  const handleOpenUpload = async (uploadId: number, filenameLabel: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchUkkUploadDetail(uploadId);
      applyResponse(
        res,
        `Menampilkan riwayat tersimpan "${filenameLabel}" (Upload ID #${uploadId}).`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Gagal memuat detail riwayat upload UKK.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmDeleteUpload = async () => {
    if (!pendingDeleteUpload) return;
    const target = pendingDeleteUpload;
    setIsDeletingUpload(true);
    setErrorMessage(null);
    try {
      await deleteUkkUpload(target.id);
      setUploads((prev) => prev.filter((item) => item.id !== target.id));
      if (activeUploadId === target.id) {
        setActiveUploadId(null);
        setAnalysis(null);
        setSourceNotice("");
      }
      setPendingDeleteUpload(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Gagal menghapus riwayat upload UKK.",
      );
      setPendingDeleteUpload(null);
    } finally {
      setIsDeletingUpload(false);
    }
  };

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
        title="Ujian Kompetensi Keahlian (UKK)"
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
      <UkkSourcePanel
        inputSource={inputSource}
        onInputSourceChange={(next) => {
          setInputSource(next);
          setErrorMessage(null);
          if (next === "history" && uploads.length === 0) {
            void loadUploadsList();
          }
        }}
        isLoading={isLoading}
        availableYears={availableYears}
        selectedYears={selectedYears}
        onSelectedYearsChange={setSelectedYears}
        onFilesSelected={handleFilesSelected}
        uploadedFiles={uploadedFiles}
        onUploadedFilesChange={setUploadedFiles}
        onProcessUploadedConfigs={(configs) =>
          void processUploadedConfigs(configs)
        }
        uploadsCount={uploads.length}
        paginatedUploads={paginatedUploads}
        isLoadingUploads={isLoadingUploads}
        onRefreshUploads={() => void loadUploadsList()}
        activeUploadId={activeUploadId}
        onOpenUpload={(id, filename) => void handleOpenUpload(id, filename)}
        pendingDeleteUpload={pendingDeleteUpload}
        onPendingDeleteUploadChange={setPendingDeleteUpload}
        isDeletingUpload={isDeletingUpload}
        onConfirmDeleteUpload={() => void handleConfirmDeleteUpload()}
        uploadsPage={currentUploadsPage}
        uploadsTotalPages={uploadsTotalPages}
        onUploadsPageChange={setUploadsPage}
      />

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
          description="Unggah file CSV/Excel atau buka riwayat upload untuk mulai menganalisis tren ujian kompetensi."
        />
      ) : summaries.length === 0 ? (
        <EmptyState
          icon={CalendarIcon}
          title="Tidak ada tahun yang dipilih"
          description="Pilih minimal satu tahun pada Filter Tahun di atas untuk menampilkan ringkasan dan grafik."
        />
      ) : (
        <>
          {sourceNotice && (
            <Alert tone="info" title="Status Sumber Data">
              {sourceNotice}
            </Alert>
          )}
          {/* Ringkasan per Tahun */}
          <UkkYearSummaryCards
            summaries={summaries}
            title="Ringkasan per Tahun"
          />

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
              <UkkTrendTab
                summaries={summaries}
                categoryProportions={categoryProportions}
                rubrikColors={rubrikColors}
              />
            </TabsContent>

            {/* Tab 2: Distribusi Nilai */}
            <TabsContent value="distribusi">
              <UkkDistributionTab
                boxStats={boxStats}
                categoryProportions={categoryProportions}
                totalFilteredCount={totalFilteredCount}
              />
            </TabsContent>

            {/* Tab 3: Paket Soal */}
            <TabsContent value="paket">
              <UkkPaketTab
                yearsWithPaket={yearsWithPaket}
                groupedPaketSummary={groupedPaketSummary}
                paketComposition={paketComposition}
                effectivePaketYear={effectivePaketYear}
                onSelectPaketYear={setSelectedPaketYear}
                rubrikColors={rubrikColors}
              />
            </TabsContent>

            {/* Tab 4: Data */}
            <TabsContent value="data" className="flex flex-col gap-6">
              <UkkSummaryTableTab
                paginatedSummaries={paginatedSummaries}
                page={currentSummaryPage}
                totalPages={summaryTotalPages}
                totalItems={summaries.length}
                onPageChange={setSummaryPage}
                onDownloadCsv={handleDownloadSummaryCsv}
              />
            </TabsContent>
          </Tabs>

          <UkkStudentTableCard
            paginatedStudents={paginatedStudents}
            searchedCount={searchedStudents.length}
            filteredCount={filteredStudents.length}
            tableQuery={tableQuery}
            onTableQueryChange={(next) => {
              setTableQuery(next);
              setStudentPage(1);
            }}
            page={currentStudentPage}
            totalPages={studentTotalPages}
            onPageChange={setStudentPage}
          />
        </>
      )}
    </div>
  );
}
