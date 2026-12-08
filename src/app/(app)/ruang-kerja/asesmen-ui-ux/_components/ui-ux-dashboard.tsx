"use client";

import * as React from "react";
import { RefreshCwIcon } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import {
  SkeletonStatGrid,
  SkeletonTable,
} from "@/components/ui/skeleton-patterns";

import {
  buildDummyUiUxDashboardData,
  fetchUiUxDashboardData,
  type UiUxDashboardData,
} from "./ui-ux-data";
import { UiUxQuadrantChart } from "./ui-ux-quadrant-chart";
import { UiUxRecommendationsCard } from "./ui-ux-recommendations-card";
import { UiUxRubricAnalysisCard } from "./ui-ux-rubric-analysis-card";
import { UiUxStudentTableCard } from "./ui-ux-student-table-card";
import { UiUxSummaryCards } from "./ui-ux-summary-cards";

export function UiUxAssessmentDashboard() {
  const [data, setData] = React.useState<UiUxDashboardData>(() =>
    buildDummyUiUxDashboardData(),
  );
  const [eventId, setEventId] = React.useState("");
  const [assignmentId, setAssignmentId] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleLoadFromApi = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const next = await fetchUiUxDashboardData({
        eventId: eventId.trim() || undefined,
        assignmentId: assignmentId.trim() || undefined,
      });
      setData(next);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data dari endpoint /api/v1/assessments/ui-ux.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard Assessment UI/UX"
        actions={
          <form
            onSubmit={(e) => void handleLoadFromApi(e)}
            className="flex flex-wrap items-center gap-2"
          >
            <Input
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              placeholder="eventId (opsional)"
              aria-label="Filter eventId"
              className="h-9 w-40"
            />
            <Input
              value={assignmentId}
              onChange={(e) => setAssignmentId(e.target.value)}
              placeholder="assignmentId (opsional)"
              aria-label="Filter assignmentId"
              className="h-9 w-44"
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={isLoading}
            >
              <RefreshCwIcon
                aria-hidden="true"
                className={isLoading ? "size-4 animate-spin" : "size-4"}
              />
              Muat API
            </Button>
          </form>
        }
      />

      {errorMessage ? (
        <Alert tone="danger" title="Gagal Memuat Endpoint UI/UX">
          {errorMessage}
        </Alert>
      ) : (
        <Alert
          tone={data.source === "api" ? "success" : "info"}
          title={
            <span className="inline-flex items-center gap-2">
              Sumber Data Asesmen UI/UX
              <Badge
                tone={data.source === "api" ? "success" : "neutral"}
                size="sm"
              >
                {data.source === "api" ? "API Live" : "Data Dummy"}
              </Badge>
            </span>
          }
        >
          {data.sourceNote}
        </Alert>
      )}

      {isLoading ? (
        <div aria-busy="true" className="flex flex-col gap-6">
          <SkeletonStatGrid count={4} />
          <SkeletonTable rows={5} columns={6} />
        </div>
      ) : (
        <>
          <UiUxSummaryCards
            averageUiUxScore={data.averageUiUxScore}
            averagePsychReadiness={data.averagePsychReadiness}
            quadrantCounts={data.quadrantCounts}
            urgentCount={data.urgentCount}
            urgentNote={data.urgentNote}
          />

          <UiUxQuadrantChart
            students={data.students}
            thresholdLabel="Ambang Batas Technostress Sehat (50.0)"
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <UiUxRubricAnalysisCard
              stats={data.rubricStats}
              title="Analisis Rubrik Teknis UI/UX"
            />
            <UiUxRecommendationsCard
              recommendations={data.recommendations}
              title="Rekomendasi Pembinaan"
            />
          </div>

          <UiUxStudentTableCard students={data.students} title="Data Siswa" />
        </>
      )}
    </div>
  );
}
