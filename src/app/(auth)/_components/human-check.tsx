"use client";

import Script from "next/script";
import * as React from "react";

import { HONEYPOT_FIELD, type HumanCheckInput } from "@/lib/human-check";

type Turnstile = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Honeypot dan widget Turnstile untuk form publik. Letakkan `element` di dalam form, lalu kirim
 * hasil `take()` ke Server Action. Token Turnstile sekali pakai, jadi `take()` meminta token baru.
 */
function useHumanCheck() {
  const [honeypot, setHoneypot] = React.useState("");
  const [ready, setReady] = React.useState(false);
  // State, bukan ref: form yang berganti layar memasang wadah baru dan widget harus dirender ulang.
  const [target, setTarget] = React.useState<HTMLDivElement | null>(null);
  const widgetId = React.useRef<string>(undefined);
  const token = React.useRef<string>(undefined);

  React.useEffect(() => {
    if (!ready || !SITE_KEY || !target || !window.turnstile) return;
    const clear = () => {
      token.current = undefined;
    };
    const id = window.turnstile.render(target, {
      sitekey: SITE_KEY,
      callback: (value) => {
        token.current = value;
      },
      "expired-callback": clear,
      "error-callback": clear,
    });
    widgetId.current = id;
    return () => {
      window.turnstile?.remove(id);
      widgetId.current = undefined;
      clear();
    };
  }, [ready, target]);

  function take(): HumanCheckInput {
    const value = { [HONEYPOT_FIELD]: honeypot, token: token.current };
    if (token.current && widgetId.current) {
      token.current = undefined;
      window.turnstile?.reset(widgetId.current);
    }
    return value;
  }

  const element = (
    <>
      <div aria-hidden="true" className="sr-only">
        <label>
          Situs web
          <input
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </label>
      </div>
      {SITE_KEY && (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            onReady={() => setReady(true)}
          />
          <div ref={setTarget} className="flex justify-center" />
        </>
      )}
    </>
  );

  return { element, take };
}

export { useHumanCheck };
