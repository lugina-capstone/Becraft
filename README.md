# Becraft

Becraft adalah LMS, portofolio digital, dan sistem asesmen berbasis proyek. Pengajar di sebuah organisasi (sekolah, kampus, lembaga pelatihan) membuat acara berisi milestone, peserta mengumpulkan karya, pengajar menilainya dengan rubrik, dan peserta yang lulus menerima sertifikat.

Proyek ini adalah capstone untuk **SMK Lugina Rancaekek**. Repository: [lugina-capstone/bojong-united](https://github.com/lugina-capstone/Becraft).

## Daftar isi

- [Fitur](#fitur)
- [Stack](#stack)
- [Struktur folder](#struktur-folder)
- [Instalasi](#instalasi)
- [Database dan layanan lokal](#database-dan-layanan-lokal)
- [Autentikasi dan RBAC](#autentikasi-dan-rbac)
- [Upload file](#upload-file)
- [API integrasi](#api-integrasi-apiv1)
- [Development server](#development-server)
- [Pemeriksaan dan build](#pemeriksaan-dan-build)
- [Deployment](#deployment)
- [Konsistensi tim](#konsistensi-tim)
- [Komponen UI](#komponen-ui)
- [Design token dan slicing](#design-token-dan-slicing)
- [Batasan saat ini](#batasan-saat-ini)
- [Lisensi](#lisensi)

## Fitur

Satu akun hanya bisa menjadi anggota satu organisasi. Akun tanpa keanggotaan aktif adalah Peserta.

| Peran            | Yang bisa dilakukan                                                                                                                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Peserta          | Menjelajah dan mengikuti acara (individu atau tim, termasuk undangan tim), mengumpulkan tugas per milestone berupa berkas, tautan, atau teks, mengirim revisi, mengisi survei milestone, mengikuti materi, melihat portofolio dan nilai, serta mengunduh sertifikat.                                          |
| Guru / Asesor    | Membuat acara lewat wizard (informasi, milestone, rubrik, materi pendukung, sertifikat), menerbitkan, menutup, dan mengarsipkan acara, menilai kiriman dengan rubrik, meminta revisi, memantau progres dan mengingatkan peserta, melihat galeri karya, serta mengunduh laporan (PDF, Excel) dan berita acara. |
| Trainer          | Semua kemampuan Guru/Asesor, ditambah membuat dan menerbitkan materi (bagian berupa berkas, tautan, atau teks) yang bisa dipakai di acara organisasinya.                                                                                                                                                      |
| Admin Organisasi | Tambahan di atas peran pengajarnya: mengelola profil organisasi, anggota, peran, kode undangan, pengalihan acara, dan pengajuan Trainer.                                                                                                                                                                      |
| Administrator    | Menyetujui atau menolak pendaftaran organisasi, mengaktifkan atau menonaktifkan organisasi, dan mengelola pengguna.                                                                                                                                                                                           |

Hal lain yang perlu diketahui:

- **Penilaian:** rubrik dengan kriteria berskor 1–5 dan KKM per acara. Semua pengajar aktif (Guru/Asesor dan Trainer) di organisasi bisa menilai dan meminta revisi di acara terbit milik pengajar lain lewat pilihan "Acara organisasi" di Tugas & Penilaian; nama penilai tercatat dari akun yang mengirim nilai. Rekap, galeri karya, peserta acara, pengingat, laporan, dan ekspor tetap hanya untuk pembuat acara. Sertifikat peserta bisa dilihat semua pengajar organisasi.
- **Milestone:** berurutan dengan tenggat. Survei per milestone bisa dimatikan saat acara masih draf (`Milestone.surveyEnabled`); milestone tanpa survei tidak menahan milestone berikutnya maupun sertifikat.
- **Sertifikat:** templat bawaan Klasik, Modern, dan Telkom University, atau templat kustom (unggah desain lalu atur posisi teks). Tersedia sebagai halaman web dan PDF.
- **Berita acara:** PDF dari halaman Laporan, tersedia setelah acara selesai, ditutup, atau diarsipkan. Tidak tersedia untuk acara yang ditutup sebelum dimulai.
- **Notifikasi:** notifikasi di dalam aplikasi dan email (verifikasi, reset kata sandi, organisasi).
- **Isolasi data:** akses dibatasi menurut organisasi, kepemilikan acara, dan peran.

## Stack

Versi berikut berasal dari dependency yang terpasang melalui `package-lock.json`:

| Teknologi                   | Versi / konfigurasi                                                  |
| --------------------------- | -------------------------------------------------------------------- |
| Next.js                     | 16.4.6, App Router, Turbopack, Cache Components                      |
| React / React DOM           | 19.3.0                                                               |
| TypeScript                  | 5.9.3, strict mode                                                   |
| PostgreSQL / Prisma ORM     | PostgreSQL 17 / Prisma 7.10.1 dengan `@prisma/adapter-pg`            |
| Better Auth                 | 1.7.27, sesi di database                                             |
| Object storage              | S3-compatible lewat AWS SDK 3 (SeaweedFS lokal, R2 atau S3)          |
| Zod                         | 4.6.7, validasi form, environment, dan API                           |
| pdf-lib                     | 1.17.1, sertifikat, laporan, dan berita acara                        |
| Nodemailer                  | Email lewat SMTP (Mailpit di lokal)                                  |
| Vitest                      | 4.1.12, unit test                                                    |
| Tailwind CSS                | 4.3.3, loader `@tailwindcss/turbopack` 4.3.3                         |
| ESLint / eslint-config-next | 9.39.5 / 16.4.6                                                      |
| shadcn/ui                   | Source komponen lokal, CLI 4.23.0                                    |
| Base UI                     | `@base-ui/react` 1.9.0                                               |
| Preset shadcn               | `base-nova`, token warna diganti dari Figma                          |
| Lucide React                | 1.78.0                                                               |
| Font                        | Inter melalui `next/font`                                            |
| Utilitas UI                 | `cn` 0.5.2, `class-variance-authority` 0.7.1, `tw-animate-css` 1.4.0 |

Gunakan npm dan pertahankan `package-lock.json`. Tidak perlu menginisialisasi ulang shadcn atau memasang ulang library UI.

## Struktur folder

```text
src/
  app/
    (auth)/              # Masuk, daftar, daftar organisasi, lupa dan reset kata sandi
    (legal)/             # Ketentuan dan kebijakan privasi
    (app)/               # Halaman setelah login
      beranda/           # Beranda Peserta
      jelajah/           # Katalog acara dan materi
      acara/             # Halaman acara Peserta: milestone, tugas, survei
      materi/            # Halaman belajar materi
      portofolio/        # Portofolio dan nilai Peserta
      sertifikat/        # Sertifikat versi web
      profil/            # Profil Peserta
      ruang-kerja/       # Pengajar: acara, tugas, peserta, galeri, laporan, rubrik, materi
      organisasi/        # Admin Organisasi: profil, anggota, acara
      admin/             # Administrator: persetujuan, organisasi, pengguna
    api/auth/[...all]/   # Endpoint Better Auth
    api/files/           # Upload dan download file
    api/acara/           # Unduhan laporan (PDF, Excel), rekap, dan berita acara
    api/sertifikat/      # Unduhan sertifikat PDF
    api/v1/              # API integrasi FOMO dan COMMIT (API key)
    dev/ui/              # Galeri komponen untuk development
    globals.css          # Tailwind dan design token dari Figma
    layout.tsx           # Metadata, bahasa, dan font global
  components/
    ui/                  # Komponen shadcn/ui Base UI dengan preset Nova
    layout/              # App shell, sidebar, header, notifikasi
    brand/               # Logo
  generated/prisma/      # Prisma Client hasil generate (diabaikan git)
  lib/
    auth.ts              # Konfigurasi Better Auth (server-only)
    auth-client.ts       # Klien Better Auth untuk komponen client
    session.ts           # getCurrentUser, requireUser, requirePermission
    rbac.ts              # Peran, label, dan peta izin
    email.ts             # Pengirim email SMTP (server-only)
    storage.ts           # Object storage S3: URL upload/download sementara (server-only)
    api/                 # API key, rate limit, withApiClient, dan OpenAPI untuk /api/v1
    db.ts                # Prisma Client bersama (server-only)
    env.ts               # Validasi environment variable dengan Zod
    validations/         # Skema Zod untuk form
    event-*.ts           # Aturan, query, penerbitan, dan hasil acara
    assessment.ts        # Perhitungan nilai dan kelulusan
    certificate*.ts      # Sertifikat: aturan, tata letak, dan PDF
    berita-acara-pdf.ts  # PDF berita acara
    report-*.ts          # Filter dan ekspor laporan
    material-*.ts        # Akses, katalog, dan progres materi
    notifications.ts     # Notifikasi in-app
    *.test.ts            # Unit test di samping modulnya
  proxy.ts               # Redirect ke /masuk untuk pengunjung tanpa sesi
prisma/
  schema.prisma          # Model database
  migrations/            # Migrasi SQL
  seed.ts                # Akun Administrator pertama dan data demo
  seed-demo*.ts          # Data demo (organisasi, akun, acara, materi)
scripts/
  api-key.ts             # Membuat, mengganti, dan mencabut API key
docker/
  seaweedfs/s3.json      # Kredensial S3 lokal
docs/
  skenario-uji.md        # Akun demo dan skenario uji per peran
  frontend-verification.md
public/images/           # Gambar statis, termasuk latar sertifikat Telkom University
.github/
  workflows/ci.yml       # CI: prisma validate, lint, format, typecheck, test, build
  pull_request_template.md
.husky/                  # Git hook pre-commit dan commit-msg
AGENTS.md                # Panduan agen dari Next.js dan konvensi proyek
CONTRIBUTING.md          # Alur branch, commit, dan PR
LICENSE                  # Lisensi MIT
compose.yaml             # PostgreSQL, SeaweedFS, dan Mailpit lokal
.env.example             # Contoh environment variable
prisma.config.ts         # Konfigurasi Prisma CLI
vitest.config.mts        # Konfigurasi unit test
components.json          # Konfigurasi shadcn dan alias
.nvmrc                   # Versi Node.js
.prettierrc.json         # Konfigurasi Prettier
commitlint.config.mjs
lint-staged.config.mjs
eslint.config.mjs
next.config.ts
package.json
package-lock.json
tsconfig.json
```

Alias `@/*` mengarah ke `src/*`. Routing mengikuti konvensi Next.js App Router. Komponen yang hanya dipakai satu halaman berada di folder `_components` di samping halamannya; Server Action berada di `actions.ts` di folder route yang sama.

## Instalasi

Prasyarat: Node.js **22** (22.22.1 atau lebih baru, lihat `.nvmrc`), npm, dan Docker untuk layanan lokal.

```bash
git clone https://github.com/lugina-capstone/bojong-united.git
cd bojong-united
npm ci
cp .env.example .env
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Sebelum `npm run db:seed`, isi `ADMIN_PASSWORD` di `.env` (akun Administrator pertama). Isi juga `DEMO_PASSWORD` bila ingin data demo; akun dan skenarionya ada di [docs/skenario-uji.md](docs/skenario-uji.md). Setelah itu buka [http://localhost:3000](http://localhost:3000).

`npm ci` juga menjalankan `prisma generate`. Build awal membutuhkan koneksi internet untuk pengambilan font oleh `next/font/google`; browser menerima font dari aset aplikasi sendiri.

## Database dan layanan lokal

Layanan lokal berjalan lewat Docker Compose (`compose.yaml`). Nilai di `.env.example` sudah cocok dengan layanan ini.

| Layanan                   | Alamat                                               | Kegunaan                                                        |
| ------------------------- | ---------------------------------------------------- | --------------------------------------------------------------- |
| PostgreSQL 17             | `localhost:5432`                                     | Database utama                                                  |
| SeaweedFS (S3-compatible) | `http://localhost:8333`, bucket `bojong-united`      | Upload materi, tugas, sertifikat. Production memakai R2 atau S3 |
| Mailpit                   | SMTP `localhost:1025`, inbox `http://localhost:8025` | Menangkap email verifikasi dan undangan                         |

| Script                      | Fungsi                                                                                                          |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run db:up` / `db:down` | Menyalakan atau mematikan layanan lokal                                                                         |
| `npm run db:migrate`        | Membuat dan menerapkan migrasi dari perubahan `prisma/schema.prisma`                                            |
| `npm run db:deploy`         | Menerapkan migrasi yang sudah ada (staging/production)                                                          |
| `npm run db:seed`           | Membuat atau memperbarui akun Administrator dari `ADMIN_*` di `.env`, lalu data demo jika `DEMO_PASSWORD` diisi |
| `npm run db:studio`         | Membuka Prisma Studio                                                                                           |
| `npm run db:generate`       | Membuat ulang Prisma Client                                                                                     |

Gunakan `db` dari `@/lib/db` untuk query, dan `env` dari `@/lib/env` untuk environment variable. Keduanya hanya bisa diimpor di kode server. App langsung error dengan daftar variable yang kurang jika `.env` tidak lengkap.

Model utama (lihat komentar di `prisma/schema.prisma` untuk detail tiap field):

- `User`: email unik dan wajib huruf kecil (dijaga constraint database). `isAdministrator` menandai Administrator platform. `status` `ACTIVE`/`DELETED`, serta `failedLoginCount` dan `lockedUntil` untuk kunci 15 menit setelah 5 kali kata sandi salah.
- `Organization`: `type` (jenis organisasi), kontak, `logo` (relasi ke `File`), `code` unik untuk bergabung beserta `codeCreatedAt`, `status` `PENDING`, `APPROVED`, `REJECTED`, atau `DISABLED`, `rejectionReason`, `reviewedBy`/`reviewedAt`, dan `deactivatedAt`.
- `Membership`: peran `GURU`, `ASESOR`, atau `TRAINER`, flag `isAdmin` (Admin Organisasi), dan `status` `ACTIVE`/`REMOVED`. Satu user hanya bisa menjadi anggota satu organisasi. User tanpa membership aktif adalah Peserta. Guru dan Asesor memiliki akses yang sama, tetapi labelnya berbeda.
- `TrainerRequest`: pengajuan Guru/Asesor menjadi Trainer, ditinjau Admin Organisasi.
- `SubjectField`: Bidang acara dan rubrik. Pilihan bawaan (UI/UX, Basis Data, Poster, Umum) dibuat oleh migrasi; "+ Bidang lain" menyimpan bidang baru per organisasi.
- Acara: `Event` (individu/tim, `maxTeamMembers`, `kkm`, sertifikat), `Milestone` (berurutan, format, tenggat, rubrik, `surveyEnabled`), `MilestoneAttachment`, `EventMaterial`, `Enrollment`, `Team`, dan `TeamInvite`.
- Penilaian: `Rubric` dan `RubricCriterion` (deskripsi skor 1–5; perubahan rubrik yang sudah dipakai disimpan sebagai salinan lewat `sourceRubricId`), `Submission` (satu baris per versi), `RevisionRequest`, `Grade`, dan `GradeScore`.
- Survei: `Survey` (satu per milestone yang surveinya aktif), `SurveyQuestion`, `SurveyResponse`, dan `SurveyAnswer`.
- Sertifikat: `CertificateTemplate` dan `Certificate`.
- Materi: `MaterialCategory` (bawaan dari migrasi atau kategori custom per organisasi), `Material`, `MaterialSection`, `MaterialEnrollment`, dan `MaterialSectionProgress`.
- `Notification` (notifikasi in-app) dan `AuditLog` (disiapkan untuk log aktivitas).
- `Session`, `Account`, dan `Verification`: tabel Better Auth untuk sesi, metode login (`credential` atau `google`), serta token verifikasi email dan reset password.
- `File`: metadata file di object storage (key, nama asli, tipe, ukuran, pemilik, status `PENDING`/`UPLOADED`).
- `ApiClient` dan `ApiRateLimit`: aplikasi integrasi (FOMO, COMMIT), hash API key, scope, batas request per menit, dan hitungan request per menit.

## Autentikasi dan RBAC

Autentikasi memakai [Better Auth](https://www.better-auth.com) dengan sesi di database. Endpoint-nya ada di `/api/auth/*`.

`/api/auth/*` hanya membuka endpoint yang dipanggil browser secara langsung (masuk dengan Google, callback, tautan reset di email, `get-session`); sisanya dibalas 404. Daftar, masuk, OTP, reset, dan ubah kata sandi wajib lewat Server Action, yang memvalidasi input dan membatasi percobaan per alamat IP per menit (`@/lib/auth-rate-limit`, tabel `auth_rate_limits`). Alamat IP diambil dari entri `x-forwarded-for` yang ditulis proxy tepercaya (`TRUSTED_PROXY_COUNT`, default 1), sehingga entri kiriman klien diabaikan. Masuk juga dibatasi per pasangan IP dan email, dan form publik dilindungi honeypot serta Cloudflare Turnstile bila kuncinya diisi (`@/lib/turnstile`).

- **Email + password:** password di-hash dengan scrypt, minimal 8 karakter. Email wajib diverifikasi sebelum bisa login. Email verifikasi dan reset password dikirim lewat SMTP; di lokal, buka inbox Mailpit di `http://localhost:8025`.
- **Google:** aktif jika `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` diisi. Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google`. Akun Google dengan email yang sama otomatis ditautkan ke akun yang emailnya sudah terverifikasi. Tombol Google juga ada di formulir "Organisasi baru" dan "Gabung organisasi": akun Google baru melengkapi data di `/daftar/google/organisasi/{baru,gabung}` tanpa kata sandi dan OTP, sedangkan "Daftar dengan Google" dengan akun yang sudah terdaftar ditolak: `/masuk/lanjut?daftar=` mengeluarkan sesi yang baru dibuat (hanya bila cookie penanda dari tombol "Daftar" ada) dan mengembalikan pengguna ke formulir daftar dengan pesan "Email ini sudah terdaftar" (`@/lib/google-account`).
- **Administrator pertama:** isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `.env`, lalu jalankan `npm run db:seed`.
- **Data demo (lokal dan staging saja):** isi `DEMO_PASSWORD` sebelum `npm run db:seed` untuk membuat organisasi dengan semua status, akun semua role, acara dengan semua status (individu dan tim), revisi, nilai di bawah KKM, sertifikat, materi, notifikasi, dan organisasi kedua untuk uji isolasi. Semua akun memakai kata sandi `DEMO_PASSWORD` dan email `@becraft.test`. Daftar akun dan skenario uji per role ada di [docs/skenario-uji.md](docs/skenario-uji.md). Seed dilewati jika data demo sudah ada; untuk mengulang, jalankan `npx prisma migrate reset` lalu `npm run db:seed`.

Di komponen client, gunakan `authClient` dari `@/lib/auth-client` (`signIn.email`, `signIn.social`, `signUp.email`, `signOut`, `requestPasswordReset`, `resetPassword`). Skema form ada di `@/lib/validations/auth`.

Di server, gunakan helper dari `@/lib/session`:

| Helper                          | Fungsi                                                                                 |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| `getCurrentUser()`              | User yang login beserta `role`, `isOrganizationAdmin`, dan membership-nya, atau `null` |
| `requireUser()`                 | Sama, tetapi redirect ke `/masuk` jika belum login                                     |
| `requirePermission(permission)` | Seperti `requireUser`, lalu menampilkan 404 jika peran tidak memiliki izin             |

Helper ini membaca header request, jadi komponen yang memanggilnya harus berada di dalam `<Suspense>` (Cache Components aktif). Peran dan membership dibaca ulang dari database di setiap request, sehingga perubahan peran atau anggota yang dikeluarkan langsung berlaku. Route Handler memakai `hasPermission(user, permission)` dari `@/lib/rbac` dan membalas 401/403 sendiri. `src/proxy.ts` hanya mengecek ada atau tidaknya cookie sesi, bukan pengganti pengecekan izin.

Akses efektif (`role` dan `isOrganizationAdmin`) ditentukan oleh `resolveAccess` di `@/lib/rbac`. Membership hanya berlaku jika `status = ACTIVE` dan organisasinya `APPROVED`.

| Peran         | Kondisi                                                                            | Izin                                                          |
| ------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Administrator | `isAdministrator = true`                                                           | `organization:review`, `organization:manage`, `user:manage`   |
| Trainer       | Membership `TRAINER`                                                               | `event:manage`, `assessment:manage`, `material:manage`        |
| Guru / Asesor | Membership `GURU` atau `ASESOR`                                                    | `event:manage`, `assessment:manage`, `trainer-request:create` |
| Peserta       | Tanpa membership aktif, atau organisasinya belum disetujui, ditolak, atau nonaktif | `event:join`, `material:enroll`                               |

Admin Organisasi bukan peran tersendiri: membership dengan `isAdmin = true` mendapat izin perannya ditambah `member:manage`, `organization:update`, dan `trainer-request:review` (lihat `permissionsOf`).

Label untuk UI tersedia di `roleLabels`, `organizationAdminLabel`, dan `accessLabel`. Tambahkan izin baru di `@/lib/rbac` bersama fiturnya, beserta unit test di `src/lib/rbac.test.ts`.

### Pengaman di production

- Isi `TRUSTED_PROXY_COUNT` dengan jumlah reverse proxy di depan aplikasi (Caddy saja = 1, Cloudflare + Caddy = 2), karena pembatasan percobaan login memakai IP dari `x-forwarded-for`.
- Isi `NEXT_PUBLIC_TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` sebelum `npm run build` untuk mengaktifkan Turnstile.
- Dengan `NODE_ENV=production` dan `BETTER_AUTH_URL` non-lokal, aplikasi menolak start bila `BETTER_AUTH_URL` bukan HTTPS, `DEMO_PASSWORD` terisi, atau secret auth, password database, dan kunci storage masih memakai nilai contoh.
- Header keamanan dikirim aplikasi (`src/lib/security-headers.ts`); CSP masih `Report-Only`.
- Kode organisasi berlaku 30 hari sejak dibuat.

## Upload file

File disimpan di object storage (bucket privat), bukan di PostgreSQL. Browser mengirim file langsung ke storage memakai URL sementara (5 menit):

1. `POST /api/files` dengan `{ name, contentType, size }`. Server mengecek login, tipe, dan ukuran, lalu membalas `file.id` dan `upload` (`method`, `url`, `headers`).
2. Browser mengirim `PUT` ke `upload.url` dengan body file dan header `Content-Type` yang sama.
3. `POST /api/files/{id}/complete`. Server menyalin unggahan ke key final baru (`files/...`, tanpa URL upload sehingga tidak bisa ditimpa), lalu mengecek ukuran, tipe, dan byte awal salinan itu; jika tidak cocok, file dihapus dan dibalas 400.
4. `GET /api/files/{id}` mengarahkan (302) ke URL download sementara. Selain pemilik dan Administrator, akses mengikuti pemakaian file: lampiran milestone, kiriman tugas, materi, avatar, dan templat sertifikat masing-masing punya aturan sendiri di route tersebut. File baru yang dipakai fitur lain harus ditambahkan aturannya di sana.

Tipe yang diterima: PDF, JPG, PNG, DOC/DOCX, PPT/PPTX, XLSX, dan MP4, maksimal 10 MB (`@/lib/validations/file`). File yang lebih besar memakai link YouTube/Google Drive. Ekstensi nama file harus cocok dengan tipenya.

Di kode server, pakai `@/lib/storage` (`createUploadUrl`, `createDownloadUrl`, `getObjectInfo`, `deleteObject`), jangan membuat klien S3 sendiri. SeaweedFS lokal sudah mengizinkan CORS; untuk R2/S3 di production, atur CORS bucket agar origin aplikasi boleh `PUT` dan `GET`. Record `PENDING` yang tidak pernah diselesaikan belum dibersihkan otomatis.

## API integrasi (`/api/v1`)

Endpoint untuk tim FOMO dan COMMIT. Dokumentasi OpenAPI ada di `/api/v1/openapi.json`.

- **Autentikasi:** header `Authorization: Bearer <API key>`. Key berawalan `bu_`; database hanya menyimpan hash SHA-256 dan 11 karakter awalnya.
- **Scope:** setiap endpoint berautentikasi membutuhkan scope sendiri (`apiScopes` di `@/lib/api/api-key`).
- **Rate limit:** default 60 request per menit per API key, bisa diubah per key. Setiap respons memuat `X-RateLimit-Limit`, `X-RateLimit-Remaining`, dan `X-RateLimit-Reset`; jika terlampaui, dibalas 429 dengan `Retry-After`.
- **Error:** semua error berbentuk `{ "error": { "code", "message" } }`.

| Endpoint                               | Scope                    | Fungsi                                                                              |
| -------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------- |
| `GET /api/v1/health`                   | `health:read`            | Cek koneksi dan API key                                                             |
| `GET /api/v1/openapi.json`             | -                        | Dokumentasi OpenAPI (publik)                                                        |
| `GET /api/v1/assessments/ui-ux`        | `assessments:ui-ux:read` | [Draft QA ekspor nilai tugas UI/UX untuk COMMIT](docs/commit-ui-ux-api.md)          |
| `GET /api/v1/assessments/ui-ux/rubric` | `assessments:ui-ux:read` | [Draft QA ekspor skor per kriteria rubrik](docs/commit-ui-ux-api.md#rincian-rubrik) |

| Script                                           | Fungsi                                                               |
| ------------------------------------------------ | -------------------------------------------------------------------- |
| `npm run api-key:create -- --name FOMO`          | Membuat API key (opsi `--scopes`, `--rate-limit`). Key tampil sekali |
| `npm run api-key:create -- --name FOMO --rotate` | Mengganti key lama dengan key baru                                   |
| `npm run api-key:revoke -- --name FOMO`          | Mencabut API key                                                     |

Endpoint baru dibuat di `src/app/api/v1/**/route.ts` dengan `withApiClient(scope, handler)` dari `@/lib/api/client`, scope baru ditambahkan ke `apiScopes`, dan endpoint-nya didaftarkan di `@/lib/api/openapi`.

## Development server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Email yang dikirim aplikasi (verifikasi, reset kata sandi) masuk ke Mailpit di [http://localhost:8025](http://localhost:8025).

## Pemeriksaan dan build

Jalankan lint, format, dan pemeriksaan tipe:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
```

`npm test` menjalankan unit test Vitest (`src/**/*.test.ts`). `typecheck` menjalankan `next typegen` sebelum `tsc --noEmit`, sehingga tipe route seperti `LayoutProps` tersedia pada clone baru. Gunakan `npm run format` untuk merapikan file dengan Prettier.

Bangun aplikasi untuk produksi:

```bash
npm run build
npm run start
```

Perintah `start` menjalankan hasil build lokal.

## Deployment

Repo ini belum memuat konfigurasi deployment. Yang dibutuhkan lingkungan staging atau production:

1. Node.js sesuai `.nvmrc`, PostgreSQL, bucket S3-compatible yang privat (R2 atau S3) dengan CORS untuk origin aplikasi, dan SMTP.
2. Semua variable di `.env.example`, dengan `BETTER_AUTH_SECRET` baru (`openssl rand -base64 32`) dan `BETTER_AUTH_URL` berisi alamat publik aplikasi. Kosongkan `DEMO_PASSWORD`.
3. `npm ci`, `npm run db:deploy`, `npm run db:seed` (membuat Administrator pertama), `npm run build`, lalu `npm run start`.
4. Reverse proxy harus menimpa header `x-forwarded-for` dari klien, karena pembatasan percobaan login memakainya.

Setiap rilis yang membawa migrasi baru perlu `npm run db:deploy` sebelum aplikasi dijalankan.

Periksa kondisi keamanan dependency:

```bash
npm audit
```

Laporan verifikasi fondasi awal (23 November 2026) tersimpan di [docs/frontend-verification.md](docs/frontend-verification.md) sebagai catatan historis.

## Konsistensi tim

- Versi Node.js dikunci di `.nvmrc` (22) dan `engines` (`^22.22.1`, hanya Node 22; 22.22.1 adalah minimum lint-staged) di `package.json`.
- Prettier (dengan `prettier-plugin-tailwindcss`) merapikan kode dan mengurutkan class Tailwind; `eslint-config-prettier` mencegah bentrok dengan ESLint.
- `npm ci` memasang git hook Husky: `pre-commit` menjalankan lint-staged (ESLint + Prettier pada file yang di-stage) dan `commit-msg` menjalankan Commitlint (Conventional Commits).
- GitHub Actions menjalankan lint, format check, typecheck, unit test, build, `npm audit`, pemeriksaan migrasi terhadap schema, Gitleaks, dan Semgrep pada setiap pull request; Dependabot memeriksa pembaruan dependency tiap minggu.
- Alur branch, commit, dan PR dijelaskan di [CONTRIBUTING.md](CONTRIBUTING.md).

## Komponen UI

Komponen bersama ada di `src/components/ui` (primitif shadcn/ui seperti `button`, `dialog`, `select`, `table`, dan `tabs`, serta komponen proyek seperti `event-card`, `milestone-card`, `rubric`, `stat-card`, dan `page-header`). Semuanya bisa dilihat di `/dev/ui` saat development. Periksa folder itu sebelum membuat komponen baru.

Token warna dan radius dipusatkan di `globals.css`; Inter dipetakan ke token font Tailwind. Tidak ada design system tambahan atau library UI kedua.

## Design token dan slicing

Sumber desain adalah file Figma `redesign`: page **Final** (frame desktop 1440×1024) dan page **Komponen**. Token di `src/app/globals.css` diambil dari collection variable **Lugina** dan text style `Lugina/*`. Collection "Supaste" di file Figma adalah sisa lama dan tidak dipakai. Untuk saat ini hanya ada mode terang.

| Jenis                      | Class Tailwind                                                                                                                                                                                                                   |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Warna semantik (shadcn)    | `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `border-input`, `bg-primary`, `text-destructive`                                                                                        |
| Palet                      | `primary-50…900`, `success-*`, `warning-*`, `danger-*` (50/200/500/700), `text-label`, `text-subtle`, `bg-overlay`                                                                                                               |
| Tone (badge/avatar/sampul) | `bg-tone-{blue,sage,peach,slate,lilac,sand}-bg` dengan `text-tone-…-fg`                                                                                                                                                          |
| Tipografi                  | `text-hero` 36, `text-display` 28, `text-stat` 26, `text-h2` 20, `text-h3` 15, `text-body` 13 (default body), `text-small` 12, `text-caption` 11, `text-overline` 11. Varian Medium/Strong memakai `font-medium`/`font-semibold` |
| Radius                     | `rounded-sm` 6, `rounded-md` 8, `rounded-lg` 10, `rounded-xl` 12, `rounded-2xl` 16, `rounded-full` untuk pill                                                                                                                    |
| Motion                     | `ease-standard`, `duration-(--duration-fast)` 150 ms, `--duration-base` 200 ms, `--duration-slow` 350 ms                                                                                                                         |

Radius Figma yang tidak ada di skala (misalnya 7, 9, 11) dibulatkan ke nilai terdekat. Spacing memakai skala 4px bawaan Tailwind.

### Aturan responsif

Frame Figma 1440 px adalah acuan desktop, bukan lebar tetap.

- Tulis class mobile-first: class dasar untuk HP, lalu `sm:` 640, `md:` 768, `lg:` 1024, `xl:` 1280, `2xl:` 1536.
- Jangan menyalin lebar/tinggi piksel dari Figma ke container. Pakai `w-full`, `max-w-*`, flex/grid, dan `min-h-*`.
- Sidebar berubah menjadi drawer (`Sheet`) di bawah `lg`. Grid kartu turun kolom di layar kecil. Tabel lebar dibungkus `overflow-x-auto`.
- Input dan textarea memakai `text-base` (16 px) di mobile dan `md:text-body` di desktop, supaya iOS tidak auto-zoom.
- Periksa setiap halaman di lebar 375, 768, 1366, 1440, dan 1920 px tanpa scroll horizontal.

## Batasan saat ini

- Satu akun hanya bisa menjadi anggota satu organisasi; Trainer atau Asesor lintas organisasi belum didukung.
- Survei milestone memakai survei bawaan aplikasi; integrasi survei eksternal dan SSO belum ada.
- API integrasi (`/api/v1`) baru menyediakan `health` dan dokumen OpenAPI.
- PDF memakai font standar, sehingga huruf di luar Latin dasar (misalnya "ễ") tercetak sebagai "?".
- File `PENDING` yang tidak pernah diselesaikan belum dibersihkan otomatis.
- Hanya mode terang.

## Lisensi

Proyek ini dirilis dengan lisensi [MIT](LICENSE).
