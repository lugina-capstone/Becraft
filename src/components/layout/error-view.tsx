"use client";

import { TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

function errorDigest(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("digest" in error)) {
    return null;
  }
  return typeof error.digest === "string" ? error.digest : null;
}

/** Tampilan error boundary: tanpa pesan teknis, hanya kode referensi untuk dicocokkan dengan log server. */
function ErrorView({
  error,
  retry,
  className,
}: {
  error: unknown;
  retry: () => void;
  className?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = errorDigest(error);

  return (
    <EmptyState
      icon={TriangleAlertIcon}
      title="Terjadi kesalahan"
      description={
        digest
          ? `Halaman ini gagal dimuat. Coba lagi beberapa saat lagi. Kode referensi: ${digest}`
          : "Halaman ini gagal dimuat. Coba lagi beberapa saat lagi."
      }
      className={className}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => retry()}>Coba lagi</Button>
          <Button
            variant="secondary"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Kembali ke beranda
          </Button>
        </div>
      }
    />
  );
}

export { ErrorView };
