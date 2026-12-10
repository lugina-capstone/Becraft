"use client";

import * as React from "react";
import { RefreshCwIcon } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SkeletonStatGrid,
  SkeletonTable,
} from "@/components/ui/skeleton-patterns";

import { loadUiUxDashboardAction } from "../_actions";
import {
  buildDummyUiUxDashboardData,
  type UiUxDashboardData,
} from "./ui-ux-data";
import { UiUxQuadrantChart } from "./ui-ux-quadrant-chart";
import { UiUxRecommendationsCard } from "./ui-ux-recommendations-card";
import { UiUxRubricAnalysisCard } from "./ui-ux-rubric-analysis-card";
import { UiUxStudentTableCard } from "./ui-ux-student-table-card";
import { UiUxSummaryCards } from "./ui-ux-summary-cards";

export type UiUxEventOption = {
  id: string;
  title: string;
  organizationName: string;
};

export function UiUxAssessmentDashboard({
  events = [],
}: {
  events?: UiUxEventOption[];
}) {
  const [data, setData] = React.useState<UiUxDashboardData>(() =>
    buildDummyUiUxDashboardData(),
  );
  const [eventId, setEventId] = React.useState("");
  const [assignmentId, setAssignmentId] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const eventOptions = React.useMemo(
    () => [
      { value: "", label: "Data Dummy (Demo)" },
      ...events.map((ev) => ({
        value: ev.id,
        label: `${ev.title} (${ev.organizationName})`,
      })),
    ],
    [events],
  );

  const loadDashboardData = React.useCallback(
    async (targetEventId: string, targetAssignmentId: string) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await loadUiUxDashboardAction({
          eventId: targetEventId.trim() || undefined,
          assignmentId: targetAssignmentId.trim() || undefined,
        });
        if (!result.ok) {
          setErrorMessage(result.error);
          return;
        }
        setData(result.data);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Gagal mengambil data dari endpoint /api/v1/assessments/ui-ux.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const handleLoadFromApi = async (e: React.FormEvent) => {
    e.preventDefault();
    await loadDashboardData(eventId, assignmentId);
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
            <Select
              items={eventOptions}
              value={eventId}
              onValueChange={(value) => {
                if (value == null) return;
                const nextEventId = String(value);
                setEventId(nextEventId);
                void loadDashboardData(nextEventId, assignmentId);
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label="Pilih acara UI/UX"
                className="w-full min-w-56 sm:w-64"
              >
                <SelectValue placeholder="Pilih acara UI/UX" />
              </SelectTrigger>
              <SelectContent>
                {eventOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={assignmentId}
              onChange={(e) => setAssignmentId(e.target.value)}
              placeholder="assignmentId (opsional)"
              aria-label="Filter assignmentId"
              className="h-9 w-full sm:w-44"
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
        <Alert filled tone="danger" title="Gagal Memuat Endpoint UI/UX">
          {errorMessage}
        </Alert>
      ) : (
        <Alert
          filled
          tone={data.source === "api" ? "success" : "info"}
          title={
            <span className="inline-flex items-center gap-2">
              Sumber Data Asesmen UI/UX
              <Badge
                filled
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
