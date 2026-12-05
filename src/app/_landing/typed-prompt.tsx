"use client";

import { useEffect, useState } from "react";

/** Teks hero yang terketik sendiri; diam bila gerak dikurangi. */
export function TypedPrompt({ lines }: { lines: string[] }) {
  const [text, setText] = useState(lines[1] ?? lines[0] ?? "");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const step = (line: number, length: number, deleting: boolean) => {
      const full = lines[line];
      setText(full.slice(0, length));
      if (!deleting && length < full.length) {
        timer = setTimeout(() => step(line, length + 1, false), 55);
      } else if (!deleting) {
        timer = setTimeout(() => step(line, length, true), 1500);
      } else if (length > 0) {
        timer = setTimeout(() => step(line, length - 1, true), 22);
      } else {
        timer = setTimeout(
          () => step((line + 1) % lines.length, 0, false),
          300,
        );
      }
    };
    timer = setTimeout(() => step(0, 0, false), 0);
    return () => clearTimeout(timer);
  }, [lines]);

  return (
    <span className="txt" aria-hidden="true">
      {text}
      <i className="caret" />
    </span>
  );
}
