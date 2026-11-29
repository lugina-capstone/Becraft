import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

/** "Menampilkan 1–10 dari 24 anggota" + navigasi halaman. */
function ListFooter({
  page,
  pageSize,
  total,
  noun,
  hrefFor,
  pageSizeControl,
  perPageNote,
  showPageSummary = false,
  labeledButtons = false,
  borderless = false,
  alwaysShowPagination = false,
}: {
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  hrefFor: (page: number) => string;
  /** Pilihan "Per halaman", mis. `SearchParamSelect` untuk `?per=`. */
  pageSizeControl?: React.ReactNode;
  /** Keterangan tambahan di bawah teks jumlah, mis. "2 acara per halaman". */
  perPageNote?: string;
  /** Menampilkan teks "Halaman X dari Y" di sebelah navigasi halaman. */
  showPageSummary?: boolean;
  /** Menampilkan label teks "Sebelumnya" / "Berikutnya" pada tombol navigasi. */
  labeledButtons?: boolean;
  /** Menghapus garis batas atas saat ListFooter menjadi satu-satunya isi kartu. */
  borderless?: boolean;
  /** Menampilkan navigasi halaman walau hanya ada satu halaman. */
  alwaysShowPagination?: boolean;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1,
  );
  const showPagination = alwaysShowPagination ? total > 0 : pageCount > 1;
  return (
    <div
      className={cn(
        "flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5",
        !borderless && "border-t border-border",
      )}
    >
      <div className="flex flex-col gap-0.5">
        <p className="text-small text-muted-foreground">
          Menampilkan {from}–{to} dari {total.toLocaleString("id-ID")} {noun}
        </p>
        {perPageNote && (
          <p className="text-caption text-subtle">{perPageNote}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {pageSizeControl && (
          <div className="flex items-center gap-2 text-small text-muted-foreground">
            <span>Per halaman</span>
            <div className="w-20">{pageSizeControl}</div>
          </div>
        )}
        {showPageSummary && showPagination && (
          <span className="text-small text-muted-foreground">
            Halaman {page} dari {pageCount}
          </span>
        )}
        {showPagination && (
          <Pagination className="mx-0 w-auto justify-start">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={hrefFor(Math.max(1, page - 1))}
                  disabled={page <= 1}
                >
                  {labeledButtons ? "Sebelumnya" : undefined}
                </PaginationPrevious>
              </PaginationItem>
              {pages.map((p) => (
                <PaginationItem key={p}>
                  <PaginationLink href={hrefFor(p)} isActive={p === page}>
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href={hrefFor(Math.min(pageCount, page + 1))}
                  disabled={page >= pageCount}
                >
                  {labeledButtons ? "Berikutnya" : undefined}
                </PaginationNext>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  );
}

export { ListFooter };
