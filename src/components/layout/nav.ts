import {
  BookOpenIcon,
  BrainIcon,
  Building2Icon,
  CalendarDaysIcon,
  ChartLineIcon,
  ClipboardCheckIcon,
  CompassIcon,
  FolderOpenIcon,
  GraduationCapIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  PanelsTopLeftIcon,
  PenToolIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import type { Access } from "@/lib/rbac";

type NavItem = { label: string; href: string; icon: LucideIcon };
type NavSection = { label: string; items: NavItem[] };

const PESERTA_NAV: NavSection[] = [
  {
    label: "Ruang belajar",
    items: [
      { label: "Jelajah", href: "/jelajah", icon: CompassIcon },
      { label: "Beranda", href: "/beranda", icon: LayoutDashboardIcon },
      { label: "Portofolio", href: "/portofolio", icon: FolderOpenIcon },
    ],
  },
  {
    label: "Akun",
    items: [{ label: "Profil", href: "/profil", icon: UserRoundIcon }],
  },
];

const ADMINISTRATOR_NAV: NavSection[] = [
  {
    label: "Administrasi",
    items: [
      { label: "Beranda", href: "/admin", icon: LayoutDashboardIcon },
      {
        label: "Persetujuan",
        href: "/admin/persetujuan",
        icon: ShieldCheckIcon,
      },
      { label: "Organisasi", href: "/admin/organisasi", icon: Building2Icon },
      { label: "Pengguna", href: "/admin/pengguna", icon: UsersIcon },
    ],
  },
];

const ORGANIZATION_SECTION: NavSection = {
  label: "Organisasi",
  items: [
    { label: "Beranda Organisasi", href: "/organisasi", icon: LandmarkIcon },
    {
      label: "Profil organisasi",
      href: "/organisasi/profil",
      icon: Building2Icon,
    },
    { label: "Anggota", href: "/organisasi/anggota", icon: UsersIcon },
    {
      label: "Acara organisasi",
      href: "/organisasi/acara",
      icon: CalendarDaysIcon,
    },
    {
      label: "Materi organisasi",
      href: "/organisasi/materi",
      icon: BookOpenIcon,
    },
  ],
};

function workspaceNav(isTrainer: boolean): NavSection {
  return {
    label: "Ruang kerja",
    items: [
      { label: "Beranda", href: "/ruang-kerja", icon: LayoutDashboardIcon },
      {
        label: "Acara Saya",
        href: "/ruang-kerja/acara",
        icon: CalendarDaysIcon,
      },
      ...(isTrainer
        ? [{ label: "Materi", href: "/ruang-kerja/materi", icon: BookOpenIcon }]
        : []),
      { label: "Peserta Acara", href: "/ruang-kerja/peserta", icon: UsersIcon },
      {
        label: "Tugas & Penilaian",
        href: "/ruang-kerja/tugas",
        icon: ClipboardCheckIcon,
      },
      { label: "Laporan", href: "/ruang-kerja/laporan", icon: ChartLineIcon },
      {
        label: "Technostress",
        href: "/ruang-kerja/technostress",
        icon: BrainIcon,
      },
      {
        label: "UKK",
        href: "/ruang-kerja/ukk",
        icon: GraduationCapIcon,
      },
      {
        label: "Asesmen UI/UX",
        href: "/ruang-kerja/asesmen-ui-ux",
        icon: PenToolIcon,
      },
    ],
  };
}

const LIBRARY_SECTION: NavSection = {
  label: "Pustaka",
  items: [
    {
      label: "Galeri Karya",
      href: "/ruang-kerja/galeri",
      icon: PanelsTopLeftIcon,
    },
    {
      label: "Rubrik Penilaian",
      href: "/ruang-kerja/rubrik",
      icon: ListChecksIcon,
    },
    // Menu "Survei" (Figma) ditambahkan lagi saat halaman /ruang-kerja/survei dibuat.
  ],
};

/** Menu sidebar sesuai Figma: Peserta, Guru/Asesor, Trainer, Admin Organisasi, Administrator. */
function navFor({ role, isOrganizationAdmin }: Access): NavSection[] {
  if (role === "PESERTA") return PESERTA_NAV;
  if (role === "ADMINISTRATOR") return ADMINISTRATOR_NAV;
  return [
    workspaceNav(role === "TRAINER"),
    LIBRARY_SECTION,
    ...(isOrganizationAdmin ? [ORGANIZATION_SECTION] : []),
    {
      label: "Akun",
      items: [
        { label: "Profil", href: "/ruang-kerja/profil", icon: UserRoundIcon },
      ],
    },
  ];
}

/** Item aktif = href terpanjang yang menjadi awalan pathname (termasuk sub-rute peserta). */
function activeHref(sections: NavSection[], pathname: string) {
  const hrefs = sections.flatMap((section) =>
    section.items.map((item) => item.href),
  );
  const direct = hrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
  if (direct) return direct;
  if (
    (pathname === "/acara" || pathname.startsWith("/acara/")) &&
    hrefs.includes("/beranda")
  ) {
    return "/beranda";
  }
  if (
    (pathname === "/sertifikat" ||
      pathname.startsWith("/sertifikat/") ||
      pathname === "/materi" ||
      pathname.startsWith("/materi/")) &&
    hrefs.includes("/portofolio")
  ) {
    return "/portofolio";
  }
  return undefined;
}

export { navFor, activeHref, type NavItem, type NavSection };
