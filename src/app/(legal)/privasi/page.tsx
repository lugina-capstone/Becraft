import type { Metadata } from "next";

import {
  LegalDocument,
  type LegalSection,
} from "@/app/(legal)/_components/legal-document";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

const SECTIONS: LegalSection[] = [
  {
    title: "Data yang kami kumpulkan",
    paragraphs: [
      "Data akun: nama, alamat email, kata sandi dalam bentuk terenkripsi, foto profil, dan data profil lain yang Anda isi. Jika Anda masuk dengan Google, kami menerima nama dan email dari akun Google Anda.",
      "Data pembelajaran: organisasi dan peran Anda, acara yang diikuti atau dibuat, kelompok, karya dan berkas yang dikumpulkan, nilai dan umpan balik, jawaban survei, sertifikat, serta riwayat belajar.",
      "Data teknis: sesi masuk dan catatan aktivitas yang diperlukan untuk keamanan akun.",
    ],
  },
  {
    title: "Penggunaan data",
    paragraphs: [
      "Data dipakai untuk menjalankan akun, organisasi, acara, materi, penilaian, laporan, sertifikat, dan portofolio.",
      "Alamat email dipakai untuk mengirim email layanan, seperti verifikasi email, tautan atur ulang kata sandi, dan pemberitahuan terkait organisasi Anda.",
    ],
  },
  {
    title: "Siapa yang dapat melihat data Anda",
    paragraphs: [
      "Karya, nilai, dan progres Anda di suatu acara dapat dilihat oleh pembuat acara. Guru/Asesor dan Trainer lain di organisasi penyelenggara dapat melihat karya yang Anda kumpulkan untuk menilainya, serta sertifikat Anda di acara tersebut.",
      "Admin Organisasi dapat melihat daftar anggota dan peran di organisasinya. Anggota kelompok dapat melihat karya kelompoknya.",
      "Nama penilai tercatat pada setiap nilai dan tampil kepada peserta yang dinilai serta pembuat acara.",
      "Kami tidak menjual data pribadi dan tidak membagikannya kepada pihak lain untuk iklan.",
    ],
  },
  {
    title: "Penyimpanan dan keamanan",
    paragraphs: [
      "Berkas disimpan secara privat dan hanya dapat diakses lewat tautan sementara oleh pengguna yang berwenang. Kata sandi disimpan dalam bentuk terenkripsi dan tidak dapat dibaca oleh siapa pun, termasuk pengelola.",
    ],
  },
  {
    title: "Sertifikat",
    paragraphs: [
      "Sertifikat memuat nama Anda saat sertifikat terbit, judul acara, penyelenggara, dan nomor sertifikat. Sertifikat dapat dibuka oleh Anda dan oleh pengajar di organisasi penyelenggara acara.",
    ],
  },
  {
    title: "Hak Anda",
    paragraphs: [
      "Anda dapat melihat dan memperbarui data profil, mengganti kata sandi, keluar dari organisasi, dan menghapus akun kapan saja.",
      "Setelah akun dihapus, data pribadi dihapus permanen dan email dapat dipakai mendaftar lagi. Data acara dan penilaian tetap tersimpan di organisasi terkait tanpa identitas Anda.",
    ],
  },
  {
    title: "Perubahan kebijakan",
    paragraphs: [
      "Kebijakan ini dapat diperbarui sewaktu-waktu. Tanggal pembaruan terakhir tercantum di bagian atas halaman ini.",
    ],
  },
  {
    title: "Kontak",
    paragraphs: [
      "Pertanyaan tentang privasi dapat disampaikan kepada pengelola Becraft.",
    ],
  },
];

export default function PrivasiPage() {
  return (
    <LegalDocument
      title="Kebijakan Privasi"
      updatedAt="10 Desember 2026"
      sections={SECTIONS}
    />
  );
}
