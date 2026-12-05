import type { Metadata } from "next";
import { Suspense } from "react";

import { JoinForm } from "@/app/(auth)/daftar/organisasi/gabung/join-form";
import { googleEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Gabung ke organisasi" };

async function Content({
  searchParams,
}: PageProps<"/daftar/organisasi/gabung">) {
  const { terdaftar } = await searchParams;
  return (
    <JoinForm
      googleEnabled={googleEnabled}
      alreadyRegistered={terdaftar === "1"}
    />
  );
}

export default function GabungOrganisasiPage(
  props: PageProps<"/daftar/organisasi/gabung">,
) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
