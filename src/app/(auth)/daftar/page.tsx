import type { Metadata } from "next";
import { Suspense } from "react";

import { SignUpForm } from "@/app/(auth)/daftar/sign-up-form";
import { googleEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Daftar" };

async function Content({ searchParams }: PageProps<"/daftar">) {
  const { terdaftar } = await searchParams;
  return (
    <SignUpForm
      googleEnabled={googleEnabled}
      alreadyRegistered={terdaftar === "1"}
    />
  );
}

export default function DaftarPage(props: PageProps<"/daftar">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
