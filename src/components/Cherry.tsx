// v24.34: cherry-blossom identity, drawn to match the association's new
// logo (pink five-petal blossoms, gold centres and leaves, purple/gold
// accents). Pure inline SVG — no image requests, crisp at any size, and
// every piece is aria-hidden decoration that never takes a tap.
// The logo image itself stays on a white card/medallion everywhere: the
// source is a white-background JPEG whose pale petals would halo if
// cut out, so white presentation is the clean choice.

const PETAL =
  'M50 52 C40 44 35 30 39 16 C41 9 46 7 50 13 C54 7 59 9 61 16 C65 30 60 44 50 52 Z';
const PETAL_INNER =
  'M50 50 C44 44 42 33 45 23 C47 18 49 18 50 21 C51 18 53 18 55 23 C58 33 56 44 50 50 Z';
const LEAF = 'M0 0 Q16 -13 34 -2 Q18 11 0 0 Z';

/** One blossom centred on (50,50) in a 100x100 box, for reuse in groups. */
function BlossomShapes() {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={`rotate(${a} 50 50)`}>
          <path d={PETAL} fill="#f7a8c4" stroke="#e11d63" strokeWidth="1.6" />
          <path d={PETAL_INNER} fill="#fcd3e3" />
        </g>
      ))}
      {[18, 63, 108, 153, 198, 243, 288, 333].map((a) => {
        const r = (a * Math.PI) / 180;
        const x = 50 + 11 * Math.cos(r);
        const y = 50 + 11 * Math.sin(r);
        return (
          <g key={a}>
            <line x1="50" y1="50" x2={x} y2={y} stroke="#d97706" strokeWidth="1.4" />
            <circle cx={x} cy={y} r="2.2" fill="#f5b301" />
          </g>
        );
      })}
      <circle cx="50" cy="50" r="5" fill="#f5b301" stroke="#d97706" strokeWidth="1.2" />
    </g>
  );
}

/** A single small blossom — section headings, dividers, empty states. */
export function CherryBlossom({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`${className} shrink-0`} aria-hidden="true">
      <BlossomShapes />
    </svg>
  );
}

/**
 * A blossom cluster with gold leaves and buds, for hero corners.
 * Drawn hanging from the top-left; flip with `-scale-x-100` for top-right.
 */
export function CherryCluster({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 190 150"
      className={`${className} pointer-events-none select-none`}
      aria-hidden="true"
    >
      {/* branch */}
      <path
        d="M-6 6 C40 2 74 14 104 40 C128 61 146 66 176 64"
        fill="none"
        stroke="#8a4b16"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M34 6 C40 30 38 54 26 78"
        fill="none"
        stroke="#8a4b16"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* gold leaves, as in the logo */}
      <g fill="#eab308" stroke="#ca8a04" strokeWidth="1">
        <path d={LEAF} transform="translate(88 18) rotate(-28)" />
        <path d={LEAF} transform="translate(8 62) rotate(24)" />
        <path d={LEAF} transform="translate(132 74) rotate(38) scale(0.85)" />
      </g>
      {/* buds */}
      <g fill="#f472b6" stroke="#e11d63" strokeWidth="1.2">
        <ellipse cx="178" cy="60" rx="7" ry="10" transform="rotate(50 178 60)" />
        <ellipse cx="22" cy="92" rx="6" ry="9" transform="rotate(-18 22 92)" />
      </g>
      {/* blossoms: big, medium, small */}
      <g transform="translate(6 2) scale(0.92)">
        <BlossomShapes />
      </g>
      <g transform="translate(82 22) scale(0.66) rotate(24 50 50)">
        <BlossomShapes />
      </g>
      <g transform="translate(24 78) scale(0.5) rotate(-14 50 50)">
        <BlossomShapes />
      </g>
      {/* two drifting petals */}
      <g fill="#f9c2d8" opacity="0.85">
        <path d={LEAF} transform="translate(120 108) rotate(52) scale(0.42)" />
        <path d={LEAF} transform="translate(66 126) rotate(-30) scale(0.34)" />
      </g>
    </svg>
  );
}

/** Both top corners of a dark hero. Parent must be relative + clipped. */
export function CherryCorners() {
  return (
    <>
      <CherryCluster className="absolute -top-2 -left-2 w-28 sm:w-40" />
      <CherryCluster className="absolute -top-2 -right-2 w-28 sm:w-40 -scale-x-100" />
    </>
  );
}

/** Gold rule with a blossom at its centre — the logo's own divider. */
export function CherryDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-400/70 to-amber-500" />
      <CherryBlossom className="w-4 h-4" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-400/70 to-amber-500" />
    </div>
  );
}

/**
 * The association emblem (wreath, book and graduates, no text) on its
 * white medallion. Fixed width/height attributes keep layout shift at 0.
 */
export function LogoEmblem({
  className = 'w-24',
  eager = false,
}: {
  className?: string;
  eager?: boolean;
}) {
  return (
    <img
      src="/logo-emblem.svg"
      alt="ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း အမှတ်တံဆိပ်"
      width={512}
      height={369}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`${className} h-auto bg-white`}
    />
  );
}
