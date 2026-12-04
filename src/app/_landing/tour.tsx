import type { ReactNode } from "react";
import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { JOIN_AS, TONE_CLASS } from "./content";
import { LandingObject } from "./objects";

function Banner({
  tone,
  label,
  children,
}: {
  tone: "b-sand" | "b-blue" | "b-sage";
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("banner rv", tone)}>
      <i className="orb" />
      <i className="orb o2" />
      <small>{label}</small>
      <h2>{children}</h2>
    </div>
  );
}

function Feature({
  title,
  flip,
  vizClassName,
  children,
}: {
  title: string;
  flip?: boolean;
  vizClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("feat", flip && "flip")}>
      <div className="rv">
        <h3>{title}</h3>
      </div>
      <div className={cn("viz rv d1", vizClassName)} aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

function Pointer({ label, className }: { label: string; className: string }) {
  return (
    <div className={cn("cursor", className)}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 3l16 7-7 2-2 7z" />
      </svg>
      <span>{label}</span>
    </div>
  );
}

const RUBRIC = [
  ["Kesesuaian", 5],
  ["Kerapian", 4],
  ["Kreativitas", 4],
] as const;

const EVENTS = [
  {
    mode: "Perorangan",
    title: "Desain Identitas Visual",
    milestones: 4,
    tag: "bg-primary-100 text-primary-600",
  },
  {
    mode: "Kelompok",
    title: "Aplikasi Perpustakaan Digital",
    milestones: 3,
    tag: "bg-tone-sand-bg text-tone-sand-fg",
  },
  {
    mode: "Perorangan",
    title: "Pameran Karya Akhir Semester",
    milestones: 5,
    tag: "bg-tone-sage-bg text-tone-sage-fg",
  },
];

export function LandingTour() {
  return (
    <>
      <main id="tour">
        <section className="act" id="gabung">
          <div className="wrap">
            <Banner tone="b-sand" label="Gabung">
              Satu ruang untuk peserta yang belajar dan pengajar yang
              membimbing.
            </Banner>
            <Feature
              title="Daftar gratis sebagai peserta, atau bergabung sebagai pengajar lewat organisasimu."
              vizClassName="v-sand"
            >
              <div className="ui">
                <small>Daftar sebagai</small>
                <div className="pick">
                  {JOIN_AS.map((item) => (
                    <div key={item.title}>
                      <span className={TONE_CLASS[item.tone]}>
                        <LandingObject name={item.object} />
                      </span>
                      <p>
                        {item.title}
                        <em>{item.note}</em>
                      </p>
                      <CheckIcon className="size-4.5" strokeWidth={2.6} />
                    </div>
                  ))}
                </div>
              </div>
            </Feature>
            <Feature
              flip
              title="Peserta memilih acara dan materi yang dibuka pengajar, sendiri atau bersama kelompok."
              vizClassName="v-lilac"
            >
              <div className="stack">
                {EVENTS.map((event) => (
                  <div key={event.title} className="ev">
                    <span className={cn("tagc", event.tag)}>{event.mode}</span>
                    <h5>{event.title}</h5>
                    <p>{event.milestones} milestone</p>
                  </div>
                ))}
              </div>
            </Feature>
          </div>
        </section>

        <section className="act" id="kerjakan">
          <div className="wrap">
            <Banner tone="b-blue" label="Kerjakan">
              Proyek besar dipecah jadi langkah kecil yang jelas tenggatnya.
            </Banner>
            <Feature
              title="Setiap milestone punya instruksi, format kiriman, dan tenggat sendiri."
              vizClassName="v-white"
            >
              <div className="bars">
                <div className="bar">M1 · Riset</div>
                <div className="bar">M2 · Desain</div>
                <div className="bar">M3 · Presentasi</div>
              </div>
            </Feature>
            <Feature
              flip
              title="Unggah berkas atau tautan karya, simpan draf, dan kirim saat sudah siap."
              vizClassName="v-blue"
            >
              <div className="ui">
                <small>Kiriman milestone 2</small>
                <div className="drop">
                  <LandingObject name="unggah" />
                  Seret berkas ke sini
                </div>
                <div className="file">
                  <i />
                  <div>
                    desain-antarmuka.pdf
                    <div className="prog">
                      <u />
                    </div>
                  </div>
                </div>
                <div className="file">
                  <i className="alt" />
                  <div>
                    prototipe.mp4
                    <div className="prog">
                      <u />
                    </div>
                  </div>
                </div>
              </div>
            </Feature>
            <Feature
              title="Pengajar menilai dengan rubrik, memberi catatan, dan bisa meminta revisi."
              vizClassName="v-peach"
            >
              <Pointer label="Pengajar" className="c-guru" />
              <div className="ui">
                <small>Rubrik penilaian</small>
                <div className="rub">
                  {RUBRIC.map(([name, score]) => (
                    <div key={name} className="contents">
                      <span>{name}</span>
                      <div className="dots">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <i key={i} className={i < score ? "f" : undefined} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="score">
                  <b data-count="88">88</b>
                  <span>nilai milestone</span>
                </div>
              </div>
            </Feature>
          </div>
        </section>

        <section className="act" id="lulus">
          <div className="wrap">
            <Banner tone="b-sage" label="Lulus">
              Selesai dinilai, sertifikat terbit sendiri dan karya masuk
              portofolio.
            </Banner>
            <Feature
              title="Sertifikat bernomor terbit otomatis saat nilai akhir mencapai ambang kelulusan."
              vizClassName="v-navy"
            >
              <div className="cert">
                <small>NAMA ORGANISASI</small>
                <h5>SERTIFIKAT</h5>
                <p>Diberikan kepada</p>
                <div className="nm">Nama Peserta</div>
                <p>atas penyelesaian Aplikasi Perpustakaan Digital</p>
              </div>
              <div className="seal">
                <LandingObject name="medali" />
              </div>
            </Feature>
            <Feature
              flip
              title="Semua karya tersimpan di portofolio dan galeri yang bisa kamu bagikan."
              vizClassName="v-sage"
            >
              <div className="col">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <i key={i} />
                ))}
              </div>
            </Feature>
          </div>
        </section>
      </main>

      <nav className="stepper" aria-label="Babak">
        <i className="hl" />
        <i className="pin" />
        <a href="#gabung">Gabung</a>
        <i className="ticks" />
        <a href="#kerjakan">Kerjakan</a>
        <i className="ticks" />
        <a href="#lulus">Lulus</a>
      </nav>
    </>
  );
}
