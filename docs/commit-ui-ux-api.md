# API asesmen UI/UX untuk COMMIT

Draft untuk pengujian dengan data sintetis, belum menjadi kontrak final. COMMIT
membaca nilai dari API Becraft; COMMIT tidak perlu akses ke database Becraft.
Endpoint ini tidak membaca data survei Svara.

## Permintaan

```http
GET /api/v1/assessments/ui-ux?eventId=event_fixture&limit=20
Authorization: Bearer <API key COMMIT QA>
```

`eventId` wajib. `assignmentId` opsional dan berarti ID milestone Becraft, bukan
assignment Svara. `limit` default 100, maksimum 200. Jika ada
`pagination.nextCursor`, kirim nilainya sebagai `cursor` dengan filter yang sama.
Pagination bukan snapshot lintas permintaan.

```json
{
  "status": "draft",
  "data": [
    {
      "participantRef": "p_abcdefghijklmnop",
      "eventId": "event_fixture",
      "eventName": "Lokakarya Wireframe",
      "assignmentId": "task_fixture",
      "assignmentName": "Rancangan awal",
      "score": 80,
      "kkm": null,
      "assignedAt": null
    }
  ],
  "pagination": { "nextCursor": null }
}
```

- Satu baris per peserta dan milestone. `score` adalah nilai tugas skala 0–100
  dari kiriman terbaru yang sudah dinilai. Jika revisi terbaru belum dinilai,
  nilai lama tidak dikirim.
- `kkm` adalah KKM acara, hanya dikirim bila grant mengizinkan. `assignedAt`
  selalu `null` karena belum ada sumber tanggal pemberian tugas yang disepakati.
- Kelompokkan dengan pasangan `eventId` dan `participantRef`. Referensi ini harus
  diprovisikan untuk konsumen dan acara, bukan diturunkan dari ID akun atau
  identitas siswa. Cocok lintas acara atau sistem belum menjadi kontrak.
- Tidak mengekspor nama, email, kelas, jawaban survei, skor per kriteria rubrik,
  artefak tugas, atau nilai akhir acara. Gunakan judul acara dan tugas sintetis
  yang tidak memuat identitas.
- `400` untuk kueri/cursor tidak valid, `401` untuk key tidak valid, `403` untuk
  scope yang salah, `404` untuk acara yang tidak tersedia atau tidak diizinkan,
  dan `429` ketika rate limit tercapai. Skema tersedia di `/api/v1/openapi.json`.

## Menyiapkan QA

1. Gunakan database QA terpisah dengan acara UI/UX terbit (`field_uiux`),
   organisasi aktif, dan peserta sintetis yang terdaftar dan sudah dinilai.
2. Buat key di database QA dengan
   `npm run api-key:create -- --name COMMIT-QA --scopes assessments:ui-ux:read`.
   Catat `ApiClient.id` untuk `COMMIT-QA` dari DB QA. Kirim token lewat jalur aman,
   bukan Git, frontend, atau dokumentasi.
3. Isi `UI_UX_DRAFT_GRANTS` di environment server Becraft. Gunakan array JSON,
   dengan satu entri per pasangan `clientId` dan `eventId`, misalnya:

   ```json
   [
     {
       "clientId": "qa_api_client_id",
       "organizationId": "org_fixture",
       "eventId": "event_fixture",
       "expiresAt": "2026-12-31T00:00:00Z",
       "includeEventKkm": false,
       "roster": [
         {
           "userId": "internal_qa_user_id",
           "participantRef": "p_abcdefghijklmnop"
         }
       ]
     }
   ]
   ```

   Ganti ID contoh dan tanggal kedaluwarsa dengan nilai QA. Tanpa grant valid,
   akses ditolak. Draft menolak ekspor saat `NODE_ENV=production`, termasuk
   pada deployment QA yang dijalankan dengan `next start`. Untuk tes lokal
   gunakan `npm run dev`; jangan buka dev server ke internet.

4. Uji dengan key yang diizinkan lalu pastikan key tanpa scope atau acara di luar
   grant ditolak. Tes PostgreSQL opsional memakai `PHASE4_TEST_DATABASE_URL` yang
   menunjuk database lokal khusus `becraft_phase4_test` dengan migrasi Becraft
   sudah diterapkan, lalu jalankan `npm test`.

Sebelum dipakai dengan data sungguhan, sepakati dengan tim COMMIT apakah cukup
nilai total atau butuh skor per kriteria rubrik, cara pencocokan identitas
pseudonim, kebutuhan KKM, dan cakupan acara selesai. Akses data nyata dan
aktivasi production belum menjadi bagian dari draft ini.
