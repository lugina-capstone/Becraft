import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { GoogleOrganizationForm } from "@/app/(auth)/daftar/google/organisasi/google-organization-forms";
import { destinationFor, destinationHref } from "@/lib/auth-routing";
import { isNewGoogleAccount } from "@/lib/google-account";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Daftarkan organisasi dengan Google",
};

async function Content() {
  const user = await requireUser();
  // Akun yang sudah terdaftar hanya masuk seperti biasa.
  if (!(await isNewGoogleAccount(user.id)))
    redirect(destinationHref(destinationFor(user)));
  return <GoogleOrganizationForm name={user.name} email={user.email} />;
}

export default function Page() {
  return (
    <Suspense>
      <Content />
    </Suspense>
  );
}
