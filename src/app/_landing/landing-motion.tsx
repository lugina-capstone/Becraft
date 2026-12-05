"use client";

import { useEffect } from "react";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Menghidupkan animasi gulir landing page pada markup yang dirender server. */
export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp");
    if (!root) return;
    const all = <T extends HTMLElement>(selector: string) =>
      Array.from(root.querySelectorAll<T>(selector));
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    root.classList.add("js");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          target.classList.add("in-view");
          observer.unobserve(target);
          target.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
            const to = Number(el.dataset.count);
            if (reduce) return;
            const start = performance.now();
            const tick = (now: number) => {
              const progress = Math.min(1, (now - start) / 1400);
              el.textContent = String(
                Math.round(to * (1 - Math.pow(1 - progress, 3))),
              );
              if (progress < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          });
        }
      },
      { threshold: 0.25 },
    );
    all(".rv").forEach((el) => observer.observe(el));

    const dock = root.querySelector<HTMLElement>(".dock");
    const stepper = root.querySelector<HTMLElement>(".stepper");
    const highlight = root.querySelector<HTMLElement>(".stepper .hl");
    const pin = root.querySelector<HTMLElement>(".stepper .pin");
    const tour = root.querySelector<HTMLElement>("#tour");
    const say = root.querySelector<HTMLElement>(".say p");
    const acts = all(".act");
    const links = all<HTMLAnchorElement>(".stepper a");
    const tiles = all(".tile");
    const words = all(".say .w");

    let current = -1;
    let frame = 0;
    let settled = false;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      dock?.classList.toggle("on", y > 140);
      if (!reduce && settled) {
        for (const tile of tiles) {
          tile.style.transform = `translateY(${-y * Number(tile.dataset.sp)}px)`;
        }
      }
      if (say) {
        const rect = say.getBoundingClientRect();
        const progress = reduce
          ? 1
          : clamp((vh * 0.85 - rect.top) / (rect.height + vh * 0.35));
        words.forEach((word, i) =>
          word.classList.toggle("on", i / words.length < progress),
        );
      }
      if (!tour || !stepper || !highlight || !pin) return;
      const rect = tour.getBoundingClientRect();
      stepper.classList.toggle(
        "on",
        rect.top < vh * 0.6 && rect.bottom > vh * 0.5,
      );
      let index = 0;
      acts.forEach((act, i) => {
        if (act.getBoundingClientRect().top < vh * 0.55) index = i;
      });
      if (index !== current && links[index]) {
        current = index;
        highlight.style.left = `${links[index].offsetLeft}px`;
        highlight.style.width = `${links[index].offsetWidth}px`;
        links.forEach((link, i) => link.classList.toggle("cur", i === index));
      }
      const progress = clamp((vh * 0.55 - rect.top) / rect.height);
      pin.style.left = `${8 + progress * (stepper.offsetWidth - 16)}px`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      current = -1;
      update();
    };
    // Paralaks baru aktif setelah animasi masuk kartu hero selesai.
    const settle = setTimeout(() => {
      settled = true;
      for (const tile of tiles) {
        tile.style.animation = "none";
        tile.style.opacity = "1";
      }
      update();
    }, 1900);

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>(
        'a[href^="#"]',
      );
      const id = link?.getAttribute("href")?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      if (window.location.hash !== `#${id}`) {
        window.history.pushState(null, "", `#${id}`);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    root.addEventListener("click", onClick);
    update();

    return () => {
      observer.disconnect();
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      root.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
