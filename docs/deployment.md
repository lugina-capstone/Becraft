# Skrip deploy, backup, dan konfigurasi server

Runbook production (arsitektur, variabel, rilis manual, pemantauan) ada di [`DEPLOYMENT.md`](../DEPLOYMENT.md). Halaman ini melengkapinya dengan rujukan skrip di `scripts/`, endpoint cek kesehatan, serta contoh konfigurasi systemd dan Caddy. Contoh variabel production ada di [`.env.production.example`](../.env.production.example); nilai rahasia tidak pernah ditulis di repo.

## Menjalankan aplikasi

Aplikasi dijalankan oleh layanan systemd `becraft`. Contoh unit (`/etc/systemd/system/becraft.service`) sebagai pembanding dengan yang terpasang di VPS:

```ini
[Unit]
Description=Becraft
After=network.target postgresql.service

[Service]
Type=simple
User=deploy
WorkingDirectory=/opt/becraft
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/npm run start -- --hostname 127.0.0.1
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

`--hostname 127.0.0.1` membuat aplikasi hanya bisa dijangkau lewat Caddy, bukan langsung dari internet di port 3000. Next.js membaca `.env` dari `WorkingDirectory`.

## Reverse proxy (Caddy)

```caddyfile
becraft.esalab.tech {
	encode zstd gzip

	reverse_proxy 127.0.0.1:3000 {
		header_up X-Forwarded-For {remote_host}
		header_up X-Real-IP {remote_host}
	}
}
```

Dua baris `header_up` itu wajib. Pembatasan percobaan masuk, daftar, dan OTP memakai alamat IP dari `x-forwarded-for` (`src/lib/auth-rate-limit.ts`). Bila nilai kiriman klien diteruskan apa adanya, penyerang bisa mengganti header itu di tiap permintaan dan melewati batas percobaan.

Bila domain nanti dialihkan lewat proxy Cloudflare, `{remote_host}` akan berisi IP Cloudflare. Saat itu Caddy perlu `trusted_proxies` berisi rentang IP Cloudflare dan `{client_ip}` sebagai gantinya, dan port 80/443 dibatasi hanya untuk IP Cloudflare di firewall.

## Deploy rilis baru

`scripts/deploy.sh` mengotomatiskan urutan di bagian "Rilis manual" runbook. Pemeriksaan sebelum rilis di runbook (revisi yang disetujui, CI hijau, backup sebelum migrasi) tetap dilakukan PIC.

```bash
cd /opt/becraft
RESTART_CMD='sudo systemctl restart becraft' ./scripts/deploy.sh
```

Skrip berhenti di langkah pertama yang gagal. Urutannya: `git fetch` dan fast-forward ke `origin/main`, `npm ci`, `npm run db:deploy`, `npm run build`, restart, lalu menunggu `/api/health` sehat.

| Variabel         | Default                            | Keterangan                    |
| ---------------- | ---------------------------------- | ----------------------------- |
| `RESTART_CMD`    | wajib diisi                        | Perintah restart layanan      |
| `APP_DIR`        | folder repo tempat skrip berada    | Folder aplikasi               |
| `BRANCH`         | `main`                             | Branch yang di-deploy         |
| `HEALTH_URL`     | `http://127.0.0.1:3000/api/health` | Alamat cek kesehatan          |
| `HEALTH_TIMEOUT` | `60`                               | Detik menunggu aplikasi sehat |

Catatan:

- `npm run build` menimpa folder `.next` yang sedang dipakai, jadi ada jeda singkat sampai restart selesai. Deploy di luar jam pemakaian.
- Skrip menolak jalan bila ada perubahan lokal pada berkas yang dilacak git.
- Bila build gagal, aplikasi lama tetap berjalan tetapi migrasi sudah diterapkan. Tulis migrasi yang tetap cocok dengan versi kode sebelumnya (tambah kolom dulu, hapus di rilis berikutnya).

## Cek kesehatan

`GET /api/health` tidak butuh login atau kunci API.

| Kondisi                          | Status | Body                 |
| -------------------------------- | ------ | -------------------- |
| Aplikasi dan database terjangkau | 200    | `{"status":"ok"}`    |
| Database tidak terjangkau        | 503    | `{"status":"error"}` |

Detail error hanya masuk log server. Arahkan pemantau uptime ke `https://becraft.esalab.tech/api/health`. `GET /api/v1/health` adalah endpoint lain, untuk klien API integrasi dengan kunci API.

## Rollback

```bash
cd /opt/becraft
git log --oneline -5              # cari commit sebelum rilis yang bermasalah
git checkout <commit-sebelumnya>
npm ci
npm run build
sudo systemctl restart becraft
curl -fsS http://127.0.0.1:3000/api/health
```

Koordinasikan rollback dengan PIC seperti di runbook. Rollback kode tidak membatalkan migrasi, dan restore database production hanya dengan persetujuan eksplisit. Setelah masalah beres, kembali ke `main` dengan `git checkout main` sebelum deploy berikutnya.

## Backup database

Backup harian yang sudah berjalan hanya menyimpan salinan di VPS. `scripts/backup-db.sh` menambah salinan di luar VPS: skrip ini membuat `pg_dump` format custom (terkompresi), memeriksa berkasnya bisa dibaca, mengunggahnya ke bucket di luar VPS, lalu menghapus salinan lokal yang lebih tua dari masa retensi. Butuh `pg_dump` 17 dan AWS CLI di VPS.

Pakai bucket R2 terpisah (mis. `becraft-backup`) dengan token yang hanya berlaku untuk bucket itu, bukan bucket dan token aplikasi.

| Variabel                      | Default                | Keterangan                                      |
| ----------------------------- | ---------------------- | ----------------------------------------------- |
| `DATABASE_URL`                | wajib diisi            | Sama dengan `.env` aplikasi                     |
| `BACKUP_DIR`                  | `/var/backups/becraft` | Folder lokal, izin hanya untuk pemilik          |
| `BACKUP_RETENTION_DAYS`       | `14`                   | Retensi salinan lokal                           |
| `BACKUP_S3_BUCKET`            | kosong                 | Kosong berarti tidak diunggah (ada peringatan)  |
| `BACKUP_S3_ENDPOINT`          |                        | `https://<account-id>.r2.cloudflarestorage.com` |
| `BACKUP_S3_ACCESS_KEY_ID`     |                        | Token khusus bucket backup                      |
| `BACKUP_S3_SECRET_ACCESS_KEY` |                        |                                                 |

Retensi di bucket diatur lewat Object Lifecycle Rule di dashboard R2 (hapus objek berumur lebih dari 14 hari), bukan oleh skrip.

Siapkan folder backup, berkas log, dan berkas variabel sekali saja, dengan pemilik user deploy:

```bash
sudo install -d -m 700 -o deploy -g deploy /var/backups/becraft /etc/becraft
sudo install -m 600 -o deploy -g deploy /dev/null /var/log/becraft-backup.log
sudo install -m 600 -o deploy -g deploy /dev/null /etc/becraft/backup.env
```

Isi variabel di `/etc/becraft/backup.env`, lalu jadwalkan tiap hari pukul 02.00 WIB di crontab user deploy:

```cron
0 2 * * * set -a && . /etc/becraft/backup.env && /opt/becraft/scripts/backup-db.sh >> /var/log/becraft-backup.log 2>&1
```

Berkas di R2 bukan backup dari dirinya sendiri: berkas unggahan pengguna di `becraft-production` perlu perlindungan terpisah bila dibutuhkan.

## Uji pemulihan

Backup baru dianggap sah setelah pernah dipulihkan. Lakukan sebulan sekali ke database uji:

```bash
sudo -u postgres createdb -O becraft_user becraft_restore_test
RESTORE_DATABASE_URL='postgresql://becraft_user:<password>@localhost:5432/becraft_restore_test' \
  ./scripts/restore-db.sh /var/backups/becraft/becraft-<waktu>.dump
psql '<url database uji>' -c 'select count(*) from users'
sudo -u postgres dropdb becraft_restore_test
```

`scripts/restore-db.sh` menghapus schema `public` di database tujuan lalu mengisinya dari berkas backup dalam satu transaksi, sehingga tabel atau relasi dari migrasi yang lebih baru tidak tertinggal. Bila tujuannya sama dengan `DATABASE_URL` (dari environment atau `.env` aplikasi), skrip menolak kecuali `CONFIRM_RESTORE_PRODUCTION=ya`; hentikan aplikasi lebih dulu.
