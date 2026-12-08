"use client";

import * as React from "react";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  FilterIcon,
  HistoryIcon,
  RefreshCwIcon,
  Trash2Icon,
  UploadCloud,
  UploadIcon,
} from "lucide-react";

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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChoiceChip, ChoiceChipGroup } from "@/components/ui/choice-chip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { TablePaginationBar } from "./table-pagination-bar";
import type { UkkUploadItem } from "./ukk-data";

export type UploadedFileConfig = {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
  headerRow: number;
  manualYear: string;
  scoreMode: "single" | "bucket";
  expanded: boolean;
};

export interface UkkSourcePanelProps {
  inputSource: "upload" | "history";
  onInputSourceChange: (next: "upload" | "history") => void;
  isLoading: boolean;
  availableYears: string[];
  selectedYears: string[];
  onSelectedYearsChange: (years: string[]) => void;
  onFilesSelected: (event: React.ChangeEvent<HTMLInputElement>) => void;
  uploadedFiles: UploadedFileConfig[];
  onUploadedFilesChange: React.Dispatch<
    React.SetStateAction<UploadedFileConfig[]>
  >;
  onProcessUploadedConfigs: (configs: UploadedFileConfig[]) => void;
  uploadsCount: number;
  paginatedUploads: UkkUploadItem[];
  isLoadingUploads: boolean;
  onRefreshUploads: () => void;
  activeUploadId: number | null;
  onOpenUpload: (uploadId: number, filename: string) => void;
  pendingDeleteUpload: UkkUploadItem | null;
  onPendingDeleteUploadChange: (item: UkkUploadItem | null) => void;
  isDeletingUpload: boolean;
  onConfirmDeleteUpload: () => void;
  uploadsPage: number;
  uploadsTotalPages: number;
  onUploadsPageChange: (next: number) => void;
  className?: string;
}

export function UkkSourcePanel({
  inputSource,
  onInputSourceChange,
  isLoading,
  availableYears,
  selectedYears,
  onSelectedYearsChange,
  onFilesSelected,
  uploadedFiles,
  onUploadedFilesChange,
  onProcessUploadedConfigs,
  uploadsCount,
  paginatedUploads,
  isLoadingUploads,
  onRefreshUploads,
  activeUploadId,
  onOpenUpload,
  pendingDeleteUpload,
  onPendingDeleteUploadChange,
  isDeletingUpload,
  onConfirmDeleteUpload,
  uploadsPage,
  uploadsTotalPages,
  onUploadsPageChange,
  className,
}: UkkSourcePanelProps) {
  return (
    <>
      <Card className={cn(className)}>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UploadCloud
              aria-hidden="true"
              className="size-4 text-primary-500"
            />
            <CardTitle>Unggah Data</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Tabs
            value={inputSource}
            onValueChange={(val) =>
              onInputSourceChange(val as "upload" | "history")
            }
          >
            <TabsList variant="line" className="flex-wrap overflow-visible">
              <TabsTrigger value="upload">
                <UploadIcon aria-hidden="true" className="size-4" />
                Upload File
              </TabsTrigger>
              <TabsTrigger value="history">
                <HistoryIcon aria-hidden="true" className="size-4" />
                Riwayat Upload
              </TabsTrigger>
            </TabsList>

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
                      onChange={onFilesSelected}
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
                      onValueChange={onSelectedYearsChange}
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

            <TabsContent value="history" className="pt-3">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-small text-muted-foreground">
                    Riwayat upload nilai UKK yang tersimpan di database.
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={onRefreshUploads}
                    disabled={isLoadingUploads}
                  >
                    <RefreshCwIcon aria-hidden="true" className="size-3.5" />
                    Segarkan
                  </Button>
                </div>

                {uploadsCount === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-small text-muted-foreground">
                    {isLoadingUploads
                      ? "Memuat daftar riwayat upload UKK…"
                      : "Belum ada riwayat upload UKK tersimpan."}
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
                              {item.total_records} siswa · Tahun{" "}
                              {item.years.join(", ") || "-"} ·{" "}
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
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isLoading || isDeletingUpload}
                              onClick={() =>
                                onOpenUpload(item.id, item.filename)
                              }
                            >
                              Buka
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isLoading || isDeletingUpload}
                              onClick={() => onPendingDeleteUploadChange(item)}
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
                      page={uploadsPage}
                      totalPages={uploadsTotalPages}
                      totalItems={uploadsCount}
                      onPageChange={onUploadsPageChange}
                    />
                  </>
                )}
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
                  onClick={() => onProcessUploadedConfigs(uploadedFiles)}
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
                          onUploadedFilesChange((prev) =>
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
                      <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <Label className="text-caption">
                            Baris Header (-1 = otomatis)
                          </Label>
                          <Input
                            type="number"
                            min={-1}
                            max={15}
                            value={fileCfg.headerRow}
                            onChange={(e) => {
                              const parsed = Number.parseInt(
                                e.target.value,
                                10,
                              );
                              onUploadedFilesChange((prev) =>
                                prev.map((item) =>
                                  item.id === fileCfg.id
                                    ? {
                                        ...item,
                                        headerRow: Number.isNaN(parsed)
                                          ? -1
                                          : parsed,
                                      }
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
                              onUploadedFilesChange((prev) =>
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
                                onUploadedFilesChange((prev) =>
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

      <AlertDialog
        open={pendingDeleteUpload !== null}
        onOpenChange={(open) => {
          if (!open && !isDeletingUpload) {
            onPendingDeleteUploadChange(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Riwayat Upload UKK?</AlertDialogTitle>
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
              onClick={onConfirmDeleteUpload}
            >
              {isDeletingUpload ? "Menghapus…" : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
