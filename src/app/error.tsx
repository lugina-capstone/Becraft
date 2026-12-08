"use client";

import { ErrorView } from "@/components/layout/error-view";

export default function RootError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <ErrorView error={error} retry={retry} className="w-full max-w-xl" />
    </main>
  );
}
