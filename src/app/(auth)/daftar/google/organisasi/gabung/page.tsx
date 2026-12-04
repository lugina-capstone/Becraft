import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { GoogleJoinForm } from "@/app/(auth)/daftar/google/organisasi/google-organization-forms";
import { alreadyRegisteredHref, destinationFor } from "@/lib/auth-routing";
import { isNewGoogleAccount } from "@/lib/google-account";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Gabung organisasi dengan Google" };

async function Content() {
  const user = await requireUser();
  // Akun yang sudah terdaftar hanya masuk seperti biasa, dengan penjelasan di berandanya.
  if (!(await isNewGoogleAccount(user.id)))
    redirect(alreadyRegisteredHref(destinationFor(user), "organisasi"));
  return <GoogleJoinForm name={user.name} email={user.email} />;
}

export default function Page() {
  return (
    <Suspense>
      <Content />
    </Suspense>
  );
}
