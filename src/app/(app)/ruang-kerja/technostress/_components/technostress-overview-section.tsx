"use client";

import * as React from "react";
import {
  BarChart3Icon,
  ClipboardListIcon,
  FrownIcon,
  LineChartIcon,
  MehIcon,
  ScatterChartIcon,
  SmileIcon,
  UsersIcon,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChoiceChip, ChoiceChipGroup } from "@/components/ui/choice-chip";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { LikertFluctuationLineChart } from "./likert-fluctuation-line-chart";
import { LikertScatterPlot } from "./likert-scatter-plot";
import { QuestionDistributionRecap } from "./question-distribution-recap";
import { StressCategoryStudentList } from "./stress-category-student-list";
import { StudentStressScoreChart } from "./student-stress-score-chart";
import type {
  QuestionStat,
  ScatterAggregatedPoint,
  StressCategory,
  TechnostressStudent,
  TechnostressSummary,
} from "./technostress-data";

export type TechnostressSortOrder = "desc" | "asc";

const SORT_LABELS: Record<TechnostressSortOrder, string> = {
  desc: "Skor Tertinggi ke Terendah",
  asc: "Skor Terendah ke Tertinggi",
};

export interface TechnostressOverviewSectionProps {
  canRenderChart: boolean;
  canRenderScatter: boolean;
  summary?: TechnostressSummary;
  total: number;
  highCount: number;
  medCount: number;
  lowCount: number;
  formatPct: (count: number) => string;
  selectedCategories: StressCategory[];
  onSelectedCategoriesChange: (next: StressCategory[]) => void;
  sortOrder: TechnostressSortOrder;
  onSortOrderChange: (next: TechnostressSortOrder) => void;
  filteredAndSorted: TechnostressStudent[];
  highStudents: TechnostressStudent[];
  medStudents: TechnostressStudent[];
  lowStudents: TechnostressStudent[];
  students: TechnostressStudent[];
  displayedQuestions: QuestionStat[];
  scatterAggregated: ScatterAggregatedPoint[];
  fluctuationShowAverage: boolean;
  onFluctuationShowAverageChange: (show: boolean) => void;
  fluctuationStudentIds: string[];
  onFluctuationStudentIdsChange: React.Dispatch<React.SetStateAction<string[]>>;
  className?: string;
}

export function TechnostressOverviewSection({
  canRenderChart,
  canRenderScatter,
  summary,
  total,
  highCount,
  medCount,
  lowCount,
  formatPct,
  selectedCategories,
  onSelectedCategoriesChange,
  sortOrder,
  onSortOrderChange,
  filteredAndSorted,
  highStudents,
  medStudents,
  lowStudents,
  students,
  displayedQuestions,
  scatterAggregated,
  fluctuationShowAverage,
  onFluctuationShowAverageChange,
  fluctuationStudentIds,
  onFluctuationStudentIdsChange,
  className,
}: TechnostressOverviewSectionProps) {
  return (
    <Card className={cn(className)}>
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
          Sebaran tingkat stres siswa berdasarkan nilai kalkulasi kuesioner
          numerik (skala 1.00–5.00), kategori, serta pemetaan jawaban per
          pertanyaan Likert.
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
              delta={`${formatPct(highCount)} · Skala 4–5`}
              tone="warning"
            />
            <StatCard
              icon={MehIcon}
              label="Stres Sedang"
              value={medCount}
              delta={`${formatPct(medCount)} · Skala 3`}
              tone="neutral"
            />
            <StatCard
              icon={SmileIcon}
              label="Stres Rendah"
              value={lowCount}
              delta={`${formatPct(lowCount)} · Skala 1–2`}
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
                <ClipboardListIcon aria-hidden="true" className="size-4" />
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
                filled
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
                        onSelectedCategoriesChange(next as StressCategory[])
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
                        if (val)
                          onSortOrderChange(val as TechnostressSortOrder);
                      }}
                    >
                      <SelectTrigger className="w-full bg-card">
                        <SelectValue>{SORT_LABELS[sortOrder]}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="desc">{SORT_LABELS.desc}</SelectItem>
                        <SelectItem value="asc">{SORT_LABELS.asc}</SelectItem>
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

          {(["scatter", "fluctuation", "recap"] as const).map((tabKey) => (
            <TabsContent
              key={tabKey}
              value={tabKey}
              className="flex flex-col gap-5 pt-2"
            >
              {!canRenderScatter || displayedQuestions.length === 0 ? (
                <Alert
                  filled
                  tone="info"
                  title="Pertanyaan Likert belum tersedia"
                >
                  Data tidak memuat kolom pertanyaan skala 1–5 (
                  <code>[Q][Likert]</code>).
                </Alert>
              ) : (
                <>
                  <p className="text-small text-muted-foreground">
                    Pemetaan sebaran jawaban siswa per pertanyaan (skala 1 =
                    paling jelek/kurang, 5 = paling bagus).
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
                      onShowAverageChange={onFluctuationShowAverageChange}
                      selectedStudentIds={fluctuationStudentIds}
                      onSelectedStudentIdsChange={onFluctuationStudentIdsChange}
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
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
