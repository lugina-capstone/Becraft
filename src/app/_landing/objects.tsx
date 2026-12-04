import type { ReactNode } from "react";

/** Objek bergambar landing page; digambar pada kanvas 120 x 96. */
const TEXT = "font-sans font-extrabold";

const calendarDays = [0, 1, 2].flatMap((row) =>
  [0, 1, 2, 3].map((col) => (
    <rect
      key={`${row}-${col}`}
      x={37 + 12 * col}
      y={42 + 12 * row}
      width="9"
      height="8"
      rx="2.5"
      className={
        row === 1 && col === 2 ? "fill-landing-amber" : "fill-primary-100"
      }
    />
  )),
);

function rubricRow(y: number, filled: number) {
  return (
    <g key={y}>
      <rect
        x="30"
        y={y}
        width="17"
        height="6"
        rx="3"
        className="fill-landing-line"
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={52 + 9 * i}
          y={y - 1}
          width="7"
          height="8"
          rx="2"
          className={i < filled ? "fill-primary-500" : "fill-landing-mist"}
        />
      ))}
    </g>
  );
}

const OBJECTS = {
  acara: (
    <g transform="rotate(-6 60 48)">
      <rect
        x="27"
        y="14"
        width="66"
        height="70"
        rx="11"
        className="fill-inverse"
      />
      <path
        d="M27 25a11 11 0 0 1 11-11h44a11 11 0 0 1 11 11v10H27z"
        className="fill-primary-500"
      />
      <rect
        x="41"
        y="7"
        width="6"
        height="16"
        rx="3"
        className="fill-landing-ink"
      />
      <rect
        x="73"
        y="7"
        width="6"
        height="16"
        rx="3"
        className="fill-landing-ink"
      />
      {calendarDays}
    </g>
  ),
  milestone: (
    <>
      <path
        d="M24 68 60 48 96 28"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
        className="stroke-inverse"
      />
      <circle cx="24" cy="68" r="13" className="fill-success-500" />
      <path
        d="m18 68 4.5 4.5L31 64"
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-inverse"
      />
      <circle cx="60" cy="48" r="13" className="fill-primary-500" />
      <text
        x="60"
        y="53"
        textAnchor="middle"
        fontSize="14"
        className={`${TEXT} fill-inverse`}
      >
        2
      </text>
      <circle
        cx="96"
        cy="28"
        r="11"
        strokeWidth="4"
        className="fill-inverse stroke-primary-900"
      />
    </>
  ),
  rubrik: (
    <>
      <g transform="rotate(4 60 48)">
        <rect
          x="22"
          y="10"
          width="76"
          height="76"
          rx="10"
          className="fill-inverse"
        />
        {rubricRow(24, 5)}
        {rubricRow(41, 4)}
        {rubricRow(58, 4)}
      </g>
      <circle cx="92" cy="76" r="15" className="fill-primary-900" />
      <text
        x="92"
        y="81"
        textAnchor="middle"
        fontSize="13"
        className={`${TEXT} fill-inverse`}
      >
        88
      </text>
    </>
  ),
  materi: (
    <>
      <rect
        x="20"
        y="64"
        width="80"
        height="19"
        rx="5"
        className="fill-primary-900"
      />
      <rect
        x="86"
        y="68"
        width="10"
        height="11"
        rx="2"
        className="fill-inverse"
      />
      <rect
        x="28"
        y="44"
        width="68"
        height="19"
        rx="5"
        className="fill-landing-amber"
      />
      <rect
        x="32"
        y="48"
        width="10"
        height="11"
        rx="2"
        className="fill-inverse"
      />
      <g transform="rotate(-9 60 32)">
        <rect
          x="24"
          y="22"
          width="72"
          height="19"
          rx="5"
          className="fill-primary-500"
        />
        <rect
          x="82"
          y="26"
          width="10"
          height="11"
          rx="2"
          className="fill-inverse"
        />
        <rect
          x="36"
          y="22"
          width="7"
          height="19"
          className="fill-primary-300"
        />
      </g>
    </>
  ),
  sertifikat: (
    <g transform="rotate(-5 60 48)">
      <rect
        x="14"
        y="16"
        width="92"
        height="64"
        rx="8"
        className="fill-inverse"
      />
      <path
        d="M14 24a8 8 0 0 1 8-8h76a8 8 0 0 1 8 8v2H14z"
        className="fill-primary-500"
      />
      <rect
        x="40"
        y="34"
        width="40"
        height="6"
        rx="3"
        className="fill-primary-900"
      />
      <rect
        x="30"
        y="46"
        width="60"
        height="7"
        rx="3.5"
        className="fill-primary-500"
      />
      <rect
        x="42"
        y="59"
        width="36"
        height="4"
        rx="2"
        className="fill-landing-line"
      />
      <path d="m80 72-4 16 10-5 10 5-4-16z" className="fill-landing-orange" />
      <circle cx="86" cy="68" r="12" className="fill-landing-amber" />
      <circle cx="86" cy="68" r="6" className="fill-warning-100" />
    </g>
  ),
  portofolio: (
    <>
      <rect
        x="18"
        y="20"
        width="36"
        height="16"
        rx="7"
        className="fill-primary-900"
      />
      <rect
        x="18"
        y="28"
        width="84"
        height="56"
        rx="9"
        className="fill-primary-900"
      />
      <g transform="rotate(-8 46 34)">
        <rect
          x="30"
          y="14"
          width="32"
          height="40"
          rx="5"
          className="fill-inverse"
        />
        <rect
          x="35"
          y="20"
          width="22"
          height="14"
          rx="3"
          className="fill-landing-mint"
        />
        <rect
          x="35"
          y="38"
          width="16"
          height="3"
          rx="1.5"
          className="fill-landing-line"
        />
      </g>
      <g transform="rotate(8 76 34)">
        <rect
          x="60"
          y="12"
          width="32"
          height="42"
          rx="5"
          className="fill-landing-apricot"
        />
        <circle cx="76" cy="27" r="7" className="fill-inverse" />
      </g>
      <rect
        x="18"
        y="44"
        width="84"
        height="42"
        rx="9"
        className="fill-primary-500"
      />
      <rect
        x="28"
        y="72"
        width="26"
        height="5"
        rx="2.5"
        className="fill-primary-300"
      />
    </>
  ),
  laporan: (
    <>
      <g transform="rotate(-4 60 48)">
        <rect
          x="24"
          y="8"
          width="72"
          height="80"
          rx="10"
          className="fill-inverse"
        />
        <rect
          x="33"
          y="18"
          width="28"
          height="6"
          rx="3"
          className="fill-primary-900"
        />
        <rect
          x="33"
          y="28"
          width="18"
          height="4"
          rx="2"
          className="fill-landing-line"
        />
        <rect
          x="34"
          y="56"
          width="10"
          height="18"
          rx="3"
          className="fill-landing-line"
        />
        <rect
          x="48"
          y="44"
          width="10"
          height="30"
          rx="3"
          className="fill-primary-500"
        />
        <rect
          x="62"
          y="50"
          width="10"
          height="24"
          rx="3"
          className="fill-success-500"
        />
        <rect
          x="76"
          y="36"
          width="10"
          height="38"
          rx="3"
          className="fill-primary-900"
        />
        <rect
          x="32"
          y="77"
          width="56"
          height="3"
          rx="1.5"
          className="fill-landing-line"
        />
      </g>
      <rect
        x="74"
        y="8"
        width="30"
        height="16"
        rx="6"
        className="fill-danger-500"
      />
      <text
        x="89"
        y="20"
        textAnchor="middle"
        fontSize="10"
        className={`${TEXT} fill-inverse`}
      >
        PDF
      </text>
    </>
  ),
  survei: (
    <>
      <path
        d="M30 14h60a14 14 0 0 1 14 14v30a14 14 0 0 1-14 14H56L36 88V72h-6a14 14 0 0 1-14-14V28a14 14 0 0 1 14-14z"
        className="fill-inverse"
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle
          key={i}
          cx={36 + 12 * i}
          cy="42"
          r="5"
          className={i < 4 ? "fill-landing-amber" : "fill-landing-line"}
        />
      ))}
      <rect
        x="32"
        y="54"
        width="40"
        height="5"
        rx="2.5"
        className="fill-landing-line"
      />
    </>
  ),
  peserta: (
    <>
      <rect
        x="54"
        y="2"
        width="12"
        height="18"
        rx="4"
        className="fill-primary-900"
      />
      <g transform="rotate(-5 60 52)">
        <rect
          x="24"
          y="14"
          width="72"
          height="76"
          rx="11"
          className="fill-inverse"
        />
        <rect
          x="50"
          y="20"
          width="20"
          height="5"
          rx="2.5"
          className="fill-landing-line"
        />
        <circle cx="60" cy="48" r="16" className="fill-primary-100" />
        <circle cx="60" cy="43" r="6.5" className="fill-primary-500" />
        <path
          d="M47 57a13 9 0 0 1 26 0 16 16 0 0 1-26 0z"
          className="fill-primary-500"
        />
        <rect
          x="38"
          y="70"
          width="44"
          height="6"
          rx="3"
          className="fill-primary-900"
        />
        <rect
          x="46"
          y="80"
          width="28"
          height="4"
          rx="2"
          className="fill-landing-line"
        />
      </g>
    </>
  ),
  pengajar: (
    <>
      <g transform="rotate(-4 56 50)">
        <rect
          x="22"
          y="12"
          width="68"
          height="78"
          rx="10"
          className="fill-primary-900"
        />
        <rect
          x="29"
          y="22"
          width="54"
          height="62"
          rx="5"
          className="fill-inverse"
        />
        <rect
          x="42"
          y="6"
          width="28"
          height="14"
          rx="5"
          className="fill-landing-amber"
        />
        {[34, 50, 66].map((y, i) => (
          <g key={y}>
            <circle
              cx="40"
              cy={y}
              r="5"
              className={i < 2 ? "fill-success-500" : "fill-landing-line"}
            />
            <rect
              x="50"
              y={y - 3}
              width={i === 1 ? 20 : 27}
              height="6"
              rx="3"
              className="fill-landing-line"
            />
          </g>
        ))}
      </g>
      <g transform="rotate(38 92 56)">
        <rect
          x="87"
          y="26"
          width="11"
          height="44"
          rx="3"
          className="fill-landing-orange"
        />
        <rect
          x="87"
          y="26"
          width="11"
          height="9"
          rx="3"
          className="fill-landing-apricot"
        />
        <path d="M87 70h11l-5.5 12z" className="fill-landing-ink" />
      </g>
    </>
  ),
  organisasi: (
    <>
      <path
        d="M60 34v14M24 62V48h72v14M60 48v14"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        className="stroke-primary-900"
      />
      <rect
        x="40"
        y="8"
        width="40"
        height="28"
        rx="9"
        className="fill-primary-500"
      />
      <circle cx="60" cy="19" r="5" className="fill-inverse" />
      <rect
        x="51"
        y="27"
        width="18"
        height="4"
        rx="2"
        className="fill-primary-200"
      />
      <rect
        x="8"
        y="60"
        width="32"
        height="28"
        rx="9"
        className="fill-inverse"
      />
      <circle cx="24" cy="74" r="6" className="fill-landing-amber" />
      <rect
        x="44"
        y="60"
        width="32"
        height="28"
        rx="9"
        className="fill-inverse"
      />
      <circle cx="60" cy="74" r="6" className="fill-success-500" />
      <rect
        x="80"
        y="60"
        width="32"
        height="28"
        rx="9"
        className="fill-inverse"
      />
      <circle cx="96" cy="74" r="6" className="fill-landing-violet" />
    </>
  ),
  medali: (
    <>
      <path d="M44 50 34 90l14-7 9 11 8-36z" className="fill-landing-orange" />
      <path d="M76 50l10 40-14-7-9 11-8-36z" className="fill-primary-500" />
      <circle cx="60" cy="38" r="30" className="fill-landing-amber" />
      <circle cx="60" cy="38" r="21" className="fill-warning-100" />
      <path
        d="m60 23 4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L60 46.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z"
        className="fill-landing-amber"
      />
    </>
  ),
  unggah: (
    <>
      <path
        d="M36 70a20 20 0 0 1 2-39.8A26 26 0 0 1 88 36a17 17 0 0 1-2 34z"
        className="fill-primary-100"
      />
      <path
        d="M60 82V50M46 62l14-14 14 14"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        className="stroke-primary-500"
      />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type LandingObjectName = keyof typeof OBJECTS;

export function LandingObject({
  name,
  className,
}: {
  name: LandingObjectName;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 96" aria-hidden="true" className={className}>
      {OBJECTS[name]}
    </svg>
  );
}
