"use client";

import {
  ChevronDownIcon,
  ChevronUpIcon,
  FilterIcon,
  RotateCcwIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  GRADE_FILTER_LABELS,
  reportFilterQuery,
  SURVEY_FILTER_LABELS,
  WORK_FILTER_LABELS,
  type ReportFilterParams,
  type ReportGradeFilter,
  type ReportSurveyFilter,
  type ReportWorkFilter,
} from "@/lib/report-filter";

interface ReportFilterBarProps {
  basePath: "/ruang-kerja/laporan" | "/ruang-kerja/laporan/detail";
  eventId: string;
  events: readonly { id: string; title: string }[];
  participants: readonly { userId: string; name: string }[];
  milestones: readonly { id: string; order: number; title: string }[];
  initialFilters: ReportFilterParams;
  summaryText: string;
  activeCount: number;
}

const DEFAULT_FILTERS: ReportFilterParams = {
  peserta: "",
  milestone: "",
  pengerjaan: "semua",
  penilaian: "semua",
  survei: "semua",
};

export function ReportFilterBar({
  basePath,
  eventId,
  events,
  participants,
  milestones,
  initialFilters,
  summaryText,
  activeCount,
}: ReportFilterBarProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(activeCount > 0);
  const [draft, setDraft] = React.useState<ReportFilterParams>(initialFilters);

  const eventOptions = React.useMemo(
    () => events.map((e) => ({ value: e.id, label: e.title })),
    [events],
  );
  const participantOptions = React.useMemo(
    () => [
      { value: "__all__", label: "Semua peserta" },
      ...participants.map((p) => ({ value: p.userId, label: p.name })),
    ],
    [participants],
  );
  const milestoneOptions = React.useMemo(
    () => [
      { value: "__all__", label: "Semua milestone" },
      ...milestones.map((m) => ({
        value: m.id,
        label: `Milestone ${m.order} · ${m.title}`,
      })),
    ],
    [milestones],
  );
  const workOptions = React.useMemo(
    () =>
      (Object.keys(WORK_FILTER_LABELS) as ReportWorkFilter[]).map((key) => ({
        value: key,
        label: key === "semua" ? "Semua status" : WORK_FILTER_LABELS[key],
      })),
    [],
  );
  const gradeOptions = React.useMemo(
    () =>
      (Object.keys(GRADE_FILTER_LABELS) as ReportGradeFilter[]).map((key) => ({
        value: key,
        label: key === "semua" ? "Semua status" : GRADE_FILTER_LABELS[key],
      })),
    [],
  );
  const surveyOptions = React.useMemo(
    () =>
      (Object.keys(SURVEY_FILTER_LABELS) as ReportSurveyFilter[]).map(
        (key) => ({
          value: key,
          label: key === "semua" ? "Semua status" : SURVEY_FILTER_LABELS[key],
        }),
      ),
    [],
  );

  function handleEventChange(nextId: string | null) {
    if (!nextId || nextId === eventId) return;
    router.push(`${basePath}?acara=${encodeURIComponent(nextId)}`);
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    router.push(`${basePath}?${reportFilterQuery(eventId, draft)}`);
  }

  function resetFilters() {
    setDraft(DEFAULT_FILTERS);
    router.push(`${basePath}?acara=${encodeURIComponent(eventId)}`);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-1 flex-col gap-1.5 sm:max-w-md">
          <Label htmlFor="laporan-pilih-acara">Pilih acara</Label>
          <Select
            items={eventOptions}
            value={eventId}
            onValueChange={handleEventChange}
          >
            <SelectTrigger id="laporan-pilih-acara" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {eventOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
            >
              <RotateCcwIcon aria-hidden="true" />
              Atur ulang
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
          >
            <FilterIcon aria-hidden="true" />
            Ubah filter
            {activeCount > 0 && (
              <Badge size="sm" tone="primary">
                {activeCount}
              </Badge>
            )}
            {open ? (
              <ChevronUpIcon aria-hidden="true" />
            ) : (
              <ChevronDownIcon aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-caption text-muted-foreground">
        <span className="text-label">Cakupan aktif:</span>
        <span>{summaryText}</span>
      </div>

      {open && (
        <form
          onSubmit={applyFilters}
          className="flex flex-col gap-4 rounded-xl border border-border bg-muted/40 p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-peserta">Peserta</Label>
              <Select
                items={participantOptions}
                value={draft.peserta || "__all__"}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    peserta: !v || v === "__all__" ? "" : String(v),
                  }))
                }
              >
                <SelectTrigger id="filter-peserta" className="w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {participantOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-milestone">Milestone</Label>
              <Select
                items={milestoneOptions}
                value={draft.milestone || "__all__"}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    milestone: !v || v === "__all__" ? "" : String(v),
                  }))
                }
              >
                <SelectTrigger id="filter-milestone" className="w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {milestoneOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-pengerjaan">Status pengerjaan</Label>
              <Select
                items={workOptions}
                value={draft.pengerjaan}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    pengerjaan: (v as ReportWorkFilter) ?? "semua",
                  }))
                }
              >
                <SelectTrigger
                  id="filter-pengerjaan"
                  className="w-full bg-card"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {workOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-penilaian">Status penilaian</Label>
              <Select
                items={gradeOptions}
                value={draft.penilaian}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    penilaian: (v as ReportGradeFilter) ?? "semua",
                  }))
                }
              >
                <SelectTrigger id="filter-penilaian" className="w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {gradeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-survei">Status survei</Label>
              <Select
                items={surveyOptions}
                value={draft.survei}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    survei: (v as ReportSurveyFilter) ?? "semua",
                  }))
                }
              >
                <SelectTrigger id="filter-survei" className="w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {surveyOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={resetFilters}>
              Reset filter
            </Button>
            <Button type="submit">Tampilkan laporan</Button>
          </div>
        </form>
      )}
    </div>
  );
}
