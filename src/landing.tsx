"use client"

import { PHOTOS } from "./photos"
import { ToolArt } from "./tools"
import * as React from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { IMG } from "./img"
import { PRESTATIONS, POLES, POLE_COURT, COIFFEURS, acompte, euro, dureeTxt, prochainCreneau, hhmm, dateCourte, MOIS, parseDate, type PoleId } from "./core"

const NOMBRES = ["", "Une seule paire", "Deux paires", "Trois paires", "Quatre paires", "Cinq paires", "Six paires", "Sept paires", "Huit paires", "Neuf paires", "Dix paires"]
const A_POLE: Record<PoleId, string> = { coupe: "à la coupe et au brushing", couleur: "à la couleur", barbier: "au barbier" }
function liste(noms: string[]) { return noms.length < 2 ? noms.join("") : noms.slice(0, -1).join(", ") + " et " + noms[noms.length - 1] }
function phraseEquipe() {
  const actifs = COIFFEURS.filter((c) => c.actif)
  const parts = (Object.keys(A_POLE) as PoleId[]).map((p) => [liste(actifs.filter((c) => c.pole === p).map((c) => c.nom)), A_POLE[p]]).filter(([n]) => n).map(([n, t]) => n + " " + t)
  if (!parts.length) return ""
  const n = actifs.length
  return parts.join(", ") + ". " + (NOMBRES[n] || n + " paires") + " de mains, une seule bonne humeur."
}

/**
 * HuggoTapeTemplate: a loud, playful landing page for a tape brand where the
 * tape tells the story.
 *
 * Storyboard
 *  1. Load: thick rainbow arcs (orange, yellow, sky, blue) rise over the screen
 *     and the last, lime one becomes the hero.
 *  2. Hero: a 3D clear-tape roll drops onto the hill with a bounce, "We're
 *     [badge] here to" settles, and the giant headline pops in letter by
 *     letter with squash and stretch.
 *  3. Scroll: the roll rolls down the page and leaves a translucent printed
 *     strip behind it, which runs over the green collage and holds it down.
 *     Every collage piece slides in, settles, and gets its own bits of tape.
 *  4. A lime printed tape ribbon is unrolled along a wave by a second roll,
 *     with a marquee printed on it, into the orange section.
 *  5. Orange: masking tape is laid, the wall is painted, the tape is peeled,
 *     and crisp lines are left behind. Sticker flowers pop on.
 *  6. Pink: the shop. Four rolls drop in from a pile and get washi-taped on.
 *  7. Peach footer: the wordmark is duct-taped down.
 *
 * GSAP + ScrollTrigger inside one gsap.context; no pinning (sticky stages
 * instead). prefers-reduced-motion gets calm fades and a finished page.
 * Fonts: Bricolage Grotesque, Anton and Caveat (SIL OFL, Google Fonts). Every
 * object is drawn in CSS/SVG, so the page needs no image hosting.
 */

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger)

export type HuggoRollKind = "clear" | "print" | "masking" | "washi" | "duct" | "hair"

export type HuggoProduct = {
  name: string
  line: string
  price: string
  kind: HuggoRollKind
}

export interface HuggoTapeTemplateProps {
  /** Height of the hero and of the sticky masking stage. Must be a definite length. */
  height?: string
  /** Wordmark printed on the badge, rolls and footer. */
  brand?: string
  /** The two headline lines that pop in. */
  headline?: [string, string]
  /** Brand story on the peach card. */
  story?: string
  /** Items on the sticky note. The third one is ticked. */
  todo?: string[]
  /** Phrases printed on the wavy ribbon, separated by the badge. */
  marquee?: string[]
  /** Headline of the masking section, one line per entry. */
  maskHeadline?: string[]
  products?: HuggoProduct[]
  /** Play the rainbow preloader on mount. */
  preloader?: boolean
  /** Google Fonts stylesheet; null loads nothing (bring your own fonts). */
  fontHref?: string | null
  className?: string
  /** Ouvre le parcours de réservation, avec une prestation déjà choisie si fournie. */
  onBook?: (presta?: string) => void
  /** Ouvre la page « Réservations ». */
  onResas?: () => void
  /** Nombre de réservations enregistrées, affiché dans l'en-tête. */
  count?: number
}

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Anton&family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Caveat:wght@500..700&display=swap"

const DEFAULT_PRODUCTS: HuggoProduct[] = [
  { name: "Clear Grip", line: "48 mm packing tape that survives the moving truck.", price: "$6", kind: "clear" },
  { name: "Loud Print", line: "Lime printed tape that turns parcels into billboards.", price: "$8", kind: "print" },
  { name: "Clean Line", line: "Crepe masking that peels clean for 14 days.", price: "$7", kind: "masking" },
  { name: "Doodle Washi", line: "Tearable paper tape for journals, walls and gifts.", price: "$5", kind: "washi" },
]

const KIND_LABEL = { clear: "Coupe", print: "Couleur", masking: "Ruban", washi: "Brushing", duct: "Barbier", hair: "Bigoudi" }
const KIND_OF: Record<PoleId, HuggoRollKind> = { coupe: "clear", couleur: "print", barbier: "duct" }

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const REDUCE = "(prefers-reduced-motion: reduce)"
const FACETS = Array.from({ length: 32 }, (_, i) => i)
const REPEAT = 6
const v = (o: { [k: string]: string | number }) => o as React.CSSProperties

// #region badge
/** Die-cut sticker outline: n bumps around a circle of radius r, centred on 60,60. */
function scallop(r: number, bump: number, n: number) {
  const f = (a: number, rr: number) => (60 + rr * Math.cos(a)).toFixed(2) + " " + (60 + rr * Math.sin(a)).toFixed(2)
  let d = "M" + f(0, r)
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2
    const a1 = ((i + 1) / n) * Math.PI * 2
    d += " Q" + f((a0 + a1) / 2, r + bump * 2) + " " + f(a1, r)
  }
  return d + "Z"
}
// #endregion
const BADGE_OUT = scallop(51, 4.2, 14)
const BADGE_IN = scallop(46, 3.6, 14)

// ---- the colour stage, in its own 1600 x 1000 viewBox -----------------------------------------
/** The path the tint brush follows: one long colour stroke across the stage. */
const MK_PATH = "M -140 560 C 300 500, 560 610, 820 650 S 1250 790, 1760 760"
const MK_STRANDS = [
  { dy: 0, w: 120, c: "#8FA88A", o: 1 },
  { dy: -34, w: 18, c: "#B9CCB3", o: 0.9 },
  { dy: -12, w: 7, c: "#FFFCF7", o: 0.35 },
  { dy: 14, w: 12, c: "#A9BFA3", o: 0.8 },
  { dy: 36, w: 14, c: "#6E8A69", o: 0.85 },
]

/** The round die-cut sticker logo. */
export function HuggoBadge({ size, brand = "VAVOU", className }: { size?: number; brand?: string; className?: string }) {
  return (
    <svg className={"ht-badge" + (className ? " " + className : "")} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path d={BADGE_OUT} fill="#FFFCF7" />
      <path d={BADGE_IN} fill="#EE6F51" />
      <circle cx="60" cy="60" r="38.5" fill="none" stroke="#FFFCF7" strokeWidth="1.4" strokeDasharray="2.5 3.5" opacity="0.8" />
      <image href={IMG.monoBlanc} x="40" y="27" width="40" height="36" preserveAspectRatio="xMidYMid meet" />
      <text x="60" y="80" textAnchor="middle" className="ht-badge-word" fill="#FFFCF7" fontSize="15" letterSpacing="1.5">
        {brand}
      </text>
      <text x="60" y="90" textAnchor="middle" className="ht-badge-sub" fill="#2E2B28" fontSize="6.5" letterSpacing="2">
        COIFFURE
      </text>
      <ellipse cx="42" cy="30" rx="16" ry="6" fill="#fff" opacity="0.18" transform="rotate(-28 42 30)" />
    </svg>
  )
}

/** The flat end of a roll: tape layers, cardboard core and a printed label. */
function RollFace({ kind, brand, label }: { kind: HuggoRollKind; brand: string; label?: string }) {
  return (
    <div className={"ht-face ht-k-" + kind}>
      <div className="ht-face-core" />
      <div className="ht-face-label">
        <span className="ht-face-brand">{brand}</span>
        <span className="ht-face-kind">{label ?? KIND_LABEL[kind]}</span>
      </div>
      <div className="ht-face-gloss" />
    </div>
  )
}

/** A true 3D roll: 32 band facets around the x axis plus two end caps. */
function Roll3D({ kind, brand, label }: { kind: HuggoRollKind; brand: string; label?: string }) {
  return (
    <div className={"ht-roll ht-k-" + kind} aria-hidden="true">
      <div className="ht-roll-shadow" />
      <div className="ht-roll-body">
        {FACETS.map((i) => (
          <i key={i} className="ht-roll-facet" style={v({ "--i": i })} />
        ))}
        <div className="ht-roll-cap ht-roll-cap-a">
          <RollFace kind={kind} brand={brand} label={label} />
        </div>
        <div className="ht-roll-cap ht-roll-cap-b">
          <RollFace kind={kind} brand={brand} label={label} />
        </div>
      </div>
    </div>
  )
}

/** A torn piece of tape. Outer element places it, inner one is what animates. `peel` makes it a drag/press target. */
function Tape({ kind, x, y, w, r, peel }: { kind: HuggoRollKind; x: string; y: string; w: string; r: number; peel?: boolean }) {
  const pos = v({ left: x, top: y, width: w, "--r": r + "deg" })
  return peel ? (
    <i className={"ht-tp ht-tp-" + kind + " ht-peel"} style={pos} tabIndex={-1} aria-hidden="true">
      <b className="ht-tp-in" />
    </i>
  ) : (
    <i className={"ht-tp ht-tp-" + kind} style={pos} aria-hidden="true">
      <b className="ht-tp-in" />
    </i>
  )
}

function Daisy({ petals, color, center, className }: { petals: number; color: string; center: string; className: string }) {
  const angles = Array.from({ length: petals }, (_, i) => (i * 360) / petals)
  const rx = petals > 6 ? 11 : 15
  return (
    <svg className={"ht-daisy " + className} viewBox="-62 -62 124 124" aria-hidden="true">
      <g fill="#FFFCF7" stroke="#FFFCF7" strokeWidth="10" strokeLinejoin="round">
        {angles.map((a) => (
          <ellipse key={a} cx="0" cy="-25" rx={rx} ry="25" transform={"rotate(" + a + ")"} />
        ))}
      </g>
      <g fill={color}>
        {angles.map((a) => (
          <ellipse key={a} cx="0" cy="-25" rx={rx} ry="25" transform={"rotate(" + a + ")"} />
        ))}
      </g>
      <g fill="#000" opacity="0.08">
        {angles.map((a) => (
          <ellipse key={a} cx="3" cy="-22" rx={rx * 0.5} ry="18" transform={"rotate(" + a + ")"} />
        ))}
      </g>
      <circle r="15" fill={center} />
      <g fill="#8A3B26" opacity="0.45">
        <circle cx="-5" cy="-4" r="2" />
        <circle cx="4" cy="-6" r="1.8" />
        <circle cx="6" cy="4" r="2" />
        <circle cx="-3" cy="6" r="1.6" />
        <circle cx="0" cy="0" r="1.6" />
      </g>
      <ellipse cx="-16" cy="-34" rx="6" ry="13" fill="#fff" opacity="0.4" transform="rotate(-32 -16 -34)" />
    </svg>
  )
}

function LemonPrint({ uid }: { uid: string }) {
  const lemon =
    "M-30 0 Q-28 -3 -25 -6 C-21 -24 21 -24 25 -6 Q28 -3 30 0 Q28 3 25 6 C21 24 -21 24 -25 6 Q-28 3 -30 0Z"
  const leaf = "M0 0 C8 -15 26 -19 40 -12 C30 -1 13 5 0 0Z"
  return (
    <svg className="ht-lemon-svg" viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={uid + "lm"} cx="0.36" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#fff38a" />
          <stop offset="0.5" stopColor="#ffd42e" />
          <stop offset="1" stopColor="#f0a514" />
        </radialGradient>
        <linearGradient id={uid + "lg"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#6b4a00" stopOpacity="0.12" />
        </linearGradient>
        <pattern id={uid + "lp"} width="150" height="150" patternUnits="userSpaceOnUse" patternTransform="rotate(-9)">
          <rect width="150" height="150" fill="#fffcf2" />
          <path d="M118 22 l8 8 l-8 8 l-8 -8z M26 112 l8 8 l-8 8 l-8 -8z" fill="#17a08c" />
          <g transform="translate(112 108) rotate(14)">
            <circle r="23" fill="#f2b31a" />
            <circle r="20.5" fill="#fff4c6" />
            <circle r="18" fill="#ffdf4f" />
            <path d="M0 0 L0 -16 M0 0 L11.3 -11.3 M0 0 L16 0 M0 0 L11.3 11.3 M0 0 L0 16 M0 0 L-11.3 11.3 M0 0 L-16 0 M0 0 L-11.3 -11.3" stroke="#fff8dc" strokeWidth="1.8" strokeLinecap="round" />
            <circle r="2.4" fill="#fff8dc" />
            <path d={leaf} fill="#139a85" transform="translate(16 -16) rotate(-60) scale(.6)" />
          </g>
          <g transform="translate(54 50) rotate(-24) scale(1.18)">
            <path d={leaf} fill="#139a85" transform="translate(14 -10) rotate(-24)" />
            <path d={leaf} fill="#0d7f6d" transform="translate(14 -10) rotate(26) scale(.82)" />
            <path d="M14 -10 l20 -2" stroke="#0a5e51" strokeWidth="1.2" />
            <path d={lemon} fill={"url(#" + uid + "lm)"} stroke="#e08f0d" strokeWidth="1.4" />
            <ellipse cx="-9" cy="-8" rx="9" ry="4" fill="#fff" opacity="0.5" transform="rotate(-12 -9 -8)" />
            <g fill="#e39b12" opacity="0.5">
              <circle cx="8" cy="5" r="0.9" />
              <circle cx="14" cy="-2" r="0.9" />
              <circle cx="-2" cy="8" r="0.9" />
              <circle cx="18" cy="6" r="0.9" />
            </g>
          </g>
        </pattern>
      </defs>
      <rect width="300" height="380" fill={"url(#" + uid + "lp)"} />
      <rect width="300" height="380" fill={"url(#" + uid + "lg)"} />
    </svg>
  )
}

function GiftBow({ uid }: { uid: string }) {
  return (
    <svg className="ht-gift-bow" viewBox="0 0 220 160" aria-hidden="true">
      <defs>
        <linearGradient id={uid + "sat"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#f3eef5" />
          <stop offset="0.7" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ddd3e2" />
        </linearGradient>
      </defs>
      <g filter="drop-shadow(0 6px 5px rgba(120,0,60,.28))">
        <path d="M110 80 C96 104 74 132 62 154 L84 150 L92 166 C102 140 108 112 114 86Z" fill={"url(#" + uid + "sat)"} />
        <path d="M110 80 C124 104 146 130 160 152 L138 150 L130 165 C120 140 112 112 106 86Z" fill={"url(#" + uid + "sat)"} />
        <path d="M108 78 C80 40 30 26 22 52 C14 80 64 96 108 84Z" fill={"url(#" + uid + "sat)"} />
        <path d="M112 78 C140 40 190 26 198 52 C206 80 156 96 112 84Z" fill={"url(#" + uid + "sat)"} />
        <path d="M106 80 C82 58 50 48 40 58 C60 58 84 70 104 84Z" fill="#cdbfd6" opacity="0.6" />
        <path d="M114 80 C138 58 170 48 180 58 C160 58 136 70 116 84Z" fill="#cdbfd6" opacity="0.6" />
        <ellipse cx="110" cy="81" rx="15" ry="13" fill={"url(#" + uid + "sat)"} />
        <ellipse cx="106" cy="77" rx="6" ry="3.5" fill="#fff" />
      </g>
    </svg>
  )
}

export default function HuggoTapeTemplate({
  height = "100svh",
  brand = "VAVOU",
  headline = ["On rit,", "on coupe"],
  story = "Une frange à rattraper, le balayage dont vous rêvez, une barbe à dompter, un brushing avant le grand soir. On vous accueille avec le sourire, et on prend le temps.",
  todo = ["réserver en ligne", "arriver 5 min avant", "être accueilli avec une boisson chaude", "repartir avec le sourire"],
  marquee = ["UN SALON QUI RIT", "COUPE BIEN"],
  maskHeadline = ["Des", "lignes", "nettes"],
  preloader = true,
  fontHref = FONT_HREF,
  className,
  onBook = () => {},
  onResas = () => {},
  count = 0,
}: HuggoTapeTemplateProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const ctxRef = React.useRef(null as gsap.Context | null)
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const prochain = React.useMemo(() => prochainCreneau([{ presta: "coupe-femme", coiffeur: "any" }]), [count])

  const cycle = React.useMemo(() => {
    const out: string[] = []
    for (const p of marquee) {
      for (const ch of p) out.push(ch)
      out.push(" ", "@", " ")
    }
    return out
  }, [marquee])
  const items = React.useMemo(() => {
    const out: string[] = []
    for (let r = 0; r < REPEAT; r++) out.push(...cycle)
    return out
  }, [cycle])

  const go = (sec: string) => () => {
    const el = rootRef.current?.querySelector('[data-sec="' + sec + '"]')
    const smooth = !window.matchMedia(REDUCE).matches
    el?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" })
  }


  // ---- motion ----------------------------------------------------------------------------------
  useIso(() => {
    const root = rootRef.current
    if (!root) return
    const q = (s: string) => root.querySelector(s) as HTMLElement | null
    const qa = (s: string) => Array.from(root.querySelectorAll(s)) as HTMLElement[]
    const cleanups: (() => void)[] = []
    let alive = true

    const ctx = gsap.context(() => {
      // ---- the clear roll and the strip it leaves -------------------------------------------
      const run = q(".ht-run")
      const hero = q(".ht-hero")
      const roll = q(".ht-run .ht-roll")
      const body = q(".ht-run .ht-roll-body")
      const strip = q(".ht-strip")
      const tape = { p: 0, dy: 0, y0: 0, y1: 0, D: 160 }
      const measureTape = () => {
        if (!run || !hero || !roll || !strip) return
        tape.D = roll.offsetWidth
        tape.y0 = hero.offsetHeight - tape.D * 0.46
        tape.y1 = run.offsetHeight - tape.D * 0.62
        strip.style.top = tape.y0 + "px"
      }
      const drawTape = (full?: boolean) => {
        if (!roll || !body || !strip) return
        const { p, dy, y0, y1, D } = tape
        const dist = (y1 - y0) * p
        const y = y0 + dist + dy
        const spin = (-(dist + dy * 0.6) / (D / 2)) * 57.2958
        const tilt = -52 + 30 * Math.min(1, p * 7) - 22 * Math.max(0, (p - 0.92) * 12.5) + Math.sin(dist / 240) * 4
        roll.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)"
        body.style.setProperty("--tilt", tilt.toFixed(2) + "deg")
        body.style.setProperty("--spin", spin.toFixed(2) + "deg")
        strip.style.height = Math.max(0, full ? y1 - y0 : dist + D * 0.04).toFixed(1) + "px"
        strip.style.setProperty("--gy", (dist * 0.55).toFixed(1) + "px")
      }

      // ---- the lime ribbon: a sine wave, a marquee printed along it, a roll that lays it ------
      const banner = q(".ht-banner")
      const bsvg = q(".ht-bn-svg")
      const glyphLayer = q(".ht-bn-glyphs")
      const bClip = q(".ht-bn-cliprect")
      const bClip2 = q(".ht-bn-cliprect2")
      const bRoll = q(".ht-bn-roll")
      const glyphs = qa(".ht-mq-i")
      const perCycle = glyphs.length / REPEAT
      const bn = { W: 0, H: 0, A: 0, A0: 0, k: 0, mid: 0, T: 0, ph: 0.9, X: [0], Y: [0], S: [0], w: [0], h: [0], cum: [0], cyc: 1, off: 0, reveal: 0, boost: 0 }
      const buildWave = (A: number) => {
        if (!bsvg || !alive || !Number.isFinite(A + bn.ph + bn.mid + bn.k)) return
        const { W, H, T, mid, k, ph } = bn
        const X: number[] = []
        const Y: number[] = []
        const S: number[] = []
        let s = 0
        for (let x = -240; x <= W + 240; x += 4) {
          const y = mid + A * Math.sin(k * x + ph)
          if (X.length) s += Math.hypot(x - X[X.length - 1], y - Y[Y.length - 1])
          X.push(x)
          Y.push(y)
          S.push(s)
        }
        Object.assign(bn, { A, X, Y, S })
        let d = ""
        for (let i = 0; i < X.length; i += 2) d += (i ? " L" : "M") + X[i].toFixed(1) + " " + Y[i].toFixed(1)
        for (const p of Array.from(bsvg.querySelectorAll(".ht-bn-line"))) {
          p.setAttribute("d", d)
          const f = Number(p.getAttribute("data-w"))
          p.setAttribute("stroke-width", (T * f).toFixed(1))
        }
        const sheen = bsvg.querySelector(".ht-bn-sheen")
        if (sheen) sheen.setAttribute("transform", "translate(0 " + (-T * 0.24).toFixed(1) + ")")
        const fill = bsvg.querySelector(".ht-bn-fill")
        if (fill) fill.setAttribute("d", d + " L" + (W + 240) + " " + (H + 0.5) + " L-240 " + (H + 0.5) + "Z")
      }
      const measureBanner = () => {
        if (!banner || !bsvg || !glyphLayer) return
        const W = banner.clientWidth
        const H = banner.clientHeight
        const T = H * 0.34
        Object.assign(bn, { W, H, T, A0: H * 0.12, mid: H * 0.5, k: (2 * Math.PI) / Math.max(620, W * 0.7) })
        bsvg.setAttribute("viewBox", "0 0 " + W + " " + H)
        buildWave(bn.A0)
        glyphLayer.style.setProperty("--fs", (T * 0.58).toFixed(1) + "px")
        if (bRoll) bRoll.style.setProperty("--d", (T * 1.9).toFixed(1) + "px")
        bn.w = glyphs.map((g) => g.offsetWidth)
        bn.h = glyphs.map((g) => g.offsetHeight)
        bn.cum = []
        let c = 0
        for (const w of bn.w) {
          bn.cum.push(c)
          c += w
        }
        bn.cyc = Math.max(1, perCycle ? bn.cum[perCycle] ?? c : c)
      }
      const drawBanner = () => {
        if (!bn.W || !glyphLayer) return
        const { X, Y, S, A, k, W, mid } = bn
        const xr = -240 + (W + 480) * bn.reveal
        if (bClip) bClip.setAttribute("width", Math.max(0, xr + 240).toFixed(1))
        glyphLayer.style.clipPath = "polygon(-10% -60%, " + xr.toFixed(1) + "px -60%, " + xr.toFixed(1) + "px 160%, -10% 160%)"
        const base = -(((bn.off % bn.cyc) + bn.cyc) % bn.cyc)
        const last = S[S.length - 1]
        let j = 0
        for (let i = 0; i < glyphs.length; i++) {
          const el = glyphs[i]
          const s = base + bn.cum[i] + bn.w[i] / 2 + 60
          if (s < 0 || s > last) {
            el.style.visibility = "hidden"
            continue
          }
          while (j < S.length - 2 && S[j + 1] < s) j++
          const t = (s - S[j]) / Math.max(0.001, S[j + 1] - S[j])
          const x = X[j] + (X[j + 1] - X[j]) * t
          const y = Y[j] + (Y[j + 1] - Y[j]) * t
          const ang = Math.atan(A * k * Math.cos(k * x + bn.ph))
          el.style.visibility = x > W + 60 ? "hidden" : "visible"
          el.style.transform =
            "translate(" + (x - bn.w[i] / 2).toFixed(1) + "px," + (y - bn.h[i] / 2).toFixed(1) + "px) rotate(" + ang.toFixed(4) + "rad)"
        }
        if (bClip2) bClip2.setAttribute("x", xr.toFixed(1))
        if (bRoll) {
          // les ciseaux suivent la vague, pointe en avant, et claquent en avançant
          const d = bn.T * 2.6
          const sc = d / 200
          const y = mid + A * Math.sin(k * xr + bn.ph) - 12
          const ang = Math.atan(A * k * Math.cos(k * xr + bn.ph))
          bRoll.style.opacity = bn.reveal > 0.001 && bn.reveal < 0.999 ? "1" : "0"
          bRoll.style.width = d.toFixed(1) + "px"
          bRoll.style.height = (d / 2).toFixed(1) + "px"
          bRoll.style.transformOrigin = 125 * sc + "px " + 50 * sc + "px"
          bRoll.style.transform = "translate(" + (xr - 125 * sc).toFixed(1) + "px," + (y - 50 * sc).toFixed(1) + "px) rotate(" + ang.toFixed(4) + "rad)"
          bRoll.style.setProperty("--snip", (3 + 15 * Math.abs(Math.sin(xr / 26))).toFixed(1) + "deg")
        }
      }

      // ---- the masking stage: lay, paint, peel ---------------------------------------------------
      const mask = q(".ht-mask")
      const mkStrokes = qa(".ht-mk-stroke") as unknown as SVGPathElement[]
      const mkBrush = q(".ht-mk-brush")
      const mkGuide = q(".ht-mk-guide") as unknown as SVGPathElement | null
      const ms = { paint: 0, t: 0 }
      const drawMask = () => {
        const p = Math.min(1, Math.max(0, ms.paint))
        for (const st of mkStrokes) {
          const len = st.getTotalLength()
          if (!len || !isFinite(len)) continue
          st.style.strokeDasharray = len.toFixed(1) + " " + (len + 400).toFixed(1)
          st.style.strokeDashoffset = (len * (1 - p)).toFixed(1)
        }
        if (mkBrush && mkGuide) {
          const len = mkGuide.getTotalLength()
          if (len && isFinite(len)) {
            const at = len * p
            const a1 = mkGuide.getPointAtLength(Math.max(0, at - 2))
            const a2 = mkGuide.getPointAtLength(Math.min(len, at + 2))
            const pt = mkGuide.getPointAtLength(at)
            const ang = (Math.atan2(a2.y - a1.y, a2.x - a1.x) * 180) / Math.PI
            mkBrush.setAttribute("opacity", p > 0.001 && p < 0.999 ? "1" : "0")
            mkBrush.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ") rotate(" + (ang * 0.6 + 4 * Math.sin(p * 40)).toFixed(2) + ")")
          }
        }
      }
      const maskTimeline = (tl: gsap.core.Timeline) => {
        tl.to(ms, { paint: 1, duration: 0.78, ease: "power1.inOut" }, 0.04)
          .to(ms, { t: 1, duration: 1, ease: "none" }, 0)
        return tl
      }

      // ---- play: peel the collage tape off; drag across the hero to lay your own ----------------
      const calm = () => window.matchMedia(REDUCE).matches
      for (const tp of qa(".ht-peel")) {
        const bit = tp.querySelector(".ht-tp-in")
        let sx = 0
        let sy = 0
        let held = false
        const peel = (dx: number, dy: number) => {
          tp.classList.add("ht-peeled")
          tp.setAttribute("aria-hidden", "true")
          tp.tabIndex = -1
          const side = dx >= 0 ? 1 : -1
          ctx.add(() => {
            if (calm()) gsap.to(bit, { opacity: 0, duration: 0.3 })
            else gsap.to(bit, { x: dx * 3, y: dy * 3 + 280, rotation: side * 140, opacity: 0, duration: 0.95, ease: "power2.in" })
            // the last piece gone: the thing it held drops and tips
            const item = tp.closest("[data-drop]")
            if (item && !item.querySelector(".ht-peel:not(.ht-peeled)") && !calm())
              gsap.to(item, { y: "+=110", rotation: "+=" + side * 11, duration: 1.2, ease: "bounce.out" })
          })
        }
        const onDown = (e: PointerEvent) => {
          held = true
          sx = e.clientX
          sy = e.clientY
          tp.setPointerCapture(e.pointerId)
          tp.classList.add("ht-lifting")
        }
        const onMove = (e: PointerEvent) => {
          if (!held) return
          const dx = e.clientX - sx
          const dy = e.clientY - sy
          gsap.set(bit, { x: dx * 0.35, y: dy * 0.35, rotation: dx * 0.06, scale: 1.05 })
        }
        const onUp = (e: PointerEvent) => {
          if (!held) return
          held = false
          tp.classList.remove("ht-lifting")
          const dx = e.clientX - sx
          const dy = e.clientY - sy
          if (Math.hypot(dx, dy) > 46) peel(dx, dy)
          else ctx.add(() => gsap.to(bit, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.6, ease: "elastic.out(1,.4)" }))
        }
        const onKey = (e: KeyboardEvent) => {
          if (e.key !== "Enter" && e.key !== " ") return
          e.preventDefault()
          peel(24, 12)
        }
        tp.addEventListener("pointerdown", onDown)
        tp.addEventListener("pointermove", onMove)
        tp.addEventListener("pointerup", onUp)
        tp.addEventListener("pointercancel", onUp)
        tp.addEventListener("keydown", onKey)
        cleanups.push(() => {
          tp.removeEventListener("pointerdown", onDown)
          tp.removeEventListener("pointermove", onMove)
          tp.removeEventListener("pointerup", onUp)
          tp.removeEventListener("pointercancel", onUp)
          tp.removeEventListener("keydown", onKey)
        })
      }

      const doodles = q(".ht-doodles")
      if (hero && doodles && window.matchMedia("(pointer: fine)").matches) {
        let cur = null as HTMLElement | null
        let ox = 0
        let oy = 0
        const at = (e: PointerEvent) => {
          const r = hero.getBoundingClientRect()
          return [e.clientX - r.left, e.clientY - r.top]
        }
        const onDown = (e: PointerEvent) => {
          if (e.button !== 0 || (e.target as HTMLElement).closest("button,a,input")) return
          ;[ox, oy] = at(e)
          cur = document.createElement("i")
          cur.className = "ht-doodle"
          cur.textContent = (brand + " \u2726 ON RIT, ON COUPE \u2726 ").repeat(12)
          cur.style.left = ox + "px"
          cur.style.top = oy + "px"
          doodles.appendChild(cur)
          hero.setPointerCapture(e.pointerId)
        }
        const onMove = (e: PointerEvent) => {
          if (!cur) return
          const [x, y] = at(e)
          cur.style.width = Math.hypot(x - ox, y - oy).toFixed(1) + "px"
          cur.style.transform = "rotate(" + Math.atan2(y - oy, x - ox).toFixed(4) + "rad)"
        }
        const onUp = () => {
          const el = cur
          cur = null
          if (!el) return
          if (el.offsetWidth < 28) return el.remove()
          if (!calm()) ctx.add(() => gsap.fromTo(el, { scaleY: 1.6, opacity: 0.6 }, { scaleY: 1, opacity: 1, duration: 0.4, ease: "back.out(3)" }))
          // keep the hero readable: the oldest strip falls off once there are eight
          while (doodles.children.length > 8) doodles.firstElementChild?.remove()
        }
        hero.addEventListener("pointerdown", onDown)
        hero.addEventListener("pointermove", onMove)
        hero.addEventListener("pointerup", onUp)
        hero.addEventListener("pointercancel", onUp)
        cleanups.push(() => {
          hero.removeEventListener("pointerdown", onDown)
          hero.removeEventListener("pointermove", onMove)
          hero.removeEventListener("pointerup", onUp)
          hero.removeEventListener("pointercancel", onUp)
          doodles.replaceChildren()
        })
      }

      const refreshAll = () => {
        measureTape()
        measureBanner()
      }

      const mm = gsap.matchMedia()

      // ---- reduced motion: calm fades over a finished page --------------------------------------
      mm.add(REDUCE, () => {
        const still = () => {
          refreshAll()
          tape.p = 0
          tape.dy = 0
          drawTape(true)
          bn.reveal = 1
          drawBanner()
        }
        still()
        maskTimeline(gsap.timeline({ paused: true, onUpdate: drawMask })).progress(1)
        drawMask()
        gsap.from(qa(".ht-hero-copy, .ht-hero-note, .ht-cue"), { opacity: 0, duration: 0.9, ease: "power1.out" })
        for (const el of qa("[data-drop], .ht-prod, .ht-word, .ht-mask-copy, .ht-daisy"))
          gsap.from(el, { opacity: 0, duration: 0.8, ease: "power1.out", scrollTrigger: { trigger: el, start: "top 92%" } })
        const ro = new ResizeObserver(still)
        ro.observe(root)
        if (document.fonts) document.fonts.ready.then(() => alive && still())
        return () => ro.disconnect()
      })

      // ---- full choreography ---------------------------------------------------------------------
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        refreshAll()
        drawTape()
        drawBanner()

        // load: rainbow arcs rise, the roll drops in, the letters pop
        const pre = q(".ht-pre")
        const letters = qa(".ht-l")
        gsap.set(letters, { opacity: 0, transformOrigin: "50% 100%" })
        gsap.set(qa(".ht-kw"), { opacity: 0, y: 14 })
        gsap.set(q(".ht-kicker .ht-badge"), { scale: 0, rotation: -160 })
        gsap.set(qa(".ht-hero-note, .ht-cue, .ht-hero-cta"), { opacity: 0 })
        tape.dy = -(tape.y0 + tape.D * 1.2)
        drawTape()

        const intro = gsap.timeline({ paused: true })
        let t0 = 0
        if (pre && preloader) {
          gsap.set(pre, { autoAlpha: 1 })
          const bands = qa(".ht-pre-band")
          intro
            .to(q(".ht-pre-label"), { opacity: 0, y: -30, duration: 0.35, ease: "power2.in" }, 0.1)
            .fromTo(bands, { yPercent: 64 }, { yPercent: -36, duration: 1.15, ease: "power3.inOut", stagger: 0.13 }, 0)
            .set(pre, { autoAlpha: 0 }, 0.13 * (bands.length - 1) + 1.1)
          t0 = 0.13 * (bands.length - 1) + 0.75
          const n = { v: 0 }
          const num = q(".ht-pre-num")
          gsap.to(n, { v: 100, duration: 0.8, ease: "power2.out", onUpdate: () => num && (num.textContent = Math.round(n.v) + "%") })
        }
        intro.to(tape, { dy: 0, duration: 1.05, ease: "bounce.out", onUpdate: () => drawTape() }, t0)
        intro
          .to(qa(".ht-kw"), { opacity: 1, y: 0, duration: 0.5, ease: "back.out(2)", stagger: 0.12 }, t0 + 0.2)
          .to(q(".ht-kicker .ht-badge"), { scale: 1, rotation: -8, duration: 0.8, ease: "back.out(2.2)" }, t0 + 0.25)
        const order = gsap.utils.shuffle(letters.slice())
        order.forEach((el, i) => {
          const t = t0 + 0.35 + i * 0.055
          intro
            .fromTo(el, { opacity: 0, scaleX: 1.55, scaleY: 0.12, y: 50 }, { opacity: 1, scaleX: 0.78, scaleY: 1.32, y: -46, duration: 0.2, ease: "power2.out" }, t)
            .to(el, { scaleX: 1.22, scaleY: 0.8, y: 0, duration: 0.14, ease: "power2.in" }, t + 0.2)
            .to(el, { scaleX: 1, scaleY: 1, duration: 0.7, ease: "elastic.out(1,.32)" }, t + 0.34)
        })
        intro.to(qa(".ht-hero-note, .ht-cue, .ht-hero-cta"), { opacity: 1, duration: 0.6, stagger: 0.1 }, t0 + 1.1)

        let ready = false
        const fonts = document.fonts ? document.fonts.ready : Promise.resolve()
        Promise.race([fonts, new Promise((r) => setTimeout(r, 1600))]).then(() => {
          if (!alive) return
          ready = true
          refreshAll()
          ScrollTrigger.refresh()
          intro.play()
        })

        // headline letters jiggle under the pointer once they've landed
        const h1 = q(".ht-h1")
        const onOver = (e: Event) => {
          const el = (e.target as HTMLElement).closest(".ht-l")
          if (!el || !ready || intro.isActive()) return
          ctx.add(() =>
            gsap.fromTo(el, { scaleX: 1.25, scaleY: 0.72 }, { scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1,.28)", overwrite: "auto" }),
          )
        }
        if (h1 && window.matchMedia("(pointer: fine)").matches) {
          h1.addEventListener("pointerover", onOver)
          cleanups.push(() => h1.removeEventListener("pointerover", onOver))
        }

        // scroll: the roll travels and lays the strip
        const onInit = () => refreshAll()
        const onDone = () => {
          drawTape()
          drawBanner()
        }
        ScrollTrigger.addEventListener("refreshInit", onInit)
        ScrollTrigger.addEventListener("refresh", onDone)
        cleanups.push(() => {
          ScrollTrigger.removeEventListener("refreshInit", onInit)
          ScrollTrigger.removeEventListener("refresh", onDone)
        })
        gsap.to(tape, {
          p: 1,
          ease: "none",
          onUpdate: () => drawTape(),
          scrollTrigger: {
            trigger: run,
            start: "top top",
            end: () => "+=" + Math.max(200, tape.y1 - window.innerHeight * 0.62),
            scrub: 0.7,
            invalidateOnRefresh: true,
          },
        })

        // collage pieces slide in, settle, then their tape slaps on
        qa("[data-drop]").forEach((el, i) => {
          const s = i % 2 ? 1 : -1
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none none" } })
          tl.from(el, { y: 170, x: s * 80, rotation: s * 16, scale: 1.07, opacity: 0, duration: 1.05, ease: "back.out(1.5)" })
          const bits = el.querySelectorAll(".ht-tp-in")
          if (bits.length) tl.from(bits, { scale: 1.8, opacity: 0, duration: 0.28, ease: "power4.in", stagger: 0.09 }, 0.6)
        })

        // ribbon: unrolled by the lime roll, marquee speeds up with scroll velocity
        gsap.to(bn, {
          reveal: 1,
          ease: "none",
          onUpdate: drawBanner,
          scrollTrigger: { trigger: banner, start: "top 92%", end: "top 30%", scrub: 0.6 },
        })
        const tick = (_t: number, dt: number) => {
          bn.off += (dt / 1000) * (70 + bn.boost)
          // the ribbon ripples while the page moves, then lies flat again
          if (bn.boost > 2) {
            bn.ph += (dt / 1000) * bn.boost * 0.004
            buildWave(bn.A0 * (1 + Math.min(0.55, bn.boost / 900)))
          } else if (bn.A !== bn.A0) buildWave(bn.A0)
          bn.boost *= 0.93
          drawBanner()
        }
        ScrollTrigger.create({
          trigger: banner,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => (self.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)),
          onUpdate: (self) => {
            const vel = Math.abs(self.getVelocity())
            if (Number.isFinite(vel)) bn.boost = Math.min(700, Math.max(bn.boost, vel * 0.35))
          },
        })
        cleanups.push(() => gsap.ticker.remove(tick))

        // masking: one scrubbed timeline over a sticky stage
        maskTimeline(
          gsap.timeline({
            onUpdate: drawMask,
            scrollTrigger: { trigger: mask, start: "top top", end: "bottom bottom", scrub: 0.6 },
          }),
        )
        gsap.from(qa(".ht-daisy"), {
          scale: 0,
          rotation: -120,
          duration: 0.9,
          ease: "back.out(2.4)",
          stagger: 0.08,
          scrollTrigger: { trigger: mask, start: "top 55%", toggleActions: "play none none reverse" },
        })
        gsap.from(qa(".ht-mask-h .ht-ml"), {
          yPercent: 110,
          rotation: 6,
          duration: 0.9,
          ease: "back.out(1.6)",
          stagger: 0.1,
          scrollTrigger: { trigger: mask, start: "top 55%", toggleActions: "play none none reverse" },
        })
        for (const el of qa(".ht-daisy")) {
          gsap.to(el, { yPercent: -60 * Number(el.getAttribute("data-depth") || 1), ease: "none", scrollTrigger: { trigger: mask, start: "top bottom", end: "bottom top", scrub: true } })
        }

        // joints between sections: a strip of tape is laid across each seam
        for (const j of qa(".ht-join")) {
          gsap.fromTo(
            j.querySelector(".ht-join-in"),
            { scaleX: 0 },
            { scaleX: 1, ease: "none", scrollTrigger: { trigger: j, start: "top 96%", end: "top 50%", scrub: 0.5 } },
          )
        }

        // shop: the rolls drop out of a pile, then washi gets slapped on
        const cards = qa(".ht-prod")
        const shopTl = gsap.timeline({ scrollTrigger: { trigger: q(".ht-shop-grid"), start: "top 82%", toggleActions: "play none none reverse" } })
        shopTl.from(cards, {
          y: 220,
          x: (i: number) => (1.5 - i) * 90,
          rotation: (i: number) => [-16, 11, -8, 14][i % 4],
          opacity: 0,
          duration: 1.05,
          ease: "back.out(1.4)",
          stagger: 0.1,
        })
        shopTl.from(qa(".ht-prod .ht-tp-in"), { scale: 1.8, opacity: 0, duration: 0.26, ease: "power4.in", stagger: 0.05 }, 0.7)

        // footer: letters bounce in, duct tape crosses them out
        const word = q(".ht-word")
        const footTl = gsap.timeline({ scrollTrigger: { trigger: word, start: "top 85%", toggleActions: "play none none reverse" } })
        footTl
          .from(qa(".ht-word-l"), { yPercent: 70, scaleY: 0.3, opacity: 0, duration: 0.8, ease: "back.out(2)", stagger: 0.07 })
          .from(qa(".ht-word .ht-tp-in"), { scale: 2, opacity: 0, duration: 0.25, ease: "power4.in", stagger: 0.06 }, 0.55)

        const ro = new ResizeObserver(() => ScrollTrigger.refresh())
        ro.observe(root)
        return () => ro.disconnect()
      })
    }, root)
    ctxRef.current = ctx
    return () => {
      alive = false
      ctx.revert()
      ctxRef.current = null
      for (const fn of cleanups) fn()
    }
  }, [preloader, items.length, brand])

  return (
    <div ref={rootRef} className={"ht-root" + (className ? " " + className : "")} style={v({ "--h": height })}>

      {preloader && (
        <div className="ht-pre" aria-hidden="true">
          <div className="ht-pre-label">
            <span className="ht-pre-word">On vous installe</span>
            <span className="ht-pre-num">0%</span>
          </div>
          {["#F9D3C3", "#F4A28C", "#FFFAF4", "#5E7859", "#A9BFA3"].map((c) => (
            <i key={c} className="ht-pre-band" style={{ background: c }} />
          ))}
        </div>
      )}

      <header className="ht-nav">
        <div className="ht-nav-in">
          <button type="button" className="ht-nav-brand" onClick={go("top")} aria-label="Vavou Coiffure, retour en haut">
            <HuggoBadge brand={brand} />
          </button>
          <nav className="ht-nav-links" aria-label="Sections">
            <button type="button" onClick={go("stories")}>
              Le salon
            </button>
            <button type="button" onClick={go("tricks")}>
              L&rsquo;équipe
            </button>
            <button type="button" onClick={go("shop")}>
              La carte
            </button>
            <button type="button" className="ht-nav-cta" onClick={() => onBook()}>
              Réserver
            </button>
          </nav>
          <button type="button" className="ht-bag" onClick={onResas}>
            Espace gérante
          </button>
        </div>
      </header>

      <div className="ht-run">
        <section className="ht-hero" data-sec="top" id="contenu" tabIndex={-1}>
          <svg className="ht-hill" viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 150 Q800 -10 1600 150 L1600 300 L0 300Z" fill="#6A8665" />
            <path d="M0 176 Q800 16 1600 176 L1600 300 L0 300Z" fill="#5E7859" />
          </svg>
          <div className="ht-hero-copy">
            <p className="ht-kicker">
              <span className="ht-kw">Chez</span>
              <HuggoBadge brand={brand} />
              <span className="ht-kw">c&rsquo;est simple :</span>
            </p>
            <h1 className="ht-h1" aria-label={headline.join(" ")}>
              {headline.map((line, li) => (
                <span key={li} className="ht-h1-line" aria-hidden="true">
                  {Array.from(line).map((ch, i) =>
                    ch === " " ? (
                      <span key={i} className="ht-sp" />
                    ) : (
                      <span key={i} className="ht-l">
                        {ch}
                      </span>
                    ),
                  )}
                </span>
              ))}
            </h1>
          </div>
          <button type="button" className="ht-btn ht-hero-cta" onClick={() => onBook()}>
            Prendre rendez-vous &rarr;
          </button>
          <p className="ht-hero-note">
            <b>24/7</b> Résa en ligne
          </p>
          <p className="ht-cue">
            Défilez pour découvrir le salon <span aria-hidden="true">&darr;</span>
          </p>
        </section>

        <section className="ht-collage" data-sec="stories" aria-label="Le salon">
          <div className="ht-board">
            <div className="ht-item ht-i-head" style={v({ "--r": "-3deg" })}>
              <div className="ht-in" data-drop>
                <p className="ht-label">01 &mdash; Le salon</p>
                <p className="ht-hint" aria-hidden="true">psst, enlevez les pinces &rarr;</p>
                <h2 className="ht-collage-h">
                  Pour toutes
                  <br />
                  les têtes
                </h2>
              </div>
            </div>

            <div className="ht-item ht-i-card" style={v({ "--r": "1.5deg" })}>
              <div className="ht-in" data-drop>
                <article className="ht-card ht-paper">
                  <p className="ht-card-k">Notre histoire &middot; depuis 2019</p>
                  <p className="ht-card-t">{story}</p>
                  <p className="ht-card-sign">&mdash; Vavou et toute l&rsquo;équipe</p>
                </article>
                <Tape kind="masking" x="88%" y="2%" w="30%" r={38} peel />
                <Tape kind="masking" x="86%" y="98%" w="26%" r={-30} peel />
              </div>
            </div>

            <div className="ht-item ht-i-note" style={v({ "--r": "-4deg" })}>
              <div className="ht-in" data-drop>
                <div className="ht-note">
                  <p className="ht-note-h">à faire</p>
                  <ul>
                    {todo.map((t, i) => (
                      <li key={i} className={i === 0 ? "ht-done" : undefined}>
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
                <Tape kind="clear" x="50%" y="1%" w="56%" r={-4} peel />
              </div>
            </div>

            <div className="ht-item ht-i-lemon" style={v({ "--r": "-4deg" })}>
              <div className="ht-in" data-drop>
                <figure className="ht-polaroid ht-paper ht-pol-tall">
                  <img src={IMG.prestation} alt="Une coiffeuse en pleine prestation chez Vavou" />
                  <figcaption>fait avec amour &hearts;</figcaption>
                </figure>
                <Tape kind="masking" x="34%" y="2%" w="44%" r={-14} peel />
                <Tape kind="clear" x="90%" y="94%" w="34%" r={48} peel />
              </div>
            </div>

            <div className="ht-item ht-i-gift" style={v({ "--r": "3deg" })}>
              <div className="ht-in" data-drop>
                <figure className="ht-polaroid ht-paper">
                  <img src={IMG.facade} alt="La façade du salon Vavou Coiffure" />
                  <figcaption>votre salon de quartier<small>12 rue de la Loge · 34000 Montpellier</small></figcaption>
                </figure>
                <Tape kind="clear" x="8%" y="64%" w="30%" r={70} peel />
              </div>
            </div>

            <div className="ht-item ht-i-ticket" style={v({ "--r": "5deg" })}>
              <div className="ht-in" data-drop>
                <button type="button" className="ht-ticket ht-paper" onClick={() => onBook("coupe-femme")}>
                  <span className="ht-ticket-k">Prochain créneau libre</span>
                  <span className="ht-ticket-big">{prochain ? dateCourte(prochain.jour) + " · " + hhmm(prochain.t).replace(":", "h") : "Bientôt"}</span>
                  <span className="ht-ticket-s">{prochain ? MOIS[parseDate(prochain.jour).getUTCMonth()] + " · coupe femme" : "à réserver en ligne"} &rarr;</span>
                </button>
                <Tape kind="print" x="50%" y="0%" w="64%" r={-3} peel />
              </div>
            </div>

            <div className="ht-item ht-i-quote" style={v({ "--r": "-3deg" })}>
              <div className="ht-in" data-drop>
                <blockquote className="ht-fine">
                  <p className="ht-fine-q">&laquo;&nbsp;Un salon qui ne rit pas, c&rsquo;est un salon qui ne coupe pas bien.&nbsp;&raquo;</p>
                  <p className="ht-fine-who">Eva, dite Vavou, gérante du salon</p>
                </blockquote>
              </div>
            </div>

            <div className="ht-item ht-i-seal" style={v({ "--r": "10deg" })}>
              <div className="ht-in" data-drop>
                <div className="ht-seal">
                  <span>La carte</span>
                  <b>7</b>
                  <span>prestations</span>
                </div>
              </div>
            </div>
          </div>
        </section>

      </div>

      <div className="ht-banner" aria-hidden="true">
        <svg className="ht-bn-svg" preserveAspectRatio="none">
          <defs>
            <clipPath id={uid + "bc"}>
              <rect className="ht-bn-cliprect" x="-240" y="-400" width="0" height="2000" />
            </clipPath>
            <clipPath id={uid + "bd"}>
              <rect className="ht-bn-cliprect2" x="-240" y="-400" width="99999" height="2000" />
            </clipPath>
          </defs>
          <path className="ht-bn-fill" fill="#EE6F51" />
          {/* pointillés de découpe, encore à couper */}
          <g clipPath={"url(#" + uid + "bd)"}>
            <path className="ht-bn-line" data-w="0.05" fill="none" stroke="#FFFCF7" strokeDasharray="14 10" strokeLinecap="round" transform="translate(0 -12)" />
          </g>
          {/* bord coupé net, derrière les ciseaux */}
          <g className="ht-bn-band" clipPath={"url(#" + uid + "bc)"}>
            <path className="ht-bn-line" data-w="0.035" fill="none" stroke="rgba(255,252,247,.85)" transform="translate(0 -12)" />
          </g>
        </svg>
        <div className="ht-bn-glyphs" />
        <div className="ht-bn-roll ht-scissors">
          <svg viewBox="0 0 200 100" aria-hidden="true">
            <g className="ht-sc-a">
              <path d="M98 45 L197 48.5 Q199 50 196 51.2 L98 54Z" fill="#E6E2DC" stroke="#8C857B" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M104 47.5 L190 49.6" stroke="#FFFFFF" strokeWidth="1.6" opacity=".8" />
              <path d="M112 50 L64 30" stroke="#EE6F51" strokeWidth="11" strokeLinecap="round" />
              <circle cx="44" cy="24" r="19" fill="none" stroke="#EE6F51" strokeWidth="10" />
              <circle cx="44" cy="24" r="19" fill="none" stroke="#C9502F" strokeWidth="2" opacity=".5" />
            </g>
            <g className="ht-sc-b">
              <path d="M98 55 L197 51.5 Q199 50 196 48.8 L98 46Z" fill="#D6D1C9" stroke="#8C857B" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M112 50 L64 70" stroke="#5E7859" strokeWidth="11" strokeLinecap="round" />
              <circle cx="44" cy="76" r="19" fill="none" stroke="#5E7859" strokeWidth="10" />
              <circle cx="44" cy="76" r="19" fill="none" stroke="#3F513B" strokeWidth="2" opacity=".5" />
            </g>
            <circle cx="112" cy="50" r="6.5" fill="#FFFCF7" stroke="#2E2B28" strokeWidth="2.2" />
            <circle cx="112" cy="50" r="2" fill="#2E2B28" />
          </svg>
        </div>
      </div>

      <section className="ht-mask" data-sec="tricks" aria-label="L'équipe">
        <div className="ht-mask-stage">
          <svg className="ht-mask-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id={uid + "bh"} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#2E2B28" />
                <stop offset="0.45" stopColor="#5A534B" />
                <stop offset="1" stopColor="#2E2B28" />
              </linearGradient>
              <linearGradient id={uid + "bb"} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#F4EEE4" />
                <stop offset="0.45" stopColor="#E7DCCB" />
                <stop offset="0.7" stopColor="#8FA88A" />
                <stop offset="1" stopColor="#6E8A69" />
              </linearGradient>
            </defs>
            <g className="ht-mk-shift">
            <path className="ht-mk-guide" d={MK_PATH} fill="none" stroke="none" />
            <g className="ht-mk-paint" filter="drop-shadow(0 6px 4px rgba(80,30,0,.22))">
              {MK_STRANDS.map((st, i) => (
                <path
                  key={i}
                  className="ht-mk-stroke"
                  d={MK_PATH}
                  transform={"translate(0 " + st.dy + ")"}
                  fill="none"
                  stroke={st.c}
                  strokeOpacity={st.o}
                  strokeWidth={st.w}
                  strokeLinecap="round"
                  style={{ strokeDasharray: "0 99999" }}
                />
              ))}
            </g>
            <g className="ht-mk-brush" opacity="0">
              <g transform="scale(.72) rotate(-32)">
                <ellipse cx="6" cy="6" rx="58" ry="12" fill="rgba(70,25,0,.18)" />
                <path d="M -52 0 C -50 -30 -44 -58 -40 -78 L 40 -78 C 44 -58 50 -30 52 0 C 30 8 -30 8 -52 0 Z" fill={"url(#" + uid + "bb)"} stroke="#5E7859" strokeWidth="2" />
                <g stroke="#FFFCF7" strokeOpacity="0.45" strokeWidth="2" fill="none">
                  <path d="M -30 -74 L -34 -6" />
                  <path d="M -10 -74 L -11 -4" />
                  <path d="M 10 -74 L 11 -4" />
                  <path d="M 30 -74 L 34 -6" />
                </g>
                <rect x="-46" y="-104" width="92" height="28" rx="5" fill="#C9CFC7" stroke="#7B8578" strokeWidth="2" />
                <rect x="-46" y="-96" width="92" height="5" fill="#FFFCF7" opacity="0.6" />
                <path d="M -34 -104 L -16 -330 L -9 -370 L 0 -420 L 9 -370 L 16 -330 L 34 -104 Z" fill={"url(#" + uid + "bh)"} />
                <path d="M -20 -130 L -8 -320" stroke="#FFFCF7" strokeOpacity="0.25" strokeWidth="5" strokeLinecap="round" />
                <circle cx="0" cy="-150" r="9" fill="#EE6F51" />
              </g>
            </g>
            </g>
          </svg>

          <h2 className="ht-mask-h" aria-label={maskHeadline.join(" ")}>
            {maskHeadline.map((l, i) => (
              <span key={i} className="ht-ml-wrap" aria-hidden="true">
                <span className="ht-ml">{l}</span>
              </span>
            ))}
          </h2>

          <div className="ht-mask-copy">
            <p className="ht-label">02 &mdash; L&rsquo;équipe</p>
            <div className={"ht-team" + (COIFFEURS.filter((c) => c.actif).length > 6 ? " ht-team-n" : "")} aria-label="Les coiffeurs du salon" style={{ ["--n" as string]: Math.max(1, COIFFEURS.filter((c) => c.actif).length), ["--nm" as string]: Math.min(5, Math.max(1, COIFFEURS.filter((c) => c.actif).length)) } as React.CSSProperties}>
              {COIFFEURS.filter((c) => c.actif).map((c) => (
                <span key={c.id} className="ht-team-m">
                  {(c.photo || PHOTOS[c.id]) ? (
                    <i className="ht-team-ph" style={{ background: c.couleur }} aria-hidden="true">
                      <img src={(c.photo || PHOTOS[c.id])} alt="" />
                    </i>
                  ) : (
                    <i style={{ background: c.couleur }} aria-hidden="true">{c.nom[0]}</i>
                  )}
                  <b>{c.nom}</b>
                  <small>{POLE_COURT[c.pole]}</small>
                </span>
              ))}
            </div>
            <p>
              {phraseEquipe()}
            </p>
            <button type="button" className="ht-btn" onClick={() => onBook()}>
              Choisir mon coiffeur
            </button>
          </div>

          <Daisy petals={8} color="#FFEFE4" center="#EE6F51" className="ht-d1" />
          <Daisy petals={6} color="#A9BFA3" center="#FFEFE4" className="ht-d2" />
          <Daisy petals={10} color="#F9D3C3" center="#5E7859" className="ht-d3" />
          <Daisy petals={6} color="#5E7859" center="#F9D3C3" className="ht-d4" />
          <Daisy petals={8} color="#FFFCF7" center="#8FA88A" className="ht-d5" />
        </div>
      </section>

      <section className="ht-shop ht-grainy" data-sec="shop" aria-label="La carte">
        <div className="ht-join ht-join-masking" aria-hidden="true">
          <i className="ht-join-in" />
        </div>
        <div className="ht-shop-head">
          <p className="ht-label">03 &mdash; La carte</p>
          <h2 className="ht-shop-h">
            Choisissez
            <br />
            votre soin
          </h2>
          <p className="ht-shop-sub">
            Sept prestations, des prix fixes. L&rsquo;acompte est affiché à titre indicatif : rien à payer en ligne pour l&rsquo;instant. Cheveux très
            longs (au-delà des omoplates) : +10&nbsp;€ au salon sur couleur racine et balayage.
          </p>
        </div>
        <div className="ht-shop-grid">
          {PRESTATIONS.map((p) => {
            return (
              <article key={p.id} className="ht-prod">
                <Tape kind="washi" x="18%" y="0%" w="36%" r={-28} />
                <Tape kind="washi" x="84%" y="1%" w="30%" r={22} />
                <div className="ht-prod-roll">
                  <ToolArt id={p.id} />
                </div>
                <h3 className="ht-prod-name">{p.nom}</h3>
                <p className="ht-prod-line">
                  {dureeTxt(p.duree)} &middot; {p.poles.map((k) => POLES[k]).join(" ou ")}
                  {p.premium && <span className="ht-prem">Premium</span>}
                  <br />
                  <small>Acompte indicatif {Math.round((p.premium ? 0.4 : 0.1) * 100)}&nbsp;% ({euro(acompte(p))})</small>
                </p>
                <div className="ht-prod-foot">
                  <span className="ht-prod-price">{euro(p.prix)}</span>
                  <button type="button" className="ht-btn ht-btn-sm" onClick={() => onBook(p.id)} aria-label={"Réserver : " + p.nom}>
                    Réserver
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <footer className="ht-foot ht-grainy">
        <div className="ht-join ht-join-duct" aria-hidden="true">
          <i className="ht-join-in" />
        </div>
        <div className="ht-foot-top">
          <div>
            <p className="ht-label">04 &mdash; On vous attend</p>
            <p className="ht-foot-h">Du mardi au samedi, de 9&nbsp;h à 19&nbsp;h.</p>
            <p className="ht-foot-s">Réservation en ligne de 24&nbsp;h à 1 mois à l&rsquo;avance, par créneaux de 15 minutes.</p>
          </div>
          <div className="ht-form">
            <button type="button" className="ht-btn" onClick={() => onBook()}>
              Prendre rendez-vous
            </button>
            <button type="button" className="ht-btn ht-btn-ghost" onClick={onResas}>
              Espace gérante
            </button>
          </div>
        </div>
        <div className="ht-word" aria-label={brand}>
          {Array.from(brand).map((ch, i) => (
            <span key={i} className="ht-word-l" aria-hidden="true">
              {ch}
              <Tape kind="duct" x="50%" y="46%" w="72%" r={i % 2 ? 34 : -36} />
            </span>
          ))}
        </div>
        <div className="ht-foot-bar">
          <span>&copy; 2026 Vavou Coiffure &middot; salon de quartier depuis 2019</span>
        </div>
      </footer>
    </div>
  )
}

export const CSS = `
.ht-root{--ht-lime:#A9BFA3;--ht-lime2:#C9D8C4;--ht-grass:#5E7859;--ht-ink:#2E2B28;--ht-brown:#8A3B26;--ht-cocoa:#2E2B28;--ht-peach:#F9D3C3;--ht-orange:#EE6F51;--ht-action:#D63A15;--ht-mask-bg:#E55A3A;--ht-action-hover:#B8300F;--ht-pink:#F4A28C;--ht-blush:#F7C3B3;--ht-yellow:#FFEFE4;--ht-paper:#FFFAF4;--ht-display:"Bricolage Grotesque","Arial Narrow",system-ui,sans-serif;--ht-cond:"Anton","Impact","Arial Narrow",sans-serif;--ht-hand:"Caveat","Segoe Print","Comic Sans MS",cursive;--ht-noise:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .6 0'/></filter><rect width='180' height='180' filter='url(%23n)'/></svg>");position:relative;isolation:isolate;width:100%;container:ht/inline-size;overflow-x:clip;background:var(--ht-lime);color:var(--ht-ink);font-family:var(--ht-display);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.ht-root :where(button){font:inherit;color:inherit;cursor:pointer}
.ht-root :where(p,h1,h2,h3,ul){margin:0}
.ht-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ht-badge{display:block;width:100%;height:auto;max-width:none;overflow:visible}
.ht-badge-word{font-family:var(--ht-display);font-weight:800;font-stretch:75%;letter-spacing:.5px}
.ht-badge-sub{font-family:var(--ht-display);font-weight:700}
.ht-label{font-family:var(--ht-display);font-weight:700;font-stretch:90%;font-size:clamp(12px,1cqw,14px);letter-spacing:.14em;text-transform:uppercase}
.ht-grainy{position:relative}
.ht-grainy::before,.ht-paper::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:var(--ht-noise);opacity:.14;mix-blend-mode:multiply;border-radius:inherit}
.ht-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;border:2.5px solid var(--ht-cocoa);background:var(--ht-action);color:var(--ht-paper);text-decoration:none;border-radius:999px;padding:.75em 1.4em;font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.05em;font-size:14px;box-shadow:0 4px 0 var(--ht-cocoa);transition:transform .15s,box-shadow .15s}
.ht-btn:hover{transform:translateY(-2px);box-shadow:0 6px 0 var(--ht-cocoa)}
.ht-btn:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ht-cocoa)}
.ht-btn:focus-visible,.ht-nav-in button:focus-visible,.ht-input:focus-visible{outline:3px solid var(--ht-cocoa);outline-offset:3px}
.ht-btn-sm{font-size:14px;padding:.6em 1em}

.ht-pre{position:absolute;left:0;right:0;top:0;height:max(var(--h),600px);z-index:40;overflow:hidden;background:var(--ht-orange);pointer-events:none;visibility:hidden}
.ht-pre-band{position:absolute;left:-35%;width:170%;top:0;height:165%;border-radius:50% 50% 0 0/22% 22% 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.08)}
.ht-pre-label{position:absolute;left:0;right:0;top:44%;display:flex;flex-direction:column;align-items:center;color:var(--ht-cocoa);z-index:1}
.ht-pre-word{font-weight:800;font-stretch:75%;text-transform:uppercase;font-size:clamp(28px,4cqw,56px);line-height:1}
.ht-pre-num{font-weight:700;font-size:14px;letter-spacing:.2em;margin-top:8px}

.ht-nav{position:sticky;top:0;z-index:30;height:0}
.ht-nav-in{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px clamp(14px,3cqw,40px)}
.ht-nav-brand{display:block;width:clamp(48px,4.6cqw,66px);padding:0;border:0;background:none;filter:drop-shadow(0 4px 0 rgba(46,43,40,.3));transition:transform .3s}
.ht-nav-brand:hover{transform:rotate(-12deg) scale(1.06)}
.ht-nav-links{display:flex;gap:4px;background:var(--ht-paper);border:2.5px solid var(--ht-ink);border-radius:999px;padding:4px;box-shadow:0 4px 0 var(--ht-ink)}
.ht-nav-links button{border:0;background:transparent;color:var(--ht-ink);padding:8px 16px;border-radius:999px;font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.05em;font-size:14px;transition:background .2s}
.ht-nav-links button:hover{background:var(--ht-lime)}
.ht-bag{display:inline-flex;align-items:center;gap:8px;border:2.5px solid var(--ht-ink);background:var(--ht-paper);color:var(--ht-ink);border-radius:999px;padding:8px 10px 8px 16px;font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.05em;font-size:14px;box-shadow:0 4px 0 var(--ht-ink)}
.ht-bag-n{display:grid;place-items:center;min-width:24px;height:24px;padding:0 6px;border-radius:99px;background:var(--ht-action);color:var(--ht-paper);font-size:12px}

.ht-run{position:relative}
.ht-hero{position:relative;height:var(--h);min-height:600px;overflow:hidden;user-select:none;-webkit-user-select:none;background:radial-gradient(120% 85% at 50% 38%,var(--ht-lime2),var(--ht-lime) 52%,#93AD8D)}
.ht-hill{position:absolute;left:0;bottom:-1px;width:100%;height:23%;max-width:none}
.ht-hero-copy{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;padding-top:max(96px,calc(var(--h) * .12))}
.ht-kicker{display:flex;align-items:center;gap:.6em;font-weight:800;font-stretch:80%;font-size:clamp(14px,1.55cqw,24px);letter-spacing:.06em;text-transform:uppercase;margin-bottom:.1em}
.ht-kicker .ht-badge{width:clamp(64px,7cqw,112px);transform:rotate(-8deg);filter:drop-shadow(0 5px 0 rgba(46,43,40,.25))}
.ht-kw{display:inline-block}
.ht-h1{display:flex;flex-direction:column;align-items:center;font-weight:800;font-stretch:75%;font-variation-settings:"opsz" 96;text-transform:uppercase;font-size:clamp(70px,20.5cqw,300px);line-height:.8;letter-spacing:-.015em;color:var(--ht-ink);text-shadow:0 .035em 0 #1C1A18}
.ht-h1-line{display:flex;white-space:nowrap}
.ht-l{display:inline-block;transform-origin:50% 100%;will-change:transform}
.ht-sp{display:inline-block;width:.18em}
.ht-hero-note{position:absolute;z-index:3;left:clamp(14px,4cqw,64px);bottom:calc(var(--h) * .09);display:grid;place-items:center;width:clamp(84px,8.5cqw,124px);aspect-ratio:1;border-radius:50%;background:var(--ht-pink);color:var(--ht-ink);text-align:center;font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:clamp(11px,1.05cqw,15px);line-height:1.05;padding:10px;rotate:-12deg;box-shadow:0 0 0 4px var(--ht-paper),0 8px 14px rgba(40,30,20,.3)}
.ht-hero-note b{display:block;font-size:1.9em;color:var(--ht-ink);text-shadow:0 2px 0 var(--ht-paper)}
.ht-cue-drag{display:none}
.ht-doodles{position:absolute;inset:0;z-index:3;pointer-events:none}
.ht-doodle{position:absolute;display:block;height:clamp(30px,3cqw,46px);margin-top:calc(clamp(30px,3cqw,46px) / -2);transform-origin:0 50%;overflow:hidden;white-space:nowrap;padding:0 10px;font-style:normal;font-weight:800;font-stretch:75%;font-size:clamp(11px,1cqw,15px);letter-spacing:.08em;line-height:clamp(30px,3cqw,46px);color:rgba(46,43,40,.32);background:linear-gradient(180deg,rgba(255,255,255,.6),rgba(255,255,255,.14) 16%,rgba(255,255,255,.05) 50%,rgba(255,255,255,.16) 84%,rgba(255,255,255,.55)),rgba(236,248,214,.3);box-shadow:0 6px 10px rgba(40,30,20,.12);clip-path:polygon(0 0,6px 18%,0 36%,5px 54%,0 72%,6px 90%,2px 100%,calc(100% - 4px) 100%,100% 82%,calc(100% - 6px) 64%,100% 46%,calc(100% - 5px) 28%,100% 10%,calc(100% - 3px) 0)}
.ht-cue{position:absolute;z-index:3;right:clamp(14px,4cqw,64px);bottom:calc(var(--h) * .07);color:var(--ht-paper);font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.08em;font-size:13px}

.ht-collage{position:relative;background:radial-gradient(90% 60% at 50% 30%,#6E8A68,transparent 70%),radial-gradient(70% 50% at 20% 85%,#647F5F,transparent 70%),var(--ht-grass);padding:clamp(30px,4cqw,70px) 0 clamp(150px,19cqw,280px)}
.ht-collage::before{content:"";position:absolute;inset:0;pointer-events:none;background:var(--ht-noise);opacity:.12;mix-blend-mode:multiply}
.ht-board{position:relative;width:min(1300px,94%);margin:0 auto;height:clamp(840px,79cqw,1030px)}
.ht-item{position:absolute;z-index:2;transform:rotate(var(--r))}
.ht-in{position:relative}
.ht-i-head{left:3%;top:1%;width:40%;color:var(--ht-lime)}
.ht-i-head .ht-label{color:var(--ht-paper);margin-bottom:.8em}
.ht-collage-h{font-weight:800;font-stretch:75%;font-variation-settings:"opsz" 96;text-transform:uppercase;font-size:clamp(54px,8.4cqw,118px);line-height:.82;color:var(--ht-lime2);text-shadow:0 .04em 0 #3F513B}
.ht-i-card{left:49%;top:1%;width:46%}
.ht-i-note{left:4%;top:29%;width:25%}
.ht-i-lemon{left:31%;top:41%;width:27%}
.ht-i-gift{left:62%;top:47%;width:34%}
.ht-i-ticket{left:7%;top:67%;width:21%}
.ht-i-seal{left:88%;top:-1%;width:10.5%}
.ht-fine{position:relative;z-index:2;width:min(1300px,94%);margin:24px auto 0;color:rgba(255,250,240,.75);font-size:12px;font-weight:500;font-stretch:90%}

.ht-paper{position:relative}
.ht-card::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(255,255,255,.28),transparent 32%,transparent 70%,rgba(120,40,0,.08))}
.ht-card{background:linear-gradient(160deg,#FBDCCF,var(--ht-peach) 40%,#F2B9A4);color:var(--ht-brown);padding:clamp(22px,3cqw,46px) clamp(22px,3cqw,48px) clamp(24px,3cqw,44px);box-shadow:0 1px 1px rgba(0,0,0,.1),0 22px 34px -12px rgba(40,30,20,.5),inset 0 0 40px rgba(170,80,20,.12)}
.ht-card-k{font-family:var(--ht-display);font-weight:700;font-stretch:90%;text-transform:uppercase;letter-spacing:.14em;font-size:12px;margin-bottom:1em}
.ht-card-t{font-family:var(--ht-cond);text-transform:uppercase;font-size:clamp(22px,2.6cqw,37px);line-height:1.02;letter-spacing:.005em}
.ht-card-sign{font-family:var(--ht-hand);font-weight:700;font-size:clamp(22px,2.2cqw,32px);margin-top:.6em;rotate:-3deg}

.ht-note{position:relative;background:linear-gradient(175deg,#FBEFD0,#F6E3B4 30%,#EFD49B);padding:clamp(20px,2.4cqw,34px) clamp(18px,2cqw,30px) clamp(26px,3cqw,40px);color:#3F3A2E;font-family:var(--ht-hand);box-shadow:0 2px 2px rgba(0,0,0,.08),0 18px 26px -10px rgba(40,30,20,.55)}
.ht-note::after{content:"";position:absolute;right:0;bottom:0;width:28%;height:16%;background:linear-gradient(135deg,transparent 48%,rgba(0,0,0,.12) 50%,#EBCD90 52%,#FBEFD0 100%);border-top-left-radius:60% 30%}
.ht-note-h{font-weight:700;font-size:clamp(28px,2.6cqw,40px);line-height:1;margin-bottom:.35em;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:5px}
.ht-note ul{list-style:none;padding:0;font-size:clamp(20px,1.7cqw,26px);line-height:1.25;font-weight:600}
.ht-note li{position:relative;padding-left:1.15em}
.ht-note li::before{content:"";position:absolute;left:0;top:.32em;width:.62em;height:.62em;border:2px solid #3F3A2E;border-radius:3px;rotate:-6deg}
.ht-note li.ht-done{text-decoration:line-through;text-decoration-thickness:2px;opacity:.65}
.ht-note li.ht-done::after{content:"";position:absolute;left:.12em;top:.12em;width:.32em;height:.62em;border:solid #EE6F51;border-width:0 3px 3px 0;rotate:40deg}

.ht-lemon::before{content:"";position:absolute;right:0;bottom:0;z-index:1;width:24%;height:15%;background:linear-gradient(135deg,transparent 48%,rgba(0,0,0,.14) 50%,#efe9d6 52%,#fffdf6 100%);border-top-left-radius:60% 30%;box-shadow:-4px -4px 8px rgba(0,0,0,.06)}
.ht-lemon{aspect-ratio:300/380;background:#fffcf2;box-shadow:0 2px 2px rgba(0,0,0,.08),0 22px 30px -12px rgba(40,30,20,.55);overflow:hidden}
.ht-lemon-svg{display:block;width:100%;height:100%;max-width:none}

.ht-gift{position:relative;aspect-ratio:1/.86;border-radius:6px;background:repeating-linear-gradient(90deg,#ff3d8f 0 20px,#ff86c0 20px 34px,#ffe1ef 34px 38px,#ff86c0 38px 52px);box-shadow:inset 0 0 0 1px rgba(150,0,60,.2),inset -14px -18px 30px rgba(120,0,50,.25),inset 10px 12px 24px rgba(255,255,255,.25),0 30px 40px -14px rgba(40,30,20,.6),0 6px 0 #d42a72}
.ht-gift::before{content:"";position:absolute;right:0;top:0;bottom:0;width:38%;border-radius:0 6px 6px 0;background:radial-gradient(circle,#fff 0 2.2px,transparent 2.6px) 0 0/14px 14px,#ff5aa2;box-shadow:inset 0 0 0 1px rgba(150,0,60,.2),inset -12px -14px 26px rgba(120,0,50,.25)}
.ht-gift-rib{position:absolute;background:linear-gradient(90deg,#e7dfea,#fff 30%,#f4eef6 60%,#d8cde0);box-shadow:0 0 6px rgba(120,0,50,.25)}
.ht-gift-rib-v{left:57%;top:0;bottom:0;width:9%}
.ht-gift-rib-h{top:46%;left:0;right:0;height:10%;background:linear-gradient(180deg,#e7dfea,#fff 30%,#f4eef6 60%,#d8cde0)}
.ht-gift-bow{position:absolute;left:61.5%;top:51%;width:62%;height:auto;max-width:none;transform:translate(-50%,-50%)}
.ht-gift-tag{position:absolute;left:8%;top:9%;padding:8px 14px 10px;background:var(--ht-paper);color:var(--ht-brown);font-family:var(--ht-hand);font-weight:700;font-size:clamp(18px,1.6cqw,24px);line-height:.95;rotate:-9deg;border-radius:4px 14px 14px 4px;box-shadow:0 8px 12px -4px rgba(100,0,40,.4)}
.ht-gift-tag small{font-size:.65em;font-weight:500}

.ht-ticket{display:flex;flex-direction:column;gap:2px;padding:20px 18px 18px;background:linear-gradient(170deg,#e6bf86,#cf9f62);color:var(--ht-cocoa);border-radius:4px;box-shadow:0 18px 24px -10px rgba(40,30,20,.55);clip-path:polygon(0 0,100% 0,100% 40%,95% 50%,100% 60%,100% 100%,0 100%,0 60%,5% 50%,0 40%)}
.ht-ticket-k{font-weight:700;font-stretch:90%;text-transform:uppercase;letter-spacing:.16em;font-size:12px}
.ht-ticket-big{font-family:var(--ht-cond);font-size:clamp(30px,3cqw,46px);line-height:1;text-transform:uppercase}
.ht-ticket-s{font-family:var(--ht-hand);font-weight:700;font-size:19px}

.ht-seal{display:grid;place-items:center;align-content:center;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#F7BFAE,var(--ht-pink) 60%);color:var(--ht-ink);text-align:center;font-weight:800;font-stretch:80%;text-transform:uppercase;line-height:1;font-size:clamp(12px,.95cqw,14px);box-shadow:0 0 0 5px var(--ht-paper),0 14px 18px -6px rgba(40,30,20,.5)}
.ht-seal b{font-family:var(--ht-cond);font-size:2.6em;font-weight:400;color:var(--ht-ink)}

.ht-tp{position:absolute;z-index:3;height:clamp(24px,2.3cqw,36px);transform:translate(-50%,-50%) rotate(var(--r)) translateY(var(--lift,0px));transition:transform .3s;pointer-events:none}
.ht-in:hover .ht-tp{--lift:-2px}
.ht-tp-in::after{content:"";position:absolute;inset:0;background-image:var(--ht-noise);opacity:.32;mix-blend-mode:multiply}
.ht-tp-in::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.5),transparent 14%,transparent 86%,rgba(0,0,0,.08))}
.ht-peel{pointer-events:auto;cursor:grab;touch-action:none}
.ht-peel:focus-visible{outline:3px dashed var(--ht-paper);outline-offset:4px}
.ht-peel:hover .ht-tp-in{filter:brightness(1.07)}
.ht-lifting{cursor:grabbing;filter:drop-shadow(0 12px 8px rgba(40,30,20,.4))}
.ht-peeled{pointer-events:none}
.ht-hint{font-family:var(--ht-hand);font-weight:700;font-size:clamp(20px,1.8cqw,28px);color:var(--ht-yellow);margin:.1em 0 .5em;rotate:-3deg}
.ht-tp-in{position:absolute;inset:0;display:block;clip-path:polygon(0 4%,3% 22%,0 40%,4% 58%,1% 78%,3% 100%,97% 96%,100% 78%,96% 60%,100% 42%,97% 22%,100% 0)}
.ht-tp-clear .ht-tp-in{background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,.18) 18%,rgba(255,255,255,.08) 55%,rgba(255,255,255,.32)),rgba(240,250,220,.28);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}
.ht-tp-masking .ht-tp-in{background:repeating-linear-gradient(118deg,rgba(150,115,50,.12) 0 1px,transparent 1px 4px),linear-gradient(180deg,#efe0b5,#e5d29d 50%,#dcc68c);opacity:.94}
.ht-tp-print .ht-tp-in{background:repeating-linear-gradient(90deg,transparent 0 14px,rgba(46,43,40,.55) 14px 17px,transparent 17px 24px),linear-gradient(180deg,#C9D8C4,var(--ht-lime));opacity:.92}
.ht-tp-washi .ht-tp-in{background:radial-gradient(circle,rgba(255,255,255,.9) 0 2px,transparent 2.6px) 0 0/11px 11px,repeating-linear-gradient(90deg,#FFEFE4 0 10px,#F4A28C 10px 20px);opacity:.9}
.ht-tp-duct .ht-tp-in{background:repeating-linear-gradient(45deg,rgba(255,255,255,.18) 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,rgba(0,0,0,.08) 0 1px,transparent 1px 4px),linear-gradient(180deg,#d5dade,#c3c9ce 50%,#b4bbc1);box-shadow:0 3px 5px rgba(60,20,0,.3)}

.ht-tape{position:absolute;inset:0;z-index:4;pointer-events:none}
.ht-strip{position:absolute;left:50%;top:0;width:calc(clamp(124px,16.5cqw,250px) * .5);height:0;transform:translateX(-50%);overflow:hidden;clip-path:polygon(0 9px,8% 0,17% 8px,25% 1px,34% 10px,42% 2px,50% 8px,59% 0,67% 9px,76% 1px,84% 10px,92% 2px,100% 8px,100% 100%,0 100%);background:linear-gradient(90deg,rgba(255,255,255,.62),rgba(255,255,255,.16) 9%,rgba(255,255,255,.05) 45%,rgba(255,255,255,.14) 88%,rgba(255,255,255,.6)),rgba(236,248,214,.26);box-shadow:0 0 0 1px rgba(255,255,255,.18),0 8px 16px rgba(40,30,20,.14)}
.ht-strip::before{content:"";position:absolute;inset:0;background:linear-gradient(172deg,transparent 0 38%,rgba(255,255,255,.5) 46%,rgba(255,255,255,.12) 50%,transparent 58%) 0 var(--gy,0px)/100% 520px repeat-y;mix-blend-mode:screen}
.ht-strip::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 3px 5px,rgba(255,255,255,.55),transparent) 30% 0/46px 140px,radial-gradient(ellipse 2px 4px,rgba(255,255,255,.4),transparent) 70% 60px/38px 210px;opacity:.7}
.ht-strip-print{position:absolute;left:50%;top:14px;writing-mode:vertical-rl;transform:translateX(-50%) rotate(180deg);white-space:nowrap;font-weight:800;font-stretch:75%;text-transform:uppercase;font-size:calc(clamp(124px,16.5cqw,250px) * .17);letter-spacing:.06em;color:rgba(46,43,40,.32)}

.ht-roll{--d:clamp(124px,16.5cqw,250px);--w:calc(var(--d) * .5);position:absolute;left:50%;top:0;width:var(--d);height:var(--d);margin:calc(var(--d) / -2) 0 0 calc(var(--d) / -2);perspective:1100px;z-index:5;will-change:transform}
.ht-roll-shadow{position:absolute;left:8%;right:8%;bottom:-8%;height:26%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,30,20,.45),transparent);filter:blur(4px)}
.ht-roll-body{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateY(var(--tilt,-40deg)) rotateX(var(--spin,0deg))}
.ht-roll-facet{position:absolute;left:calc(50% - var(--w) / 2);top:calc(50% - var(--d) * .051);width:var(--w);height:calc(var(--d) * .102);--a:calc(var(--i) * 11.25deg + var(--spin,0deg));--s:calc(.05 + .4 * (1 - max(0,cos(var(--a)))));--g:calc(max(0,cos(var(--a) + 32deg) - .86) * 4.5);backface-visibility:hidden;transform:rotateX(calc(var(--i) * 11.25deg)) translateZ(calc(var(--d) / 2 - .5px));background:linear-gradient(rgba(255,255,255,var(--g,0)),rgba(255,255,255,var(--g,0))),linear-gradient(rgba(40,30,0,var(--s,.1)),rgba(40,30,0,var(--s,.1))),linear-gradient(90deg,var(--edge) 0 5%,var(--band) 14% 86%,var(--edge) 95%)}
.ht-roll-cap{position:absolute;inset:0;transform:rotateY(90deg) translateZ(calc(var(--w) / 2))}
.ht-roll-cap-b{transform:rotateY(-90deg) translateZ(calc(var(--w) / 2))}
.ht-roll-cap .ht-face{--d:100%;width:100%;height:100%}
.ht-k-clear{--band:#f3f0e1;--edge:#d7cfae}
.ht-k-print{--band:#A9BFA3;--edge:#7D9877}
.ht-k-masking{--band:#eadaa8;--edge:#c6ab6a}
.ht-k-washi{--band:#F4A28C;--edge:#D9825F}
.ht-k-duct{--band:#bcc3c9;--edge:#868e96}

.ht-face{--d:160px;position:relative;width:var(--d);height:var(--d);border-radius:50%;container-type:size;background:radial-gradient(circle,transparent 0 30%,var(--ring2) 30.5%,var(--ring1) 34%,var(--ring2) 62%,var(--ring1) 97%,var(--rim) 99%),repeating-radial-gradient(circle,var(--ring1) 0 1.2%,var(--ring2) 1.2% 2%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.45),inset -8px -10px 18px rgba(0,0,0,.14)}
.ht-face-core{position:absolute;inset:27%;border-radius:50%;background:radial-gradient(circle,#b88446 0 70%,#a06f35 75%,#c9975a 84%,#946130 100%);box-shadow:inset 0 0 0 1px rgba(0,0,0,.2)}
.ht-face-label{position:absolute;inset:31%;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--lab);color:var(--labink);text-align:center;line-height:.9;box-shadow:inset 0 0 0 2px rgba(255,255,255,.55),inset 0 -3px 6px rgba(0,0,0,.18)}
.ht-face-brand{font-weight:800;font-stretch:75%;font-size:9.5cqw;letter-spacing:.02em}
.ht-face-kind{font-weight:700;font-stretch:85%;text-transform:uppercase;font-size:max(12px,4.6cqw);letter-spacing:.12em;margin-top:2px}
.ht-face-gloss{position:absolute;inset:0;border-radius:50%;background:radial-gradient(60% 34% at 32% 18%,rgba(255,255,255,.55),transparent 70%),radial-gradient(40% 20% at 70% 86%,rgba(255,255,255,.18),transparent);pointer-events:none}
.ht-face.ht-k-clear{--ring1:#f7f5ea;--ring2:#e9e3c9;--rim:#cfc39a;--lab:var(--ht-lime);--labink:var(--ht-ink)}
.ht-face.ht-k-print{--ring1:#B9CCB3;--ring2:#A3BA9D;--rim:#7D9877;--lab:var(--ht-ink);--labink:var(--ht-lime)}
.ht-face.ht-k-masking{--ring1:#efdfb1;--ring2:#e1cc92;--rim:#c2a868;--lab:var(--ht-orange);--labink:var(--ht-paper)}
.ht-face.ht-k-washi{--ring1:#FFEFE4;--ring2:#F4A28C;--rim:#D9825F;--lab:var(--ht-pink);--labink:var(--ht-paper)}
.ht-face.ht-k-duct{--ring1:#d4d9de;--ring2:#a9b1b8;--rim:#7d868e;--lab:var(--ht-cocoa);--labink:var(--ht-peach)}

.ht-banner{position:relative;z-index:6;height:clamp(170px,21cqw,320px);margin-top:calc(clamp(170px,21cqw,320px) * -.5);pointer-events:none}
.ht-bn-svg{position:absolute;inset:0;width:100%;height:100%;max-width:none;overflow:visible}
.ht-banner::after{content:"";position:absolute;inset:0;pointer-events:none;background:var(--ht-noise);opacity:.12;mix-blend-mode:multiply;-webkit-mask-image:linear-gradient(transparent 55%,#000 90%);mask-image:linear-gradient(transparent 55%,#000 90%)}
.ht-bn-band{filter:drop-shadow(0 10px 10px rgba(60,20,0,.25))}
.ht-bn-glyphs{position:absolute;inset:0}
.ht-mq-i{position:absolute;left:0;top:0;display:block;font-weight:800;font-stretch:75%;font-variation-settings:"opsz" 96;text-transform:uppercase;font-size:var(--fs,40px);line-height:1;white-space:pre;color:var(--ht-ink);will-change:transform}
.ht-mq-logo{width:1.05em;height:1em;padding:0 .02em}
.ht-mq-logo .ht-badge{width:1em;height:1em}
.ht-bn-roll{position:absolute;left:0;top:0;opacity:0;filter:drop-shadow(0 10px 8px rgba(40,20,0,.35))}
.ht-bn-roll .ht-face{--d:inherit}

.ht-mask{position:relative;height:calc(max(var(--h),600px) * 1.7);background:var(--ht-mask-bg)}
.ht-mask-stage{position:sticky;top:0;height:max(var(--h),600px);overflow:hidden}
.ht-mask-stage::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:var(--ht-noise);opacity:.12;mix-blend-mode:multiply}
.ht-mask-svg{position:absolute;inset:0;width:100%;height:100%;max-width:none}
.ht-mask-h{position:absolute;z-index:3;left:clamp(16px,5cqw,80px);top:calc(max(var(--h),600px) * .13);display:flex;flex-direction:column;font-weight:800;font-stretch:75%;font-variation-settings:"opsz" 96;text-transform:uppercase;font-size:clamp(64px,11cqw,170px);line-height:.8;color:var(--ht-paper);text-shadow:.03em .045em 0 var(--ht-cocoa)}
.ht-ml-wrap{display:block;overflow:hidden;padding:0 .06em .06em 0}
.ht-ml{display:block}
.ht-mask-copy{position:absolute;z-index:3;left:clamp(16px,5cqw,80px);bottom:calc(max(var(--h),600px) * .08);width:min(420px,40cqw);padding:20px 22px 22px;background:var(--ht-paper);color:var(--ht-cocoa);border-radius:6px;font-size:15px;line-height:1.45;font-weight:500;font-stretch:95%;box-shadow:0 18px 30px -12px rgba(80,20,0,.55);rotate:-2deg}
.ht-mask-copy .ht-label{margin-bottom:.6em}
.ht-mask-copy .ht-btn{margin-top:14px}
.ht-daisy{position:absolute;z-index:2;width:clamp(56px,7cqw,110px);height:auto;max-width:none;filter:drop-shadow(0 8px 6px rgba(80,20,0,.35))}
.ht-d1{left:41%;top:7%}
.ht-d2{left:31%;top:62%;width:clamp(44px,5cqw,80px)}
.ht-d3{right:4%;top:6%}
.ht-d4{left:58%;bottom:6%;width:clamp(46px,5.5cqw,86px)}
.ht-d5{right:30%;top:64%;width:clamp(40px,4.5cqw,70px)}

.ht-join{position:absolute;left:-6%;width:112%;top:0;height:clamp(40px,4.4cqw,64px);transform:translateY(-50%) rotate(-1.6deg);z-index:7;pointer-events:none}
.ht-join-in{position:absolute;inset:0;display:block;transform-origin:0 50%}
.ht-join-masking .ht-join-in{background:repeating-linear-gradient(118deg,rgba(150,115,50,.14) 0 1px,transparent 1px 4px),linear-gradient(180deg,#f2e4bd,#e3cf98 50%,#d4bc80);box-shadow:0 6px 10px rgba(80,20,0,.3)}
.ht-join-duct{transform:translateY(-50%) rotate(1.4deg)}
.ht-join-duct .ht-join-in{background:repeating-linear-gradient(45deg,rgba(255,255,255,.18) 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,rgba(0,0,0,.08) 0 1px,transparent 1px 4px),linear-gradient(180deg,#e7ebee,#b2b9c0 45%,#cdd2d7 70%,#8f979e);box-shadow:0 6px 10px rgba(60,20,0,.35)}

.ht-shop{background:var(--ht-blush);color:var(--ht-cocoa);padding:clamp(80px,9cqw,140px) clamp(16px,4cqw,64px) clamp(90px,10cqw,160px)}
.ht-shop-head{position:relative;display:grid;grid-template-columns:auto 1fr;align-items:end;gap:12px 48px;max-width:1300px;margin:0 auto clamp(40px,5cqw,80px)}
.ht-shop-head .ht-label{grid-column:1/-1}
.ht-shop-h{font-weight:800;font-stretch:75%;font-variation-settings:"opsz" 96;text-transform:uppercase;font-size:clamp(60px,10.5cqw,170px);line-height:.8;color:var(--ht-cocoa)}
.ht-shop-sub{max-width:360px;font-size:17px;line-height:1.4;font-weight:500;font-stretch:95%;padding-bottom:.6em}
.ht-shop-grid{position:relative;display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(18px,2.4cqw,36px);max-width:1300px;margin:0 auto}
.ht-prod{position:relative;display:flex;flex-direction:column;padding:clamp(22px,2.2cqw,32px) clamp(18px,1.8cqw,26px) 20px;background:var(--ht-paper);border-radius:8px;box-shadow:0 2px 2px rgba(0,0,0,.06),0 26px 34px -16px rgba(140,50,30,.35);transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
.ht-prod:nth-child(odd){rotate:-1.5deg}
.ht-prod:nth-child(even){rotate:1.8deg;margin-top:30px}
.ht-prod:hover{transform:translateY(-8px) rotate(-1deg)}
.ht-prod .ht-tp{height:clamp(28px,2.6cqw,38px)}
.ht-prod-roll{position:relative;height:clamp(150px,15cqw,220px);margin:6px 0 14px}
.ht-tool{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 14px 10px rgba(80,30,10,.22))}
.ht-tool-in{transform-box:fill-box;transform-origin:50% 60%;transition:transform .6s cubic-bezier(.3,1.6,.5,1)}
.ht-prod:hover .ht-tool-in{transform:rotate(-7deg) scale(1.06)}
.ht-prod-roll .ht-roll-body{--tilt:-58deg;--spin:-24deg;transition:transform 1.1s cubic-bezier(.25,1.2,.4,1)}
.ht-prod:hover .ht-roll-body{transform:rotateY(var(--tilt)) rotateX(calc(var(--spin) - 360deg))}
.ht-prod-name{font-weight:800;font-stretch:75%;text-transform:uppercase;font-size:clamp(30px,2.8cqw,42px);line-height:.9}
.ht-prod-line{margin:.5em 0 1.2em;font-size:15px;line-height:1.4;font-weight:500;font-stretch:95%;color:#6E5A50;flex:1}
.ht-prod-foot{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ht-prod-price{font-family:var(--ht-cond);font-size:30px;line-height:1}

.ht-foot{background:var(--ht-peach);color:var(--ht-cocoa);padding:clamp(80px,8cqw,130px) clamp(16px,4cqw,64px) 26px;overflow:hidden}
.ht-foot-top{position:relative;z-index:3;display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:24px;max-width:1300px;margin:0 auto}
.ht-foot-h{font-weight:800;font-stretch:75%;text-transform:uppercase;font-size:clamp(34px,4.4cqw,64px);line-height:.88;max-width:13ch;margin-top:.3em}
.ht-form{display:flex;flex-wrap:wrap;gap:10px;align-items:center;max-width:480px}
.ht-input{flex:1 1 220px;min-width:0;height:50px;padding:0 18px;border:2.5px solid var(--ht-cocoa);border-radius:999px;background:var(--ht-paper);color:var(--ht-cocoa);font:inherit;font-size:16px;font-weight:600}
.ht-form-msg{flex-basis:100%;min-height:1.3em;font-family:var(--ht-hand);font-size:22px;font-weight:700}
.ht-word{position:relative;display:flex;justify-content:center;margin:clamp(30px,4cqw,60px) auto 0;font-weight:800;font-stretch:75%;font-variation-settings:"opsz" 96;font-size:clamp(110px,29cqw,470px);line-height:.78;color:var(--ht-brown);letter-spacing:-.02em}
.ht-word-l{position:relative;display:inline-block}
.ht-word .ht-tp{height:.16em;z-index:2}
.ht-foot-bar{position:relative;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;max-width:1300px;margin:clamp(24px,3cqw,40px) auto 0;padding-top:18px;border-top:2px solid rgba(59,29,10,.25);font-size:13px;font-weight:600;font-stretch:90%}

@container ht (max-width:900px){
.ht-shop-grid{grid-template-columns:repeat(2,1fr)}
.ht-prod:nth-child(even){margin-top:0}
.ht-shop-head{grid-template-columns:1fr}
}
@container ht (max-width:720px){
.ht-nav-links{display:none}
.ht-hero-copy{position:absolute;inset:0 0 24% 0;justify-content:center;padding-top:60px}
.ht-h1{font-size:clamp(64px,30cqw,300px);line-height:.82}
.ht-kicker{font-size:15px}
.ht-hero-note{bottom:calc(var(--h) * .2);width:92px;font-size:12px}
.ht-nav-in{padding:8px 14px;background:rgba(255,250,244,.9);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-bottom:2.5px solid var(--ht-ink)}
.ht-cue{bottom:calc(var(--h) * .2)}
.ht-board{height:auto;display:flex;flex-direction:column;gap:46px;padding-bottom:20px}
.ht-item{position:relative;left:auto;top:auto}
.ht-i-head{width:94%;order:0}
.ht-i-card{width:94%;align-self:center;order:1}
.ht-i-note{width:72%;order:2}
.ht-i-lemon{width:66%;align-self:flex-end;order:3}
.ht-i-gift{width:84%;order:4}
.ht-i-ticket{width:58%;align-self:flex-end;order:5}
.ht-i-seal{width:34%;order:6;margin-left:8%}
.ht-collage-h{font-size:17cqw}
.ht-card-t{font-size:6.4cqw}
.ht-note ul{font-size:24px}
.ht-mask-h{font-size:19cqw;top:calc(max(var(--h),600px) * .11)}
.ht-mk-shift{transform:translateY(230px)}
.ht-mask-copy{width:auto;right:16px;top:calc(max(var(--h),600px) * .11 + 46cqw + 28px);bottom:auto;font-size:14px;padding:16px 16px 18px}
.ht-mask-copy p:not(.ht-label){display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.ht-d2,.ht-d5{display:none}
.ht-d1{left:auto;right:6%;top:30%}
.ht-shop-grid{grid-template-columns:1fr;gap:34px}
.ht-prod{width:88%;justify-self:center}
.ht-prod-roll{height:52cqw}
.ht-word{font-size:36cqw}
}

.ht-nav-links .ht-nav-cta{background:var(--ht-action);color:var(--ht-paper)}
.ht-nav-links .ht-nav-cta:hover{background:var(--ht-action-hover)}
.ht-hero-cta{position:absolute;z-index:6;right:clamp(14px,4cqw,64px);bottom:calc(var(--h) * .07 + 34px);font-size:15px;rotate:-3deg}
.ht-polaroid{margin:0;background:#FFFCF7;padding:12px 12px 0;box-shadow:0 2px 2px rgba(0,0,0,.08),0 22px 30px -12px rgba(40,30,20,.55)}
.ht-polaroid img{display:block;width:100%;aspect-ratio:498/266;object-fit:cover;max-width:none}
.ht-pol-tall img{aspect-ratio:3/3.6;object-position:60% 50%}
.ht-polaroid figcaption small{display:block;margin-top:2px;font-family:var(--ht-display);font-weight:700;font-stretch:90%;font-size:14px;letter-spacing:.06em;text-transform:uppercase}
.ht-polaroid figcaption{font-family:var(--ht-hand);font-weight:700;font-size:clamp(20px,1.9cqw,28px);color:var(--ht-brown);text-align:center;padding:8px 0 12px}
button.ht-ticket{border:0;width:100%;text-align:left;font:inherit;cursor:pointer;transition:transform .2s}
button.ht-ticket:hover{transform:scale(1.03) rotate(-1deg)}
button.ht-ticket:focus-visible{outline:3px solid var(--ht-paper);outline-offset:4px}
.ht-team{display:grid;grid-template-columns:repeat(var(--n,5),minmax(0,1fr));row-gap:10px;gap:6px;margin:4px 0 12px}
.ht-team-m{display:flex;flex-direction:column;align-items:center;text-align:center;line-height:1.05;min-width:0}
.ht-team-m b,.ht-team-m small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ht-team-m i{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;color:#FFFCF7;font-style:normal;font-family:var(--ht-cond);font-size:19px;box-shadow:0 0 0 2.5px #FFFCF7,0 3px 0 2.5px var(--ht-cocoa);margin-bottom:6px}
.ht-team-m b{font-weight:800;font-stretch:85%;font-size:13px;text-transform:uppercase}
.ht-team-ph{overflow:hidden}
.ht-team-ph img{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%}
.ht-team-m small{font-size:12px}
.ht-prem{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:99px;background:var(--ht-action);color:var(--ht-paper);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;vertical-align:1px}
.ht-prod-line small{font-size:13px}
.ht-foot-s{margin-top:.8em;font-size:16px;font-weight:500;max-width:36ch}
.ht-btn-ghost{background:var(--ht-paper);color:var(--ht-cocoa)}
@container ht (max-width:720px){
.ht-nav-links{display:none}
.ht-team-m i{width:32px;height:32px;font-size:16px}
.ht-mask-copy .ht-team{grid-template-columns:repeat(var(--nm,5),minmax(0,1fr));row-gap:10px}
.ht-hero-cta{font-size:14px;right:14px;bottom:calc(var(--h) * .2 + 18px);rotate:-3deg}
.ht-cue{display:none}
.ht-mask-copy p:not(.ht-label){display:none}
}
/* pinces à cheveux à la place des morceaux de ruban */
.ht-tp-in{clip-path:none!important;box-shadow:none!important;opacity:1!important;background-position:center!important;background-size:contain!important;background-repeat:no-repeat!important;filter:drop-shadow(0 4px 3px rgba(40,30,20,.32))}
.ht-tp-in::before,.ht-tp-in::after{display:none!important}
.ht-tp{height:clamp(30px,3cqw,46px)}
.ht-tp-masking .ht-tp-in{background-color:transparent!important;background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 48'%3E%3Cpath d='M34 26 L168 30 C176 30.5 178 36 170 38 L40 42 C30 42 26 34 34 26Z' fill='%23A8432B'/%3E%3Cpath d='M46 33.3 l3 3 l3 -3 M54 33.1 l3 3 l3 -3 M62 32.8 l3 3 l3 -3 M70 32.6 l3 3 l3 -3 M78 32.4 l3 3 l3 -3 M86 32.1 l3 3 l3 -3 M94 31.9 l3 3 l3 -3 M102 31.6 l3 3 l3 -3 M110 31.4 l3 3 l3 -3 M118 31.2 l3 3 l3 -3 M126 30.9 l3 3 l3 -3 M134 30.7 l3 3 l3 -3 M142 30.4 l3 3 l3 -3 M150 30.2 l3 3 l3 -3 M158 30.0 l3 3 l3 -3 ' stroke='%23A8432B' stroke-width='1.6' fill='none' stroke-linejoin='round'/%3E%3Cpath d='M8 18 C8 8 18 5 32 6 L166 14 C178 15 180 24 170 26 L32 34 C16 35 8 28 8 18Z' fill='%23EE6F51' stroke='%23A8432B' stroke-width='2'/%3E%3Cpath d='M40 11 L160 17.5' stroke='%23FFFCF7' stroke-opacity='.55' stroke-width='3' stroke-linecap='round' fill='none'/%3E%3Cg stroke='%238C857B' stroke-width='2.2' fill='none'%3E%3Cpath d='M20 30 q4 8 8 0 q4 8 8 0'/%3E%3C/g%3E%3Ccircle cx='24' cy='20' r='8' fill='%23EDE7DE' stroke='%23A8432B' stroke-width='2'/%3E%3Ccircle cx='24' cy='20' r='3' fill='%23A8432B'/%3E%3C/svg%3E")!important}
.ht-tp-clear .ht-tp-in{background-color:transparent!important;background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 48'%3E%3Cpath d='M34 26 L168 30 C176 30.5 178 36 170 38 L40 42 C30 42 26 34 34 26Z' fill='%234F6A4B'/%3E%3Cpath d='M46 33.3 l3 3 l3 -3 M54 33.1 l3 3 l3 -3 M62 32.8 l3 3 l3 -3 M70 32.6 l3 3 l3 -3 M78 32.4 l3 3 l3 -3 M86 32.1 l3 3 l3 -3 M94 31.9 l3 3 l3 -3 M102 31.6 l3 3 l3 -3 M110 31.4 l3 3 l3 -3 M118 31.2 l3 3 l3 -3 M126 30.9 l3 3 l3 -3 M134 30.7 l3 3 l3 -3 M142 30.4 l3 3 l3 -3 M150 30.2 l3 3 l3 -3 M158 30.0 l3 3 l3 -3 ' stroke='%234F6A4B' stroke-width='1.6' fill='none' stroke-linejoin='round'/%3E%3Cpath d='M8 18 C8 8 18 5 32 6 L166 14 C178 15 180 24 170 26 L32 34 C16 35 8 28 8 18Z' fill='%23A9BFA3' stroke='%234F6A4B' stroke-width='2'/%3E%3Cpath d='M40 11 L160 17.5' stroke='%23FFFCF7' stroke-opacity='.55' stroke-width='3' stroke-linecap='round' fill='none'/%3E%3Cg stroke='%238C857B' stroke-width='2.2' fill='none'%3E%3Cpath d='M20 30 q4 8 8 0 q4 8 8 0'/%3E%3C/g%3E%3Ccircle cx='24' cy='20' r='8' fill='%23EDE7DE' stroke='%234F6A4B' stroke-width='2'/%3E%3Ccircle cx='24' cy='20' r='3' fill='%234F6A4B'/%3E%3C/svg%3E")!important}
.ht-tp-print .ht-tp-in{background-color:transparent!important;background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 48'%3E%3Cpath d='M34 26 L168 30 C176 30.5 178 36 170 38 L40 42 C30 42 26 34 34 26Z' fill='%232F3E2C'/%3E%3Cpath d='M46 33.3 l3 3 l3 -3 M54 33.1 l3 3 l3 -3 M62 32.8 l3 3 l3 -3 M70 32.6 l3 3 l3 -3 M78 32.4 l3 3 l3 -3 M86 32.1 l3 3 l3 -3 M94 31.9 l3 3 l3 -3 M102 31.6 l3 3 l3 -3 M110 31.4 l3 3 l3 -3 M118 31.2 l3 3 l3 -3 M126 30.9 l3 3 l3 -3 M134 30.7 l3 3 l3 -3 M142 30.4 l3 3 l3 -3 M150 30.2 l3 3 l3 -3 M158 30.0 l3 3 l3 -3 ' stroke='%232F3E2C' stroke-width='1.6' fill='none' stroke-linejoin='round'/%3E%3Cpath d='M8 18 C8 8 18 5 32 6 L166 14 C178 15 180 24 170 26 L32 34 C16 35 8 28 8 18Z' fill='%235E7859' stroke='%232F3E2C' stroke-width='2'/%3E%3Cpath d='M40 11 L160 17.5' stroke='%23FFFCF7' stroke-opacity='.55' stroke-width='3' stroke-linecap='round' fill='none'/%3E%3Cg stroke='%238C857B' stroke-width='2.2' fill='none'%3E%3Cpath d='M20 30 q4 8 8 0 q4 8 8 0'/%3E%3C/g%3E%3Ccircle cx='24' cy='20' r='8' fill='%23EDE7DE' stroke='%232F3E2C' stroke-width='2'/%3E%3Ccircle cx='24' cy='20' r='3' fill='%232F3E2C'/%3E%3C/svg%3E")!important}
.ht-tp-washi .ht-tp-in{background-color:transparent!important;background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 48'%3E%3Cpath d='M34 26 L168 30 C176 30.5 178 36 170 38 L40 42 C30 42 26 34 34 26Z' fill='%23B85E45'/%3E%3Cpath d='M46 33.3 l3 3 l3 -3 M54 33.1 l3 3 l3 -3 M62 32.8 l3 3 l3 -3 M70 32.6 l3 3 l3 -3 M78 32.4 l3 3 l3 -3 M86 32.1 l3 3 l3 -3 M94 31.9 l3 3 l3 -3 M102 31.6 l3 3 l3 -3 M110 31.4 l3 3 l3 -3 M118 31.2 l3 3 l3 -3 M126 30.9 l3 3 l3 -3 M134 30.7 l3 3 l3 -3 M142 30.4 l3 3 l3 -3 M150 30.2 l3 3 l3 -3 M158 30.0 l3 3 l3 -3 ' stroke='%23B85E45' stroke-width='1.6' fill='none' stroke-linejoin='round'/%3E%3Cpath d='M8 18 C8 8 18 5 32 6 L166 14 C178 15 180 24 170 26 L32 34 C16 35 8 28 8 18Z' fill='%23F4A28C' stroke='%23B85E45' stroke-width='2'/%3E%3Cg fill='%23FFFCF7' opacity='.8'%3E%3Ccircle cx='58' cy='19.5' r='2.6'/%3E%3Ccircle cx='72' cy='19.0' r='2.6'/%3E%3Ccircle cx='86' cy='18.6' r='2.6'/%3E%3Ccircle cx='100' cy='18.2' r='2.6'/%3E%3Ccircle cx='114' cy='17.8' r='2.6'/%3E%3Ccircle cx='128' cy='17.4' r='2.6'/%3E%3Ccircle cx='142' cy='16.9' r='2.6'/%3E%3Ccircle cx='156' cy='16.5' r='2.6'/%3E%3C/g%3E%3Cpath d='M40 11 L160 17.5' stroke='%23FFFCF7' stroke-opacity='.55' stroke-width='3' stroke-linecap='round' fill='none'/%3E%3Cg stroke='%238C857B' stroke-width='2.2' fill='none'%3E%3Cpath d='M20 30 q4 8 8 0 q4 8 8 0'/%3E%3C/g%3E%3Ccircle cx='24' cy='20' r='8' fill='%23EDE7DE' stroke='%23B85E45' stroke-width='2'/%3E%3Ccircle cx='24' cy='20' r='3' fill='%23B85E45'/%3E%3C/svg%3E")!important}
.ht-tp-duct .ht-tp-in{background-color:transparent!important;background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 48'%3E%3Cpath d='M34 26 L168 30 C176 30.5 178 36 170 38 L40 42 C30 42 26 34 34 26Z' fill='%23141210'/%3E%3Cpath d='M46 33.3 l3 3 l3 -3 M54 33.1 l3 3 l3 -3 M62 32.8 l3 3 l3 -3 M70 32.6 l3 3 l3 -3 M78 32.4 l3 3 l3 -3 M86 32.1 l3 3 l3 -3 M94 31.9 l3 3 l3 -3 M102 31.6 l3 3 l3 -3 M110 31.4 l3 3 l3 -3 M118 31.2 l3 3 l3 -3 M126 30.9 l3 3 l3 -3 M134 30.7 l3 3 l3 -3 M142 30.4 l3 3 l3 -3 M150 30.2 l3 3 l3 -3 M158 30.0 l3 3 l3 -3 ' stroke='%23141210' stroke-width='1.6' fill='none' stroke-linejoin='round'/%3E%3Cpath d='M8 18 C8 8 18 5 32 6 L166 14 C178 15 180 24 170 26 L32 34 C16 35 8 28 8 18Z' fill='%233A3632' stroke='%23141210' stroke-width='2'/%3E%3Cpath d='M40 11 L160 17.5' stroke='%23C9C2B8' stroke-opacity='.55' stroke-width='3' stroke-linecap='round' fill='none'/%3E%3Cg stroke='%238C857B' stroke-width='2.2' fill='none'%3E%3Cpath d='M20 30 q4 8 8 0 q4 8 8 0'/%3E%3C/g%3E%3Ccircle cx='24' cy='20' r='8' fill='%23EDE7DE' stroke='%23141210' stroke-width='2'/%3E%3Ccircle cx='24' cy='20' r='3' fill='%23141210'/%3E%3C/svg%3E")!important}

/* le rouleau devient un bigoudi enroulé de cheveux, qui laisse une mèche derrière lui */
.ht-tape{z-index:1}
.ht-k-hair{--band:#B47C4B;--edge:#6E4526}
.ht-roll-facet.ht-k-hair,.ht-k-hair .ht-roll-facet{background:linear-gradient(rgba(255,255,255,var(--g,0)),rgba(255,255,255,var(--g,0))),linear-gradient(rgba(40,20,0,var(--s,.1)),rgba(40,20,0,var(--s,.1))),repeating-linear-gradient(90deg,rgba(255,226,180,.32) 0 1px,transparent 1px 3px,rgba(60,30,10,.25) 3px 4px,transparent 4px 6px),linear-gradient(90deg,var(--edge) 0 4%,var(--band) 12% 88%,var(--edge) 96%)}
.ht-face.ht-k-hair{--ring1:#C99260;--ring2:#9A6638;--rim:#6E4526;--lab:#EE6F51;--labink:#FFFCF7;background:radial-gradient(circle,transparent 0 30%,#EE6F51 30.5% 35%,transparent 35.5%),repeating-conic-gradient(from 8deg,#B47C4B 0 3deg,#8A5A33 3deg 5deg,#D2A06C 5deg 7deg,#9A6638 7deg 10deg),#9A6638}
.ht-k-hair .ht-face-core{background:radial-gradient(circle,#FFFCF7 0 9%,transparent 9.5%) 0 0/34% 34%,radial-gradient(circle,#F4A28C,#EE6F51 70%,#C9502F)}
.ht-k-hair .ht-face-label{inset:36%;background:#EE6F51}
.ht-k-hair .ht-face-gloss{background:radial-gradient(60% 34% at 32% 18%,rgba(255,240,215,.4),transparent 70%)}
.ht-strip{clip-path:polygon(4% 10px,14% 0,26% 6px,38% 0,50% 8px,62% 0,74% 6px,86% 0,96% 10px,100% 100%,0 100%);background:linear-gradient(90deg,rgba(70,40,15,.35),transparent 18%,transparent 82%,rgba(70,40,15,.35)),repeating-linear-gradient(90deg,#8A5A33 0 2px,#B47C4B 2px 5px,#D2A06C 5px 6px,#9A6638 6px 9px,#C08A55 9px 11px,#7A4E2C 11px 13px);box-shadow:0 10px 18px rgba(40,25,10,.28)}
.ht-strip::before{background:linear-gradient(176deg,transparent 0 40%,rgba(255,236,200,.55) 47%,rgba(255,236,200,.15) 51%,transparent 58%) 0 var(--gy,0px)/100% 360px repeat-y}
.ht-strip::after{display:none}
.ht-strip-print{display:none}

.ht-fine{text-align:center;color:var(--ht-paper);font-size:inherit;margin:0;width:auto}
.ht-i-quote{left:59%;top:79%;width:37%}
@container ht (max-width:720px){.ht-i-quote{left:auto;top:auto;width:94%;order:7;align-self:center}}
.ht-fine-q{font-family:var(--ht-hand);font-weight:700;font-size:clamp(26px,3.1cqw,48px);line-height:1.05;max-width:26ch;margin:0 auto;rotate:-2deg;text-wrap:balance;text-shadow:0 3px 0 rgba(30,40,28,.25)}
.ht-fine-who{margin-top:.7em;font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.14em;font-size:clamp(12px,1.1cqw,15px);color:var(--ht-peach)}

/* ciseaux qui découpent la ligne en pointillés à la place de la banderole */
.ht-scissors{filter:drop-shadow(0 8px 6px rgba(40,20,0,.35))}
.ht-scissors svg{display:block;width:100%;height:100%;overflow:visible}
.ht-sc-a,.ht-sc-b{transform-box:view-box;transform-origin:112px 50px;transition:none}
.ht-sc-a{transform:rotate(calc(var(--snip,10deg) * -1))}
.ht-sc-b{transform:rotate(var(--snip,10deg))}
.ht-banner{height:clamp(130px,15cqw,230px);margin-top:calc(clamp(130px,15cqw,230px) * -.5)}
.ht-collage{padding-bottom:clamp(90px,10cqw,160px)}

@container ht (min-width:721px){
.ht-mask-copy{left:calc(clamp(16px,5cqw,80px) + clamp(64px,11cqw,170px) * 2.35 + clamp(28px,4cqw,64px));right:clamp(20px,5cqw,80px);width:auto;top:calc(max(var(--h),600px) * .14);bottom:calc(max(var(--h),600px) * .09);display:flex;flex-direction:column;justify-content:space-between;padding:clamp(24px,3cqw,48px);font-size:clamp(18px,1.9cqw,30px);line-height:1.35;rotate:-1.5deg}
.ht-mask-copy .ht-label{font-size:clamp(13px,1.1cqw,16px)}
.ht-mask-copy .ht-team{gap:clamp(8px,1.2cqw,18px);margin:0}
.ht-mask-copy .ht-team-m i{width:min(clamp(60px,7.5cqw,120px),calc(100% - 8px));height:auto;aspect-ratio:1;font-size:clamp(28px,3.4cqw,56px);margin-bottom:12px;box-shadow:0 0 0 3px #FFFCF7,0 5px 0 3px var(--ht-cocoa)}
.ht-mask-copy .ht-team-m b{font-size:clamp(14px,1.8cqw,28px)}
.ht-mask-copy .ht-team-n .ht-team-m b{font-size:clamp(12px,1.25cqw,22px);letter-spacing:-.01em}
.ht-mask-copy .ht-team-m small{font-size:clamp(13px,1.3cqw,19px);margin-top:4px}
.ht-mask-copy .ht-btn{align-self:flex-start;margin-top:0;font-size:clamp(14px,1.3cqw,20px)}
}
@media (pointer: fine){.ht-cue-drag{display:inline}}
@media (prefers-reduced-motion: reduce){
.ht-pre{display:none}
.ht-mask{height:auto}
.ht-mask-stage{position:relative}
.ht-l,.ht-mq-i,.ht-roll{will-change:auto}
.ht-btn,.ht-prod,.ht-roll-body,.ht-tp,.ht-nav-brand{transition:none}
.ht-prod:hover,.ht-prod:hover .ht-roll-body{transform:rotateY(var(--tilt)) rotateX(var(--spin))}
.ht-prod:hover{transform:none}
}
`
