import type { LandingObjectName } from "./objects";

export const NAV_LINKS = [
  { href: "#gabung", label: "Cara kerja" },
  { href: "#peran", label: "Untuk siapa" },
  { href: "#fitur", label: "Fitur" },
];

export const HERO_PROMPTS = [
  "Gabung ke acara baru",
  "Kumpulkan karya milestone 2",
  "Lihat nilai dan umpan balik",
  "Unduh sertifikat saya",
];

export const STATEMENT =
  "Becraft adalah ruang belajar berbasis proyek. Ikuti acara, kerjakan tiap milestone, terima nilai dan umpan balik, lalu bawa pulang portofolio dan sertifikat.";

type Tone = "blue" | "sun" | "apricot" | "iris" | "mint" | "navy";

export const TONE_CLASS: Record<Tone, string> = {
  blue: "bg-primary-100",
  sun: "bg-landing-sun",
  apricot: "bg-landing-apricot",
  iris: "bg-landing-iris",
  mint: "bg-landing-mint",
  navy: "bg-primary-900",
};

export const CHIPS: {
  title: string;
  note: string;
  tone: Tone;
  object: LandingObjectName;
}[] = [
  { title: "Acara", note: "Proyek terjadwal", tone: "blue", object: "acara" },
  {
    title: "Milestone",
    note: "Langkah bertahap",
    tone: "sun",
    object: "milestone",
  },
  {
    title: "Rubrik",
    note: "Penilaian 1 sampai 5",
    tone: "apricot",
    object: "rubrik",
  },
  { title: "Materi", note: "Bahan belajar", tone: "iris", object: "materi" },
  {
    title: "Sertifikat",
    note: "Terbit otomatis",
    tone: "mint",
    object: "sertifikat",
  },
  {
    title: "Portofolio",
    note: "Kumpulan karya",
    tone: "blue",
    object: "portofolio",
  },
  { title: "Laporan", note: "Rekap nilai", tone: "sun", object: "laporan" },
  {
    title: "Survei",
    note: "Refleksi milestone",
    tone: "apricot",
    object: "survei",
  },
];

export const ROLES: {
  title: string;
  note: string;
  tone: Tone;
  object: LandingObjectName;
}[] = [
  {
    title: "Peserta",
    note: "Ikut acara, kumpulkan karya, bangun portofolio",
    tone: "blue",
    object: "peserta",
  },
  {
    title: "Guru / Asesor",
    note: "Buat acara, nilai dengan rubrik, unduh laporan",
    tone: "mint",
    object: "pengajar",
  },
  {
    title: "Trainer",
    note: "Susun materi dan lampirkan ke acara",
    tone: "apricot",
    object: "materi",
  },
  {
    title: "Admin organisasi",
    note: "Kelola anggota, peran, dan kode organisasi",
    tone: "iris",
    object: "organisasi",
  },
];

export const FEATURES: {
  title: string;
  body: string;
  tone: Tone;
  object: LandingObjectName;
}[] = [
  {
    title: "Acara",
    body: "Wizard lima langkah untuk menyusun proyek, milestone, rubrik, dan sertifikat.",
    tone: "navy",
    object: "acara",
  },
  {
    title: "Penilaian",
    body: "Rubrik, catatan, draf nilai, dan permintaan revisi.",
    tone: "blue",
    object: "rubrik",
  },
  {
    title: "Sertifikat",
    body: "Templat bawaan atau unggahan sendiri, lengkap dengan tanda tangan.",
    tone: "sun",
    object: "sertifikat",
  },
  {
    title: "Materi",
    body: "Bahan belajar bertahap yang bisa dilampirkan ke acara.",
    tone: "iris",
    object: "materi",
  },
  {
    title: "Portofolio",
    body: "Galeri karya terbaik dari setiap acara.",
    tone: "mint",
    object: "portofolio",
  },
  {
    title: "Laporan",
    body: "Rekap nilai dan berita acara yang siap diunduh.",
    tone: "apricot",
    object: "laporan",
  },
];

export const FOOTER_COLUMNS = [
  {
    title: "Produk",
    links: [
      { href: "#fitur", label: "Acara" },
      { href: "#fitur", label: "Materi" },
      { href: "#fitur", label: "Sertifikat" },
      { href: "#fitur", label: "Portofolio" },
    ],
  },
  {
    title: "Peran",
    links: [
      { href: "#peran", label: "Peserta" },
      { href: "#peran", label: "Guru / Asesor" },
      { href: "#peran", label: "Trainer" },
      { href: "#peran", label: "Admin organisasi" },
    ],
  },
  {
    title: "Lainnya",
    links: [
      { href: "/ketentuan", label: "Ketentuan" },
      { href: "/privasi", label: "Privasi" },
    ],
  },
];
