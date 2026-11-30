# Panduan kontribusi

Panduan ini berlaku untuk semua perubahan di Becraft. Gambaran proyek, struktur folder, dan penjelasan tiap subsistem ada di [README](README.md).

## Persiapan

1. Gunakan Node.js sesuai `.nvmrc` (`nvm use`) dan npm. Jangan memakai package manager lain; `package-lock.json` harus tetap konsisten.
2. Jalankan `npm ci`. Script `prepare` memasang git hook Husky, dan `postinstall` membuat Prisma Client.
3. Salin `.env.example` ke `.env`, isi `ADMIN_PASSWORD` (dan `DEMO_PASSWORD` untuk data demo), lalu jalankan `npm run db:up`, `npm run db:migrate`, dan `npm run db:seed` (butuh Docker).
4. Jalankan `npm run dev` dan buka `http://localhost:3000`. Akun demo dan skenario uji per peran ada di [docs/skenario-uji.md](docs/skenario-uji.md).

Jangan pernah meng-commit `.env` atau kredensial apa pun.

## Alur kerja

1. Buat branch dari `main` dengan format `<tipe>/<deskripsi-singkat>`, misalnya `feat/login-page` atau `fix/navbar-overflow`.
2. Commit memakai [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `style:`, `test:`. Scope opsional, misalnya `feat(auth): ...`. Baris judul maksimal 100 karakter.
3. Buka pull request ke `main` dan isi template PR (ringkasan, frame Figma, screenshot desktop dan mobile untuk perubahan tampilan). CI harus hijau dan minimal satu reviewer menyetujui sebelum merge.
4. Jangan push langsung ke `main`.

## Konvensi kode

Baca dulu panduan Next.js yang relevan di `node_modules/next/dist/docs/` sebelum menulis kode: versi yang dipakai punya perubahan API dan konvensi (lihat `AGENTS.md`).

- **UI:** pakai komponen `src/components/ui` dan token tema di `src/app/globals.css`. Jangan hardcode warna, radius, atau font. Ikon memakai `lucide-react`. Lihat "Design token dan slicing" di README.
- **Responsif:** tulis class mobile-first, jangan menyalin lebar piksel dari Figma, dan cek di lebar 375, 768, 1366, 1440, dan 1920 px. Lihat "Aturan responsif" di README.
- **Otorisasi:** setiap page, Server Action, dan Route Handler yang butuh login memanggil `requireUser`/`requirePermission` dari `@/lib/session` (atau `hasPermission` dari `@/lib/rbac` di Route Handler). Batasi juga data menurut organisasi dan kepemilikan acara. Jangan mengandalkan `src/proxy.ts` atau pengecekan di UI. Lihat "Autentikasi dan RBAC" di README.
- **File:** upload dan download memakai `@/lib/storage` dengan URL sementara; bucket tidak pernah publik. File yang dipakai fitur baru harus punya aturan akses di `src/app/api/files/[id]/route.ts`. Lihat "Upload file" di README.
- **API integrasi:** Route Handler di `src/app/api/v1` dibungkus `withApiClient(scope, handler)` dan didaftarkan di `@/lib/api/openapi`. Lihat "API integrasi" di README.
- **Validasi:** input form dan Server Action divalidasi dengan skema Zod di `@/lib/validations`.
- **State tampilan:** tangani empty, loading (`loading.tsx` atau `<Suspense>`), dan error state untuk halaman baru.
- **Bahasa:** teks antarmuka, komentar, dan dokumentasi memakai Bahasa Indonesia.

## Perubahan database

1. Ubah `prisma/schema.prisma`, lalu jalankan `npm run db:migrate -- --name <deskripsi>` dan commit folder migrasinya.
2. Jangan mengubah migrasi yang sudah ada di `main`; buat migrasi baru.
3. Kolom baru pada tabel yang sudah berisi data harus punya nilai default atau bisa kosong, supaya data lama tetap berlaku.
4. Sebutkan di deskripsi PR bahwa ada migrasi, karena lingkungan tujuan perlu `npm run db:deploy` (atau `npm run db:migrate` di lokal) setelah merge.
5. Perbarui data demo di `prisma/seed-demo*.ts` dan `docs/skenario-uji.md` bila fitur baru butuh contoh data.

## Pengujian

- Unit test memakai Vitest dan diletakkan di samping modulnya (`src/**/*.test.ts`). Aturan bisnis baru di `src/lib` (izin, status acara, penilaian, sertifikat) disertai test.
- Perubahan tampilan diperiksa manual di browser dengan akun demo yang sesuai perannya, termasuk akun dari organisasi lain untuk memastikan data tidak bocor antar-organisasi.

## Pemeriksaan otomatis

| Kapan        | Yang dijalankan                                                                        |
| ------------ | -------------------------------------------------------------------------------------- |
| `pre-commit` | ESLint dan Prettier pada file yang di-stage (lint-staged)                              |
| `commit-msg` | Commitlint (Conventional Commits)                                                      |
| Pull request | Prisma validate, lint, format check, typecheck, unit test, dan build di GitHub Actions |

Jalankan manual sebelum push:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Gunakan `npm run format` untuk merapikan seluruh file.

## Dokumentasi

Perbarui README bila perubahan Anda menambah environment variable, script npm, model database, izin, atau subsistem baru.

## Lisensi

Proyek ini berlisensi [MIT](LICENSE). Dengan mengirim kontribusi, Anda setuju kontribusi tersebut dirilis dengan lisensi yang sama.
