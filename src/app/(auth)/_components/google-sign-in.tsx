"use client";

import * as React from "react";

import { AuthDivider } from "@/components/layout/auth-panel";
import { GoogleButton } from "@/components/ui/google-button";
import { authClient } from "@/lib/auth-client";
import {
  GOOGLE_SIGN_UP_COOKIE,
  GOOGLE_SIGN_UP_COOKIE_PATH,
  googleCompletionHref,
  type SignUpRoute,
} from "@/lib/auth-routing";

/**
 * Tombol Google; akun baru diarahkan ke "Lengkapi Data Google" (AA-03).
 * Dengan `signUpRoute` (tombol "Daftar"), akun yang sudah terdaftar ditolak di `/masuk/lanjut`.
 */
function GoogleSignIn({
  label,
  callbackURL,
  signUpRoute,
}: {
  label: string;
  callbackURL?: string;
  signUpRoute?: SignUpRoute;
}) {
  const [pending, setPending] = React.useState(false);
  return (
    <>
      <AuthDivider />
      <GoogleButton
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          // Penanda singkat: hanya alur daftar dari browser ini yang boleh ditolak di `/masuk/lanjut`.
          if (signUpRoute)
            document.cookie = `${GOOGLE_SIGN_UP_COOKIE}=${signUpRoute}; path=${GOOGLE_SIGN_UP_COOKIE_PATH}; max-age=600; samesite=lax`;
          const { error } = await authClient.signIn.social({
            provider: "google",
            callbackURL: signUpRoute
              ? `/masuk/lanjut?daftar=${signUpRoute}`
              : callbackURL
                ? `/masuk/lanjut?callbackURL=${encodeURIComponent(callbackURL)}`
                : "/masuk/lanjut",
            newUserCallbackURL: googleCompletionHref(signUpRoute ?? "peserta"),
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
