import { redirect } from "next/navigation";

import { homeHref } from "@/app/(auth)/actions";
import {
  alreadyRegisteredHref,
  destinationFor,
  signUpRouteOf,
} from "@/lib/auth-routing";
import { isNewGoogleAccount } from "@/lib/google-account";
import { requireUser } from "@/lib/session";

/** Tujuan setelah masuk dengan Google: beranda sesuai role atau layar status. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  // "Daftar dengan Google" memakai akun yang sudah terdaftar: masuk, dengan penjelasan di beranda.
  const route = signUpRouteOf(params.get("daftar"));
  if (route) {
    const user = await requireUser();
    if (!(await isNewGoogleAccount(user.id)))
      redirect(alreadyRegisteredHref(destinationFor(user), route));
  }
  redirect(await homeHref(params.get("callbackURL")));
}
