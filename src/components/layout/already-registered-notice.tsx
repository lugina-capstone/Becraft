"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { alreadyRegisteredMessage, signUpRouteOf } from "@/lib/auth-routing";

/** Toast sekali saat "Daftar dengan Google" memakai akun yang sudah terdaftar (?terdaftar=jalur). */
export function AlreadyRegisteredNotice() {
  const router = useRouter();
  const pathname = usePathname();
  const route = signUpRouteOf(useSearchParams().get("terdaftar"));
  React.useEffect(() => {
    if (!route) return;
    toast.info(alreadyRegisteredMessage(pathname, route), {
      id: "terdaftar",
      duration: 10_000,
    });
    router.replace(pathname);
  }, [route, pathname, router]);
  return null;
}
