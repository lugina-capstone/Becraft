import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { BecraftWordmark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

import { DEVELOPER_CREDIT } from "@/components/brand/credit";

import { FEATURES, FOOTER_COLUMNS, ROLES, TONE_CLASS } from "./content";
import { LandingObject } from "./objects";

export function LandingNight() {
  return (
    <section className="night rv">
      <i className="glow" />
      <h2>
        Satu{" "}
        <span className="ico bg-landing-sun">
          <LandingObject name="acara" />
        </span>{" "}
        ruang untuk{" "}
        <span className="ico bg-landing-violet">
          <LandingObject name="rubrik" />
        </span>{" "}
        tumbuh{" "}
        <span className="ico bg-landing-spring">
          <LandingObject name="sertifikat" />
        </span>{" "}
        bersama
      </h2>
      <p>
        Acara, materi, penilaian, laporan, dan sertifikat ada di satu tempat,
        untuk peserta maupun pengajar.
      </p>
      <Link className="pill p-blue relative" href="/daftar">
        Daftar gratis
      </Link>
    </section>
  );
}

export function LandingRoles() {
  return (
    <section className="roles wrap" id="peran">
      <div className="rv">
        <h2>Untuk semua yang terlibat dalam pembelajaran berbasis proyek.</h2>
      </div>
      <div>
        {ROLES.map((role, i) => (
          <Link
            key={role.title}
            className={cn("rl rv", i > 0 && (i < 3 ? "d1" : "d2"))}
            href="/daftar"
          >
            <span className={TONE_CLASS[role.tone]}>
              <LandingObject name={role.object} />
            </span>
            <div>
              {role.title}
              <small>{role.note}</small>
            </div>
            <u>
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </u>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function LandingFeatures() {
  return (
    <section className="all wrap" id="fitur">
      <h2 className="rv">Semua yang dibutuhkan, dalam satu tempat.</h2>
      <div className="rail rv" tabIndex={0} role="group" aria-label="Fitur">
        {FEATURES.map((feature) => (
          <article key={feature.title} className="pc">
            <div className={cn("ph", TONE_CLASS[feature.tone])}>
              <LandingObject name={feature.object} />
            </div>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Pointer({ className }: { className: string }) {
  return (
    <div className={cn("cursor", className)} aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24">
        <path d="M4 3l16 7-7 2-2 7z" />
      </svg>
    </div>
  );
}

export function LandingClosing() {
  return (
    <section className="end">
      <Pointer className="c-end-a" />
      <Pointer className="c-end-b" />
      <h2 className="rv">Proyek pertamamu tinggal satu klik lagi.</h2>
      <p className="rv d1">
        Buat akun gratis, pilih acara, dan mulai kerjakan milestone pertama.
      </p>
      <Link className="pill p-blue rv d2" href="/daftar">
        Daftar gratis
      </Link>
      <footer className="pattern">
        <div className="fcard">
          <div>
            <BecraftWordmark className="mb-2.5" />
            <span className="tagline">Ruang tumbuh bersama</span>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              {column.links.map((link) =>
                link.href.startsWith("#") ? (
                  <a key={link.label} href={link.href}>
                    {link.label}
                  </a>
                ) : (
                  <Link key={link.label} href={link.href}>
                    {link.label}
                  </Link>
                ),
              )}
            </div>
          ))}
          <div className="copy">© Becraft · {DEVELOPER_CREDIT}</div>
        </div>
      </footer>
    </section>
  );
}
