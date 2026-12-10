# Runbook production Becraft

Panduan ini mencatat cara Becraft dioperasikan di production. Deploy dipegang oleh PIC infrastruktur. Merge atau push ke `main` menjalankan CI, tetapi tidak menggantikan langkah deploy manual.

- Web production: <https://becraft.esalab.tech>
- Terakhir diperbarui: 10 Desember 2026
- Simpan akses VPS, kontak pemilik akun, kredensial, dan salinan konfigurasi production di penyimpanan privat tim, bukan di Git.

## Arsitektur

| Komponen      | Konfigurasi production                                           |
| ------------- | ---------------------------------------------------------------- |
| Host          | VPS Hostinger KVM 2, Ubuntu 24.04 LTS                            |
| Reverse proxy | Caddy melayani HTTPS dan mengarahkan HTTP ke HTTPS               |
| Aplikasi      | Next.js, Node.js 22 (minimal 22.22.1), layanan systemd `becraft` |
| Database      | PostgreSQL 17 di VPS yang sama, tidak dibuka ke internet         |
| File          | Cloudflare R2, bucket privat dan URL unggah sementara            |
| Email         | Resend melalui SMTP untuk verifikasi dan reset password          |
| Login Google  | Google OAuth, callback di `/api/auth/callback/google`            |

Becraft berjalan langsung di VPS, bukan di Docker. `compose.yaml` di repo untuk development lokal. Aplikasi mendengarkan di `127.0.0.1:3000` dan database di loopback; jangan buka kedua port itu ke internet.

VPS dan Caddy dipakai bersama. Jangan ubah konfigurasi host lain, firewall, atau akses SSH tanpa koordinasi dengan PIC tim lain. Validasi konfigurasi Caddy sebelum reload. Jadwalkan reboot dan uji beban bersama tim yang terdampak.

## Konfigurasi aplikasi

Aplikasi berjalan dari `/opt/becraft`. Gunakan [`.env.production.example`](.env.production.example) sebagai daftar variabel production. `.env` production hanya disimpan di server dan penyimpanan privat tim. Batasi izin baca file tersebut ke akun layanan (`600`).

| Variabel                                    | Pengaturan                                                          |
| ------------------------------------------- | ------------------------------------------------------------------- |
| `DATABASE_URL`                              | Database Becraft di PostgreSQL lokal dengan akun khusus Becraft     |
| `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`     | Origin HTTPS production dan secret unik lingkungan tersebut         |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`  | OAuth client untuk origin dan callback production                   |
| `S3_*`                                      | Endpoint R2 dan kredensial terbatas ke bucket aplikasi privat       |
| `SMTP_*`, `EMAIL_FROM`                      | Resend SMTP dan alamat pengirim dari domain terverifikasi           |
| `ADMIN_*`                                   | Pembuatan admin pertama, bukan cara mengganti password yang ada     |
| `DEMO_PASSWORD`                             | Kosong di production                                                |
| `ANALYTICS_API_URL`, `ANALYTICS_JWT_SECRET` | Alamat layanan analitik dan secret JWT yang sama dengan layanan itu |

Atur CORS bucket R2 agar origin production bisa melakukan unggah dan baca sesuai kebutuhan aplikasi (`GET`, `PUT`, `HEAD`; ekspos `ETag`). Jangan aktifkan akses publik pada bucket. Pastikan redirect URI Google persis `https://becraft.esalab.tech/api/auth/callback/google`.

Sebelum rilis, periksa variabel wajib yang baru. Perubahan `.env` baru dibaca setelah aplikasi dimulai ulang. Jangan menyiapkan token atau grant integrasi yang fiturnya belum disetujui untuk production.

## Rilis manual

PIC deploy menentukan waktu rilis dan commit yang disetujui. Catat revisi yang sebelumnya terpasang, pastikan CI untuk revisi baru hijau, dan cek bahwa checkout VPS bersih. Ambil backup yang bisa diperiksa sebelum menjalankan migrasi.

```bash
cd /opt/becraft
git status --short
git log -1 --oneline
git fetch origin main
git log -1 --oneline origin/main
```

Lanjutkan hanya jika revisi `origin/main` sesuai rilis yang disetujui dan checkout bersih. Jangan menjalankan `prisma migrate dev`, `prisma migrate reset`, `prisma db push`, atau `npm audit fix` di production.

```bash
git merge --ff-only origin/main
npm ci
npx prisma migrate status
```

Jika status menunjukkan migrasi baru yang memang dijadwalkan, pastikan backup sudah siap, lalu jalankan `npm run db:deploy`. Jangan lanjut jika status menunjukkan kegagalan atau riwayat migrasi menyimpang. Setelah pemeriksaan tersebut:

```bash
npm run build
sudo systemctl restart becraft
systemctl status becraft --no-pager
```

Perintah dijalankan berurutan. Berhenti jika langkah instalasi, migrasi, atau build gagal. Jangan restart menggunakan build yang gagal.

### Cek setelah rilis

- Pastikan homepage dan `/api/v1/openapi.json` merespons `200` lewat HTTPS.
- Cek login Google dan unggah file sesuai skenario smoke test, tanpa memakai data siswa asli.
- Pastikan header `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, dan `Referrer-Policy` tetap dikirim. Uji CSP dan Permissions-Policy secara terpisah sebelum mengaktifkannya.
- Setelah fix [PR #48](https://github.com/lugina-capstone/Becraft/pull/48) ikut terpasang, verifikasi `/dev/ui` mengembalikan `404` tanpa sesi maupun dengan sesi yang sah.
- Jangan arahkan monitor ke `/api/health` sampai route dari [PR #50](https://github.com/lugina-capstone/Becraft/pull/50) benar-benar sudah tersedia. `/api/v1/health` adalah endpoint integrasi yang berbeda dan perlu API key.

## Backup dan pemulihan

Menurut runbook operasional, backup PostgreSQL berjalan setiap hari dan menyimpan hasilnya di VPS selama 14 hari. PIC memeriksa log backup dan listing arsip dengan `pg_restore --list`. Backup pada VPS yang sama tidak melindungi dari kehilangan VPS: siapkan salinan di luar host dan uji pemulihan ke database percobaan. Skrip, variabel, dan langkahnya ada di [`docs/deployment.md`](docs/deployment.md), bersama contoh unit systemd dan Caddyfile.

Jika rilis bermasalah, cek log aplikasi terlebih dahulu dan koordinasikan rollback dengan PIC. Pastikan build lama kompatibel dengan skema database yang sudah terpasang. Restore database production bukan rollback rutin: tindakan itu menimpa data dan hanya dijalankan dengan persetujuan eksplisit serta backup kondisi terkini.

## Pemantauan

| Gejala                 | Pemeriksaan pertama                                               |
| ---------------------- | ----------------------------------------------------------------- |
| Situs gagal atau `502` | Status systemd `becraft` dan Caddy; log rilis dan aplikasi        |
| Aplikasi gagal start   | Variabel wajib dan versi Node yang digunakan proses `next-server` |
| Email gagal            | Status domain pengirim, konfigurasi SMTP, dan kuota Resend        |
| Upload gagal           | CORS bucket R2, origin browser, dan cakupan kredensial aplikasi   |
| OAuth gagal            | Origin dan callback production pada Google OAuth                  |

## Status rilis

- [PR #41](https://github.com/lugina-capstone/Becraft/pull/41) sudah memperbarui dependency dan pemeriksaan CI di `main`. Merge tidak membuktikan versi tersebut terpasang di VPS.
- [PR #48](https://github.com/lugina-capstone/Becraft/pull/48) menangani akses `/dev/ui` di production; [PR #50](https://github.com/lugina-capstone/Becraft/pull/50) menyiapkan skrip rilis, backup/restore, dan health check. Ikuti status PR dan hasil rilis masing-masing.
- CI berjalan otomatis. Jika jalur deploy otomatis disiapkan, pertahankan keputusan deploy production di tangan PIC, misalnya lewat trigger manual atau approval environment. Jangan membuat merge ke `main` langsung memicu deploy tanpa persetujuan.
