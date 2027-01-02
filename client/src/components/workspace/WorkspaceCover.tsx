import { ArrowUpRight, Flower2, Heart, Moon, Orbit, Sparkle, Sun } from "lucide-react";

// Each folder has a paper color, a cover color and a small sticker.
const covers = [
  { paper: "#e0d9ff", cover: "#ac98ff", sticker: Sun, accent: "#ffe46a" },
  { paper: "#fff0c1", cover: "#ffcf59", sticker: Orbit, accent: "#e5dcff" },
  { paper: "#d4f0e6", cover: "#78d3b9", sticker: Heart, accent: "#ffab9e" },
  { paper: "#ffdfd4", cover: "#ff987b", sticker: Flower2, accent: "#fff0a6" },
  { paper: "#dceafe", cover: "#87bafa", sticker: Moon, accent: "#ffe46a" },
  { paper: "#f6dff2", cover: "#ef9cdd", sticker: Sparkle, accent: "#e5fc98" },
];

export function WorkspaceCover({ index }: { index: number }) {
  const { paper, cover, sticker: Sticker, accent } = covers[index % covers.length];

  return (
    <div className="paper relative grid h-36 place-items-center overflow-hidden" style={{ backgroundColor: paper }} aria-hidden="true">
      <ArrowUpRight className="absolute top-4 right-4 size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      <svg viewBox="0 0 192 136" fill="none" stroke="#262332" strokeWidth="2.3" strokeLinecap="round"
        strokeLinejoin="round" className="w-44 -rotate-6 transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-0">
        <path d="M18 52l-8-6m9 15-10 1m142-35 5-12m3 19 10-5" />
        <path d="M38 114 32 43q-1-9 7-9h33l11 11h62q8 0 8 8v57q0 8-9 8H46Z" fill="#262332" />
        <path d="M34 108 28 39q0-9 8-9h32l11 11h61q8 0 8 8v60Z" fill={cover} />
        <g transform="rotate(-8 82 55)">
          <rect x="44" y="25" width="71" height="66" rx="4" fill="#fffef7" />
          <path d="M54 35h18m-18 8h46m-46 7h32" strokeWidth="1.5" />
        </g>
        <g transform="rotate(12 111 55)">
          <rect x="86" y="20" width="51" height="69" rx="4" fill="#fffef7" />
          <path d="M96 31h19m-19 7h32m-32 7h24" strokeWidth="1.5" />
          <path d="M119 20v-6q0-5 6-5t6 5v15q0 4-4 4t-3-4v-9" />
        </g>
        <path d="M35 108 29 63q-1-8 7-8h118q9 0 7 9l-10 45q-1 7-9 7H44q-8 0-9-8Z" fill={cover} />
        <path d="M43 105h21m-20-6h10M143 97l6-29" strokeWidth="1.6" />
        <circle cx="94" cy="84" r="21" fill={accent} stroke="white" strokeWidth="4" />
        <Sticker x="79" y="69" size="30" color="#262332" strokeWidth="1.9" />
        <path d="M175 75q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10Z" fill="#fffef7" />
      </svg>
    </div>
  );
}
