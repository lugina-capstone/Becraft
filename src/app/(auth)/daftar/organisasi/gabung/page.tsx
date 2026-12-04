import type { Metadata } from "next";

import { JoinForm } from "@/app/(auth)/daftar/organisasi/gabung/join-form";
import { googleEnabled } from "@/lib/auth";

export const metadata: Metadata = { title: "Gabung ke organisasi" };

export default function GabungOrganisasiPage() {
  return <JoinForm googleEnabled={googleEnabled} />;
}
