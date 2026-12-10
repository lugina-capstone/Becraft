"use client";

import * as React from "react";
import {
  DatabaseIcon,
  HistoryIcon,
  RefreshCwIcon,
  Trash2Icon,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { TablePaginationBar } from "./table-pagination-bar";
import type { TechnostressUploadItem } from "./technostress-data";

export interface TechnostressSourcePanelProps {
  source: "upload" | "history";
  onSourceChange: (next: "upload" | "history") => void;
  isLoading: boolean;
  selectedFile: File | null;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onReanalyzeFile: (file: File) => void;
  uploadsCount: number;
  paginatedUploads: TechnostressUploadItem[];
  isLoadingUploads: boolean;
  onRefreshUploads: () => void;
  activeUploadId: number | null;
  onOpenUpload: (uploadId: number, filename: string) => void;
  pendingDeleteUpload: TechnostressUploadItem | null;
  onPendingDeleteUploadChange: (item: TechnostressUploadItem | null) => void;
  isDeletingUpload: boolean;
  onConfirmDeleteUpload: () => void;
  uploadsPage: number;
  uploadsTotalPages: number;
  pageSize: number;
  onUploadsPageChange: (next: number) => void;
  className?: string;
}

export function TechnostressSourcePanel({
  source,
  onSourceChange,
  isLoading,
  selectedFile,
  onFileChange,
  onReanalyzeFile,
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
  pageSize,
  onUploadsPageChange,
  className,
}: TechnostressSourcePanelProps) {
  return (
    <>
      <Card className={cn(className)}>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DatabaseIcon
              aria-hidden="true"
              className="size-4 text-primary-500"
            />
            <CardTitle>Sumber Data Survei</CardTitle>
          </div>
          <CardDescription>
            Unggah file survei CSV/Excel sesuai template atau buka riwayat
            upload tersimpan.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Tabs
            value={source}
            onValueChange={(val) => onSourceChange(val as "upload" | "history")}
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
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="technostress-survey-file">
                  File Survei (.CSV, .XLSX, .XLS)
                </Label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Input
                    id="technostress-survey-file"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={onFileChange}
                    disabled={isLoading}
                    className="flex-1"
                  />
                  {selectedFile && (
                    <Button
                      type="button"
                      onClick={() => onReanalyzeFile(selectedFile)}
                      disabled={isLoading}
                      className="shrink-0"
                    >
                      <UploadIcon aria-hidden="true" className="size-4" />
                      Analisis Ulang
                    </Button>
                  )}
                </div>
                <p className="text-caption text-muted-foreground">
                  Gunakan header kolom <code>[Q][Likert]</code> dan{" "}
                  <code>[Q][Essay]</code> sesuai template Excel.
                </p>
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
                      pageSize={pageSize}
                      itemLabel="riwayat"
                      onPageChange={onUploadsPageChange}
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
            onPendingDeleteUploadChange(null);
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
