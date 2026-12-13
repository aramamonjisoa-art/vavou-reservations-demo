import * as React from "react"
import { createRoot } from "react-dom/client"
import HuggoTapeTemplate, { CSS } from "./landing"
import { Booking, TopBar, VB_CSS, titrePage } from "./booking"
import { TYPO } from "./typo"
import { EspaceGerante, VG_CSS } from "./gerante"
import { reinitialiser } from "./demo"
import { reservations, abonner, chargerReservations } from "./core"

type Route = { view: "home" | "book" | "gerante"; presta?: string; key: number }
function parse(n: number): Route {
  const h = location.hash.replace(/^#/, "") || "/"
  if (h.startsWith("/gerante") || h.startsWith("/reservations")) return { view: "gerante", key: n }
  if (h.startsWith("/reserver")) {
    const m = h.match(/presta=([\w-]+)/)
    return { view: "book", presta: m ? m[1] : undefined, key: n }
  }
  return { view: "home", key: n }
}

function BandeauDemo() {
  return (
    <div className="vd-bandeau" role="note">
      <span><b>Démo</b> · données fictives, aucun envoi réel</span>
      <button type="button" onClick={reinitialiser}>Réinitialiser</button>
    </div>
  )
}

function App() {
  const [route, setRoute] = React.useState<Route>(() => parse(0))
  const [count, setCount] = React.useState(() => reservations().length)
  const [, setVersion] = React.useState(0) // l'équipe peut changer sans que le nombre de réservations change
  React.useEffect(() => {
    let n = 0
    const f = () => { setRoute(parse(++n)); setCount(reservations().length); window.scrollTo(0, 0) }
    const stop = abonner(() => { setCount(reservations().length); setVersion((v) => v + 1) })
    chargerReservations() // V1 : la liste vient d'Airtable, via « Vavou · Lire »
    window.addEventListener("hashchange", f)
    return () => { window.removeEventListener("hashchange", f); stop() }
  }, [])
  const go = (h: string) => { if (location.hash === h) { setRoute(parse(Date.now())); window.scrollTo(0, 0) } else location.hash = h }
  const book = (p?: string) => go(p ? "#/reserver?presta=" + p : "#/reserver")
  const refresh = () => setCount(reservations().length)

  React.useEffect(() => { if (route.view === "home") titrePage("Réservation en ligne") }, [route])

  if (route.view === "home")
    return (
      <>
        <BandeauDemo />
        <Evitement />
        <HuggoTapeTemplate onBook={book} onResas={() => go("#/gerante")} count={count} preloader={!sessionStorageSeen()} fontHref={null} />
      </>
    )
  return (
    <div className="ht-root vb-root">
      <BandeauDemo />
      <Evitement />
      <TopBar view={route.view} count={count} go={go} />
      <main id="contenu" tabIndex={-1}>
        {route.view === "gerante" ? (
          <EspaceGerante />
        ) : route.view === "book" ? (
          <Booking key={route.key + (route.presta || "")} presta={route.presta} onDone={() => refresh()} onResas={() => go("#/")} />
        ) : null}
      </main>
    </div>
  )
}

/* Lien d'évitement : premier élément atteint au clavier. Les adresses du site sont des « #/… »,
   donc on déplace le focus nous-mêmes au lieu de suivre l'ancre. */
function Evitement() {
  const aller = (ev: React.MouseEvent) => {
    ev.preventDefault()
    const c = document.getElementById("contenu")
    if (c) { c.focus({ preventScroll: true }); c.scrollIntoView({ block: "start" }) }
  }
  return <a className="vb-evitement" href="#contenu" onClick={aller}>Aller au contenu</a>
}

/* Le grand rideau d'ouverture ne se joue qu'une fois par visite. */
function sessionStorageSeen() {
  try { const v = sessionStorage.getItem("vavou-intro"); sessionStorage.setItem("vavou-intro", "1"); return !!v } catch { return false }
}

const style = document.createElement("style")
style.textContent = CSS + VB_CSS + TYPO + VG_CSS + `
html,body{margin:0;background:#FFFAF4}
.vd-bandeau{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:900;display:flex;gap:12px;align-items:center;padding:8px 8px 8px 16px;border-radius:999px;background:#2E2B28;color:#FFFAF4;font:600 13px/1.2 "Bricolage Grotesque",system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:calc(100vw - 24px)}
.vd-bandeau b{text-transform:uppercase;letter-spacing:.06em;color:#EE6F51}
.vd-bandeau button{border:0;border-radius:999px;padding:7px 12px;background:#FFFAF4;color:#2E2B28;font:700 12px/1 inherit;cursor:pointer}
.vd-bandeau button:focus-visible{outline:3px solid #EE6F51;outline-offset:2px}
.vb-root{background:var(--ht-paper);overflow-x:clip}
:where(.vb-root button){cursor:pointer;font:inherit}
.vb-evitement{position:fixed;left:12px;top:12px;z-index:1000;padding:12px 18px;border-radius:999px;background:#2E2B28;color:#FFFAF4;font:800 14px/1 "Bricolage Grotesque",system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;text-decoration:none;transform:translateY(-200%)}
.vb-evitement:focus{transform:none;outline:3px solid #FFFAF4;outline-offset:2px;box-shadow:0 0 0 6px #2E2B28}
#contenu:focus,#vb-titre:focus{outline:none}
#vb-titre:focus-visible{outline:3px dashed currentColor;outline-offset:6px}
.vb-root,.vb-root *,.vb-root *::before,.vb-root *::after{box-sizing:border-box}
`
document.head.appendChild(style)
createRoot(document.getElementById("root") as HTMLElement).render(<App />)
