import Link from "next/link";

import { Alert } from "@/components/ui/alert";

/** Ditampilkan setelah "Daftar dengan Google" ditolak karena emailnya sudah punya akun (?terdaftar=1). */
function AlreadyRegisteredAlert() {
  return (
    <Alert tone="warning" title="Email ini sudah terdaftar">
      <p>
        Akun Google yang Anda pilih sudah punya akun Becraft, jadi tidak bisa
        didaftarkan lagi.{" "}
        <Link href="/masuk" className="text-small-strong underline">
          Silakan masuk
        </Link>{" "}
        atau daftar dengan email lain.
      </p>
    </Alert>
  );
}

export { AlreadyRegisteredAlert };
