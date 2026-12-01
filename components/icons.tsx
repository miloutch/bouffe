import type { SVGProps } from "react";

/** Petites icônes au trait (24×24), couleur = currentColor. */
type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...props }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconClock = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
);
export const IconUsers = (p: P) => (
  <Svg {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
  </Svg>
);
export const IconFlame = (p: P) => (
  <Svg {...p}>
    <path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3.1 2-5.2 3.6-6.9.4 1.7 1.3 2.8 2.4 3.2C11 7.400 12.300 4.900 14.500 3c.2 3.200 4.500 5.400 4.500 10.900C19 18.200 15.900 21 12 21Z" />
  </Svg>
);
export const IconSnow = (p: P) => (
  <Svg {...p}>
    <path d="M12 2v20M4.9 6l14.200 12M19.100 6 4.900 18" />
    <path d="m9 4 3 2 3-2M9 20l3-2 3 2" />
  </Svg>
);
export const IconBolt = (p: P) => (
  <Svg {...p}>
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
  </Svg>
);
export const IconSearch = (p: P) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
);
export const IconBook = (p: P) => (
  <Svg {...p}>
    <path d="M4 5.500A2.500 2.500 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500v-15Z" />
    <path d="M4 20.500A2.500 2.500 0 0 1 6.500 18H20v3H6.500A2.500 2.500 0 0 1 4 20.500Z" />
  </Svg>
);
export const IconDice = (p: P) => (
  <Svg {...p}>
    <rect x="3.500" y="3.500" width="17" height="17" rx="4" />
    <circle cx="8.500" cy="8.500" r="1" fill="currentColor" />
    <circle cx="15.500" cy="15.500" r="1" fill="currentColor" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </Svg>
);
export const IconCalendar = (p: P) => (
  <Svg {...p}>
    <rect x="3.500" y="5" width="17" height="15.500" rx="3" />
    <path d="M3.500 10h17M8 3v4M16 3v4" />
  </Svg>
);
export const IconCart = (p: P) => (
  <Svg {...p}>
    <path d="M3 4h2l2.200 11.200a2 2 0 0 0 2 1.600h7.900a2 2 0 0 0 1.900-1.500L21 8H6" />
    <circle cx="10" cy="20.500" r="1" />
    <circle cx="17" cy="20.500" r="1" />
  </Svg>
);
export const IconPlus = (p: P) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const IconMinus = (p: P) => (
  <Svg {...p}>
    <path d="M5 12h14" />
  </Svg>
);
export const IconBack = (p: P) => (
  <Svg {...p}>
    <path d="m15 5-7 7 7 7" />
  </Svg>
);
export const IconChevron = (p: P) => (
  <Svg {...p}>
    <path d="m9 5 7 7-7 7" />
  </Svg>
);
export const IconPencil = (p: P) => (
  <Svg {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
    <path d="m13.500 6.500 4 4" />
  </Svg>
);
export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="m5 12.500 4.500 4.500L19 7.500" />
  </Svg>
);
export const IconCamera = (p: P) => (
  <Svg {...p}>
    <path d="M4 8.500A2.500 2.500 0 0 1 6.500 6h1.700l1.300-2h5l1.300 2h1.700A2.500 2.500 0 0 1 20 8.500v8A2.500 2.500 0 0 1 17.500 19h-11A2.500 2.500 0 0 1 4 16.500v-8Z" />
    <circle cx="12" cy="12.500" r="3.500" />
  </Svg>
);
export const IconImages = (p: P) => (
  <Svg {...p}>
    <rect x="3" y="5" width="14" height="14" rx="3" />
    <path d="M7 3h11a3 3 0 0 1 3 3v11" />
    <path d="m3 15 4-4 4 4 2-2 4 4" />
  </Svg>
);
export const IconX = (p: P) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);
export const IconShare = (p: P) => (
  <Svg {...p}>
    <path d="M12 15V3M7.500 7.500 12 3l4.500 4.500" />
    <path d="M5 12v6.500A2.500 2.500 0 0 0 7.500 21h9a2.500 2.500 0 0 0 2.500-2.500V12" />
  </Svg>
);
export const IconPlay = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m10 8.500 5.500 3.500-5.500 3.500v-7Z" fill="currentColor" />
  </Svg>
);
export const IconSparkle = (p: P) => (
  <Svg {...p}>
    <path d="M12 3.500 13.800 9 19.500 10.800 13.800 12.600 12 18.500 10.200 12.600 4.500 10.800 10.200 9 12 3.500Z" />
    <path d="M19 3v3M17.500 4.500h3" />
  </Svg>
);
export const IconLeaf = (p: P) => (
  <Svg {...p}>
    <path d="M5 19c0-8 5-14 15-15 0 9-5 15-13 15H5Z" />
    <path d="M5 19 13 11" />
  </Svg>
);
export const IconTrash = (p: P) => (
  <Svg {...p}>
    <path d="M4 7h16M9 7V4.500h6V7M6.500 7l1 13h9l1-13" />
  </Svg>
);
export const IconRefresh = (p: P) => (
  <Svg {...p}>
    <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" />
    <path d="M4 3.5V8h4.5" />
    <path d="M4 13a8 8 0 0 0 14.6 4.5L20 16" />
    <path d="M20 20.5V16h-4.5" />
  </Svg>
);
