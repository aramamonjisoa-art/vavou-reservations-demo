/** Flat hairdressing tools drawn for the service cards, in the Vavou palette. Each lives in a 200 x 160 box. */
const INK = "#2E2B28"
const CORAL = "#EE6F51"
const CORAL_D = "#A8432B"
const SAGE = "#8FA88A"
const SAGE_D = "#5E7859"
const CREAM = "#FFFCF7"
const LIGHT = "#EDE7DE"
const METAL = "#D5DAD3"
const METAL_D = "#9AA39A"
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const }

function Scissors() {
  return (
    <g>
      <path d="M 96 74 L 186 116 C 182 122 176 122 172 120 L 90 90 Z" fill={METAL} {...line} />
      <path d="M 90 70 L 172 40 C 176 38 182 38 186 44 L 96 86 Z" fill={METAL} {...line} />
      <path d="M 120 86 L 176 112" stroke={CREAM} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <path d="M 58 58 L 96 78" stroke={INK} strokeWidth="16" strokeLinecap="round" />
      <path d="M 58 58 L 96 78" stroke={CORAL} strokeWidth="10" strokeLinecap="round" />
      <path d="M 58 102 L 96 82" stroke={INK} strokeWidth="16" strokeLinecap="round" />
      <path d="M 58 102 L 96 82" stroke={SAGE} strokeWidth="10" strokeLinecap="round" />
      <circle cx="42" cy="50" r="21" fill="none" stroke={INK} strokeWidth="16" />
      <circle cx="42" cy="50" r="21" fill="none" stroke={CORAL} strokeWidth="10" />
      <circle cx="42" cy="110" r="21" fill="none" stroke={INK} strokeWidth="16" />
      <circle cx="42" cy="110" r="21" fill="none" stroke={SAGE} strokeWidth="10" />
      <circle cx="96" cy="80" r="7" fill={CREAM} {...line} />
    </g>
  )
}

function Clipper({ x = 0, y = 0, s = 1, r = -18 }: { x?: number; y?: number; s?: number; r?: number }) {
  const teeth = Array.from({ length: 9 }, (_, i) => -36 + i * 9)
  return (
    <g transform={"translate(" + (100 + x) + " " + (82 + y) + ") rotate(" + r + ") scale(" + s + ")"}>
      <path d="M -22 64 C -22 86 -6 96 0 110" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {teeth.map((t) => (
        <rect key={t} x={t} y="-76" width="6" height="16" rx="2" fill={METAL} {...line} strokeWidth={2} />
      ))}
      <rect x="-42" y="-64" width="84" height="20" rx="5" fill={METAL} {...line} />
      <path d="M -38 -46 L 38 -46 C 40 0 34 40 24 66 L -24 66 C -34 40 -40 0 -38 -46 Z" fill={SAGE} {...line} />
      <path d="M -26 -36 C -28 0 -24 34 -18 56" stroke={CREAM} strokeWidth="5" strokeLinecap="round" opacity="0.45" fill="none" />
      <rect x="-9" y="-14" width="18" height="30" rx="9" fill={CORAL} {...line} />
      <path d="M -16 34 L 16 34 M -14 44 L 14 44 M -12 54 L 12 54" stroke={SAGE_D} strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

function Dryer() {
  return (
    <g>
      <g stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.5">
        <path d="M 172 46 L 192 40" />
        <path d="M 176 64 L 196 64" />
        <path d="M 172 82 L 192 88" />
      </g>
      <path d="M 96 86 L 82 148 C 92 154 104 154 112 150 L 122 86 Z" fill={SAGE} {...line} />
      <rect x="92" y="108" width="10" height="20" rx="4" fill={CORAL} {...line} strokeWidth={2} transform="rotate(12 97 118)" />
      <rect x="140" y="46" width="30" height="38" rx="6" fill={INK} />
      <path d="M 50 34 L 146 40 C 152 40 154 44 154 52 L 154 80 C 154 86 150 90 146 90 L 50 96 Z" fill={CORAL} {...line} />
      <path d="M 62 44 L 140 48" stroke={CREAM} strokeWidth="5" strokeLinecap="round" opacity="0.5" />
      <ellipse cx="48" cy="65" rx="18" ry="34" fill={CORAL_D} {...line} />
      <path d="M 40 46 L 40 84 M 48 40 L 48 90 M 56 46 L 56 84" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
    </g>
  )
}

function BowlBrush({ dye, dyeLight }: { dye: string; dyeLight: string }) {
  return (
    <g>
      <path d="M 28 82 C 30 132 60 146 92 146 C 124 146 154 132 156 82 Z" fill={CORAL} {...line} />
      <path d="M 44 100 C 52 124 70 134 88 136" stroke={CREAM} strokeWidth="5" strokeLinecap="round" opacity="0.45" fill="none" />
      <rect x="70" y="144" width="44" height="8" rx="4" fill={CORAL_D} {...line} />
      <ellipse cx="92" cy="82" rx="64" ry="15" fill={CORAL_D} {...line} />
      <ellipse cx="92" cy="84" rx="54" ry="10" fill={dye} />
      <path d="M 58 82 C 72 78 84 86 100 81" stroke={dyeLight} strokeWidth="4" strokeLinecap="round" fill="none" />
      <g transform="translate(118 78) rotate(38)">
        <path d="M -12 -2 L -14 -30 L 14 -30 L 12 -2 C 6 4 -6 4 -12 -2 Z" fill={dye} {...line} />
        <path d="M -14 -30 L -14 -52 L 14 -52 L 14 -30 Z" fill={LIGHT} {...line} />
        <rect x="-16" y="-62" width="32" height="12" rx="3" fill={METAL} {...line} />
        <path d="M -12 -62 L -5 -126 L 0 -150 L 5 -126 L 12 -62 Z" fill={INK} {...line} />
        <circle cx="0" cy="-80" r="4" fill={CORAL} />
      </g>
      <path d="M 112 72 L 116 64" stroke={dye} strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

function Razor({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <path d="M 104 104 L 112 120 L 76 152 C 70 154 64 150 66 144 Z" fill={INK} {...line} />
      <circle cx="108" cy="110" r="4" fill={METAL} />
      <path d="M 100 98 L 182 52 C 192 56 194 70 186 76 L 112 118 Z" fill={METAL} {...line} />
      <path d="M 116 100 L 180 64" stroke={CREAM} strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      <path d="M 112 118 L 186 76" stroke={METAL_D} strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

function ShavingBrush({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
      <path d="M 34 104 L 30 146 C 40 154 64 154 74 146 L 70 104 Z" fill={CORAL} {...line} />
      <path d="M 40 112 L 38 140" stroke={CREAM} strokeWidth="4" strokeLinecap="round" opacity="0.5" />
      <rect x="28" y="92" width="48" height="14" rx="4" fill={METAL} {...line} />
      <path d="M 30 92 C 18 60 30 30 52 30 C 74 30 86 60 74 92 Z" fill="#C9B8A2" {...line} />
      <path d="M 26 54 C 22 34 40 18 54 22 C 64 12 84 26 80 44 C 90 52 80 66 70 62 C 60 70 40 68 36 62 C 24 66 18 58 26 54 Z" fill={CREAM} {...line} />
      <circle cx="44" cy="40" r="4" fill={LIGHT} />
      <circle cx="62" cy="36" r="3" fill={LIGHT} />
    </g>
  )
}

const TOOLS: Record<string, () => JSX.Element> = {
  "coupe-femme": () => <Scissors />,
  "coupe-homme": () => <Clipper />,
  brushing: () => <Dryer />,
  "couleur-racine": () => <BowlBrush dye="#6B4A3A" dyeLight="#9A7058" />,
  balayage: () => <BowlBrush dye="#E3B86A" dyeLight="#F6DDA6" />,
  "coupe-barbe": () => (
    <g>
      <ShavingBrush x={-8} y={4} />
      <Razor x={-6} y={4} />
    </g>
  ),
  "coupe-plus-barbe": () => (
    <g>
      <ShavingBrush x={-10} y={4} />
      <Clipper x={38} y={4} s={0.82} r={14} />
    </g>
  ),
}

/** The tool illustration for one service. */
export function ToolArt({ id }: { id: string }) {
  const draw = TOOLS[id] ?? TOOLS["coupe-femme"]
  return (
    <svg className="ht-tool" viewBox="0 0 200 160" aria-hidden="true">
      <g className="ht-tool-in">{draw()}</g>
    </svg>
  )
}
