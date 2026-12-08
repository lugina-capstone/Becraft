"use client";

import { Inter } from "next/font/google";

import { ErrorView } from "@/components/layout/error-view";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <title>Terjadi kesalahan | Becraft</title>
        <main className="flex flex-1 items-center justify-center px-4 py-10">
          <ErrorView error={error} retry={retry} className="w-full max-w-xl" />
        </main>
      </body>
    </html>
  );
}
