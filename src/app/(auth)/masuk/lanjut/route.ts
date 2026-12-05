import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { homeHref } from "@/app/(auth)/actions";
import { auth } from "@/lib/auth";
import {
  GOOGLE_SIGN_UP_COOKIE,
  GOOGLE_SIGN_UP_COOKIE_PATH,
  googleCompletionHref,
  signUpFormHref,
  signUpRouteOf,
} from "@/lib/auth-routing";
import { isNewGoogleAccount } from "@/lib/google-account";

/** Sesi yang baru saja dibuat oleh Google; tautan `?daftar=` tidak boleh mengeluarkan sesi lama. */
const FRESH_SESSION_MS = 2 * 60 * 1000;

async function takeSignUpMarker() {
  const jar = await cookies();
  const marker = jar.get(GOOGLE_SIGN_UP_COOKIE)?.value;
  if (marker)
    jar.set(GOOGLE_SIGN_UP_COOKIE, "", {
      path: GOOGLE_SIGN_UP_COOKIE_PATH,
      maxAge: 0,
    });
  return marker;
}

/** Tujuan setelah masuk dengan Google: beranda sesuai role atau layar status. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  // "Daftar dengan Google" memakai akun yang sudah terdaftar: ditolak, bukan dimasukkan.
  const route = signUpRouteOf(params.get("daftar"));
  if (route) {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({ headers: requestHeaders });
    if (!session) redirect(signUpFormHref(route));
    if (await isNewGoogleAccount(session.user.id)) {
      // Akun Google yang belum selesai mendaftar melanjutkan di jalur yang dipilih.
      if (route !== "peserta") redirect(googleCompletionHref(route));
    } else if (
      // Tanpa penanda dari tombol "Daftar", tautan ini tidak boleh mengeluarkan siapa pun.
      (await takeSignUpMarker()) === route &&
      Date.now() - session.session.createdAt.getTime() < FRESH_SESSION_MS
    ) {
      await auth.api.signOut({ headers: requestHeaders });
      redirect(`${signUpFormHref(route)}?terdaftar=1`);
    }
  }
  redirect(await homeHref(params.get("callbackURL")));
}
