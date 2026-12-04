"use client";

import * as React from "react";

import { AuthDivider } from "@/components/layout/auth-panel";
import { GoogleButton } from "@/components/ui/google-button";
import { authClient } from "@/lib/auth-client";

/**
 * Tombol Google; akun baru diarahkan ke "Lengkapi Data Google" (AA-03).
 * Dengan `organizationRoute`, akun baru melengkapi data di jalur organisasi itu.
 */
function GoogleSignIn({
  label,
  callbackURL,
  organizationRoute,
  signUp,
}: {
  label: string;
  callbackURL?: string;
  organizationRoute?: "baru" | "gabung";
  /** Tombol di formulir daftar Peserta: akun yang sudah terdaftar diberi penjelasan. */
  signUp?: boolean;
}) {
  const organizationURL =
    organizationRoute && `/daftar/google/organisasi/${organizationRoute}`;
  const [pending, setPending] = React.useState(false);
  return (
    <>
      <AuthDivider />
      <GoogleButton
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          const { error } = await authClient.signIn.social({
            provider: "google",
            // Halaman jalur organisasi sendiri yang mengalihkan akun lama ke berandanya.
            callbackURL:
              organizationURL ??
              (callbackURL
                ? `/masuk/lanjut?callbackURL=${encodeURIComponent(callbackURL)}`
                : signUp
                  ? "/masuk/lanjut?daftar=peserta"
                  : "/masuk/lanjut"),
            newUserCallbackURL: organizationURL ?? "/daftar/google",
            errorCallbackURL: "/masuk",
          });
          if (error) setPending(false);
        }}
      >
        {label}
      </GoogleButton>
    </>
  );
}

export { GoogleSignIn };
