import Link from "next/link";

import { Alert } from "@/components/ui/alert";

/** Ditampilkan setelah "Daftar dengan Google" ditolak karena emailnya sudah punya akun (?terdaftar=1). */
function AlreadyRegisteredAlert() {
  return (
    <Alert tone="warning">
      Email ini sudah terdaftar.{" "}
      <Link href="/masuk" className="text-small-strong underline">
        Silakan masuk.
      </Link>
    </Alert>
  );
}

export { AlreadyRegisteredAlert };
