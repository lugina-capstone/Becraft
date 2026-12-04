import Link from "next/link";
import { ArrowRightIcon, ArrowUpIcon } from "lucide-react";

import { BecraftLogo } from "@/components/brand/logo";

import { HERO_PROMPTS, NAV_LINKS } from "./content";
import { LandingObject } from "./objects";
import { TypedPrompt } from "./typed-prompt";

export function LandingNav() {
  return (
    <>
      <div className="dock">
        <a className="round" href="#atas" aria-label="Kembali ke atas">
          <ArrowUpIcon aria-hidden="true" className="size-4.5" />
        </a>
        <Link className="pill p-blue p-sm" href="/daftar">
          Daftar gratis
        </Link>
      </div>
      <div className="nav">
        <div className="wrap">
          <Link href="/" aria-label="Beranda Becraft">
            <BecraftLogo />
          </Link>
          <nav className="menu" aria-label="Bagian halaman">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="nav-r">
            <Link className="login" href="/masuk">
              Masuk
            </Link>
            <Link className="pill p-dark p-sm" href="/daftar">
              Daftar gratis
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export function LandingHero() {
  return (
    <header className="hero">
      <div className="wrap">
        <h1>
          <span className="ln">
            <span>Kerjakan proyek.</span>
          </span>
          <span className="ln">
            <span>Kumpulkan karya.</span>
          </span>
          <span className="ln">
            <span>
              Raih <em>sertifikat.</em>
            </span>
          </span>
        </h1>
        <div className="hero-cta">
          <Link className="pill p-dark" href="/daftar">
            Daftar gratis
          </Link>
          <a className="pill p-light" href="#gabung">
            Lihat cara kerjanya
          </a>
        </div>
        <div className="reel" aria-hidden="true">
          <div className="tile t4" data-sp=".22">
            <LandingObject name="survei" className="tobj" />
          </div>
          <div className="tile t5" data-sp=".3">
            <div className="in">
              <small>Rubrik</small>
              <h4>5 kriteria</h4>
            </div>
          </div>
          <div className="tile t1" data-sp=".12">
            <div className="in">
              <small>Nilai akhir</small>
              <div className="big">88</div>
            </div>
          </div>
          <div className="tile t2" data-sp=".05">
            <div className="in">
              <small>Acara berjalan</small>
              <h4>Aplikasi Perpustakaan Digital</h4>
              <div className="rows">
                <div className="row ok">
                  <i>✓</i>Riset pengguna
                </div>
                <div className="row now">
                  <i>2</i>Desain antarmuka
                </div>
                <div className="row">
                  <i>3</i>Presentasi akhir
                </div>
              </div>
            </div>
          </div>
          <div className="tile t3" data-sp=".16">
            <div className="in">
              <small>Sertifikat</small>
              <h4>Terbit otomatis</h4>
              <LandingObject name="sertifikat" className="tobj" />
            </div>
          </div>
          <div className="ask">
            <TypedPrompt lines={HERO_PROMPTS} />
            <span className="go">
              <ArrowRightIcon className="size-4" />
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
