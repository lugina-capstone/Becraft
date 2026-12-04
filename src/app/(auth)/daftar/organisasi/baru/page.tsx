import type { Metadata } from "next";
import { Suspense } from "react";

import { OrganizationForm } from "@/app/(auth)/daftar/organisasi/baru/organization-form";
import { googleEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Daftarkan organisasi baru" };

async function Content({ searchParams }: PageProps<"/daftar/organisasi/baru">) {
  const { terdaftar } = await searchParams;
  return (
    <OrganizationForm
      googleEnabled={googleEnabled}
      alreadyRegistered={terdaftar === "1"}
    />
  );
}

export default function OrganisasiBaruPage(
  props: PageProps<"/daftar/organisasi/baru">,
) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
