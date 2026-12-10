import type { Metadata } from "next";

import {
  LegalDocument,
  type LegalSection,
} from "@/app/(legal)/_components/legal-document";

export const metadata: Metadata = { title: "Ketentuan Layanan" };

const SECTIONS: LegalSection[] = [
  {
    title: "Penerimaan ketentuan",
    paragraphs: [
      "Becraft adalah platform pembelajaran berbasis proyek yang dikembangkan oleh Lab Riset ESA, Universitas Telkom. Dengan membuat akun atau memakai Becraft, Anda menyetujui Ketentuan Layanan ini dan Kebijakan Privasi. Jika tidak setuju, jangan memakai Becraft.",
    ],
  },
  {
    title: "Akun",
    paragraphs: [
      "Anda wajib mendaftar dengan data yang benar dan memverifikasi alamat email sebelum akun dapat dipakai. Anda dapat masuk dengan email dan kata sandi atau dengan akun Google.",
      "Jaga kerahasiaan kata sandi Anda. Semua aktivitas di akun Anda menjadi tanggung jawab Anda. Akun dikunci sementara setelah beberapa kali gagal masuk untuk melindungi keamanannya.",
    ],
  },
  {
    title: "Peran pengguna",
    paragraphs: [
      "Setiap akun memiliki peran: Peserta, Guru/Asesor, Trainer, atau Admin Organisasi. Peran menentukan apa yang dapat Anda lakukan, misalnya mengikuti acara, membuat acara dan materi, menilai karya, atau mengelola anggota organisasi.",
      "Pengajuan peran Trainer ditinjau oleh pengelola Becraft dan dapat disetujui atau ditolak.",
    ],
  },
  {
    title: "Organisasi",
    paragraphs: [
      "Pendaftaran organisasi ditinjau oleh pengelola Becraft sebelum aktif. Anggota bergabung memakai kode organisasi.",
      "Admin Organisasi bertanggung jawab atas anggota, peran anggota, kode organisasi, serta acara dan materi yang dibuat di organisasinya. Admin Organisasi dapat mengeluarkan anggota, dan anggota dapat keluar dari organisasi.",
    ],
  },
  {
    title: "Acara, materi, dan pengumpulan karya",
    paragraphs: [
      "Pengajar membuat acara berisi milestone, rubrik penilaian, dan materi. Peserta mendaftar ke acara secara perorangan atau berkelompok, lalu mengumpulkan karya untuk setiap milestone sesuai tenggat yang ditetapkan pembuat acara.",
      "Karya yang dikumpulkan harus hasil kerja Anda atau kelompok Anda sendiri. Pembuat acara dapat menutup atau mengarsipkan acara.",
    ],
  },
  {
    title: "Penilaian",
    paragraphs: [
      "Karya dinilai berdasarkan rubrik acara oleh Guru/Asesor atau Trainer di organisasi penyelenggara, termasuk pengajar yang bukan pembuat acara. Nama penilai tercatat pada setiap nilai dan dapat dilihat peserta.",
      "Penilai dapat meminta revisi. Nilai yang sudah dikirim menjadi nilai resmi untuk pengumpulan tersebut.",
    ],
  },
  {
    title: "Sertifikat dan portofolio",
    paragraphs: [
      "Sertifikat terbit setelah seluruh syarat acara terpenuhi, termasuk nilai minimum yang ditetapkan pembuat acara. Setiap sertifikat memiliki nomor unik dan memuat nama Anda saat sertifikat terbit.",
      "Karya, nilai, dan sertifikat Anda dirangkum di halaman portofolio.",
    ],
  },
  {
    title: "Konten dan karya",
    paragraphs: [
      "Karya yang Anda unggah tetap milik Anda. Anda memberi izin kepada Becraft untuk menyimpan dan menampilkannya kepada pihak yang berwenang, seperti pengajar di organisasi penyelenggara acara.",
      "Dilarang mengunggah konten yang melanggar hukum, hak cipta pihak lain, atau norma kesusilaan, serta berkas yang membahayakan keamanan sistem. Konten yang melanggar dapat dihapus dan akun dapat dibatasi.",
    ],
  },
  {
    title: "Penghapusan akun",
    paragraphs: [
      "Anda dapat menghapus akun kapan saja dari halaman profil. Data pribadi dihapus permanen, sedangkan data acara dan penilaian tetap tersimpan di organisasi terkait tanpa identitas Anda.",
    ],
  },
  {
    title: "Ketersediaan layanan",
    paragraphs: [
      "Becraft disediakan sebagaimana adanya untuk kegiatan pembelajaran. Kami berupaya menjaga layanan tetap tersedia, tetapi tidak menjamin layanan bebas gangguan.",
    ],
  },
  {
    title: "Perubahan ketentuan",
    paragraphs: [
      "Ketentuan ini dapat diperbarui sewaktu-waktu. Tanggal pembaruan terakhir tercantum di bagian atas halaman ini.",
    ],
  },
  {
    title: "Kontak",
    paragraphs: [
      "Pertanyaan tentang ketentuan ini dapat disampaikan kepada pengelola Becraft.",
    ],
  },
];

export default function KetentuanPage() {
  return (
    <LegalDocument
      title="Ketentuan Layanan"
      updatedAt="10 Desember 2026"
      sections={SECTIONS}
    />
  );
}
