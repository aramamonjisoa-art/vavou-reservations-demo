import * as React from "react"
import { HuggoBadge } from "./landing"
import { PHOTOS } from "./photos"
import {
  PRESTATIONS, COIFFEURS, POLES, P, C, coiffeursPour, polesTxt, acompte, taux, euro, dureeTxt, hhmm, hTxt, toMin,
  MOIS, JOURS_OUVERTS, cap, parseDate, dateKey, dateLong, dateFr, bornes, joursOuverts, creneaux, segments,
  verifier, telFormat, enregistrer, reservations, abonner, etatChargement, chargerReservations, type Champ, type Choix, type Reservation, type Coiffeur,
} from "./core"

/* ---------------------------------------------------------------- pièces communes */

/* Se redessine à chaque nouvelle lecture des réservations (Make → Airtable). */
/* Airtable peut renvoyer le numéro comme un nombre (sans le 0 du début) : on le remet en forme. */
const telAff = (t: string) => telFormat(/^[1-9]\d{8}$/.test(t.trim()) ? "0" + t.trim() : t)

function useVersion() {
  const [v, setV] = React.useState(0)
  React.useEffect(() => abonner(() => setV((x) => x + 1)), [])
  return v
}

function Tp({ x, y, w, r, k = "masking" }: { x: string; y: string; w: string; r: number; k?: string }) {
  return (
    <i className={"ht-tp ht-tp-" + k} style={{ left: x, top: y, width: w, ["--r" as string]: r + "deg" } as React.CSSProperties} aria-hidden="true">
      <b className="ht-tp-in" />
    </i>
  )
}

/* Titre de l'onglet, propre à chaque écran. */
export function titrePage(s: string) { document.title = s + " · Vavou Coiffure" }

export function TopBar({ view, count, go }: { view: string; count: number; go: (h: string) => void }) {
  return (
    <header className="vb-nav">
      <div className="vb-nav-in">
        <a className="vb-brand" href="#/" aria-label="Vavou Coiffure, accueil">
          <HuggoBadge />
          <span className="vb-brand-w">
            VAVOU<small>coiffure</small>
          </span>
        </a>
        <nav className="vb-links" aria-label="Navigation principale">
          <a href="#/" className="vb-hide-sm" aria-current={view === "home" ? "page" : undefined}>Accueil</a>
          <a href="#/gerante" aria-current={view === "gerante" ? "page" : undefined}>Espace gérante</a>
          <a href="#/reserver" className="vb-cta" aria-current={view === "book" ? "page" : undefined} onClick={(e) => { e.preventDefault(); go("#/reserver") }}>
            Réserver
          </a>
        </nav>
      </div>
    </header>
  )
}

/* Photo du coiffeur quand on en a une, sinon son initiale sur sa couleur. */
export function Avatar({ c, size, className = "vb-av" }: { c: Coiffeur; size?: number; className?: string }) {
  const photo = c.photo || PHOTOS[c.id]
  return (
    <i className={className + (photo ? " vb-av-ph" : "")} style={{ background: c.couleur, width: size, height: size }} aria-hidden="true">
      {photo ? <img src={photo} alt="" /> : c.nom[0]}
    </i>
  )
}

/* ---------------------------------------------------------------- parcours de réservation */

const ETAPES = ["Prestation", "Coiffeur", "Créneau", "Contact"]
type Etat = {
  etape: number; prestas: string[]; coiffeurs: Record<string, string>; jour: string | null; heure: number | null; mois: string | null
  form: Record<Champ, string>; erreurs: Partial<Record<Champ, string>>
}
const etatInitial = (presta?: string): Etat => ({
  etape: 0, prestas: presta ? [presta] : [], coiffeurs: {}, jour: null, heure: null, mois: null,
  form: { nom: "", tel: "", email: "" }, erreurs: {},
})

export function Booking({ presta, onDone, onResas }: { presta?: string; onDone: (r: Reservation) => void; onResas: () => void }) {
  const [e, setE] = React.useState<Etat>(() => etatInitial(presta))
  const [conf, setConf] = React.useState<Reservation | null>(null)
  const [msg, setMsg] = React.useState("")
  const [envoi, setEnvoi] = React.useState(false)
  const [erreurEnvoi, setErreurEnvoi] = React.useState(false)
  const set = (p: Partial<Etat>) => setE((o) => ({ ...o, ...p }))
  const choix: Choix[] = e.prestas.map((id) => ({ presta: id, coiffeur: e.coiffeurs[id] || "any" }))
  const prix = choix.reduce((a, c) => a + P(c.presta).prix, 0)
  const duree = choix.reduce((a, c) => a + P(c.presta).duree, 0)
  const top = React.useRef<HTMLDivElement>(null)
  const goStep = (n: number) => { set({ etape: n }); requestAnimationFrame(() => window.scrollTo({ top: 0 })) }

  React.useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(""), 3400); return () => clearTimeout(t) } }, [msg])

  /* À chaque étape : un titre de page qui la nomme, et le focus sur le titre de l'étape
     (pas au premier affichage, pour ne pas voler le focus à l'arrivée sur la page). */
  const premiere = React.useRef(true)
  React.useEffect(() => {
    if (conf) return
    titrePage("Étape " + (e.etape + 1) + " sur 4 : " + ETAPES[e.etape].toLowerCase())
    if (premiere.current) { premiere.current = false; return }
    requestAnimationFrame(() => document.getElementById("vb-titre")?.focus({ preventScroll: true }))
  }, [e.etape, conf])

  if (conf) return <Confirmation r={conf} onResas={onResas} onAgain={() => { setConf(null); setE(etatInitial()) }} />

  const suivant = () => {
    if (e.etape < 3) return goStep(e.etape + 1)
    const erreurs: Etat["erreurs"] = {}
    ;(["nom", "tel", "email"] as Champ[]).forEach((k) => { const m = verifier(k, e.form[k]); if (m) erreurs[k] = m })
    const premier = (["nom", "tel", "email"] as Champ[]).find((k) => erreurs[k])
    if (premier) { set({ erreurs }); requestAnimationFrame(() => document.getElementById("f-" + premier)?.focus()); return }
    if (envoi) return
    setEnvoi(true); setErreurEnvoi(false)
    enregistrer(e.jour as string, e.heure as number, choix, e.form).then((res) => {
      setEnvoi(false)
      if (res.ok) { setConf(res.r); onDone(res.r); window.scrollTo({ top: 0 }); return }
      if (res.raison === "pris") { set({ etape: 2, heure: null, erreurs: {} }); setMsg("Oups, ce créneau vient d'être pris. Choisissez-en un autre."); return }
      setErreurEnvoi(true) // Make ou Airtable n'a pas répondu « ok » : pas de confirmation, pas d'e-mail
    })
  }

  let ok = false, info: React.ReactNode = null, libelle = "Continuer"
  if (e.etape === 0) { ok = e.prestas.length > 0; info = ok ? <><b>{euro(prix)}</b>{dureeTxt(duree)} · {e.prestas.map((id) => P(id).nom).join(" + ")}</> : <span className="vb-muted">Choisissez une prestation</span> }
  if (e.etape === 1) { ok = true; info = <><b>{euro(prix)}</b>{choix.map((c) => (c.coiffeur === "any" ? "Peu importe" : C(c.coiffeur).nom)).join(" + ")}</> }
  if (e.etape === 2) { ok = e.heure != null && !!e.jour; info = ok ? <><b>{cap(dateLong(e.jour as string))}</b>à {hTxt(e.heure as number)}</> : <span className="vb-muted">Choisissez un créneau</span> }
  if (e.etape === 3) { ok = !envoi; libelle = envoi ? "Envoi en cours…" : "Confirmer"; info = <><b>{euro(prix)}</b>rien à payer aujourd&rsquo;hui</> }

  return (
    <div className="vb-page vb-sauge" ref={top}>
      <div className="vb-wrap">
        <ol className="vb-steps">
          {ETAPES.map((n, i) => (
            <li key={n} className={i < e.etape ? "done" : i === e.etape ? "cur" : ""}>
              {i < e.etape ? (
                <button type="button" onClick={() => goStep(i)} aria-label={"Étape " + (i + 1) + " : " + n + " (modifier)"}>
                  <span>{i + 1}</span>{n}
                </button>
              ) : (
                <span className="vb-step" aria-current={i === e.etape ? "step" : undefined}>
                  <span>{i + 1}</span>{n}
                </span>
              )}
            </li>
          ))}
        </ol>

        {e.etape === 0 && <EtapePrestation e={e} set={set} />}
        {e.etape === 1 && <EtapeCoiffeur e={e} set={set} />}
        {e.etape === 2 && <EtapeCreneau e={e} set={set} choix={choix} />}
        {e.etape === 3 && <EtapeContact e={e} set={set} choix={choix} />}
      </div>

      <div className="vb-bar">
        <div className="vb-bar-in">
          <div className="vb-bar-info" id="vb-bar-info">{info}</div>
          <div className="vb-bar-act">
            {e.etape > 0 && (
              <button type="button" className="ht-btn ht-btn-ghost" onClick={() => goStep(e.etape - 1)}>
                Retour
              </button>
            )}
            <button type="button" className="ht-btn" disabled={!ok} aria-describedby={ok ? undefined : "vb-bar-info"} onClick={suivant}>
              {libelle}
            </button>
          </div>
        </div>
      </div>
      {msg && <div className="vb-toast" role="status">{msg}</div>}
      {erreurEnvoi && e.etape === 3 && (
        <div className="vb-toast vb-toast-err" role="alert">
          <span className="vb-toast-ic" aria-hidden="true">!</span>
          <div>
            <b>Réservation non enregistrée</b>
            <p>Aucun e-mail n&rsquo;est parti. Vérifiez votre connexion puis cliquez à nouveau sur « Confirmer ». Si ça bloque encore, appelez le salon.</p>
          </div>
          <button type="button" className="vb-toast-x" onClick={() => setErreurEnvoi(false)} aria-label="Fermer">&times;</button>
        </div>
      )}
    </div>
  )
}

function Head({ n, titre, sous }: { n: string; titre: React.ReactNode; sous: string }) {
  return (
    <div className="vb-head">
      <p className="ht-label">{n}</p>
      <h1 className="vb-h" id="vb-titre" tabIndex={-1}>{titre}</h1>
      <p className="vb-sous">{sous}</p>
    </div>
  )
}

function EtapePrestation({ e, set }: { e: Etat; set: (p: Partial<Etat>) => void }) {
  const sel = e.prestas.map(P)
  const toggle = (id: string) => {
    let l = e.prestas.includes(id) ? e.prestas.filter((x) => x !== id) : e.prestas.concat(id)
    // les prestations s'enchaînent dans l'ordre de la carte
    l = l.sort((a, b) => PRESTATIONS.findIndex((p) => p.id === a) - PRESTATIONS.findIndex((p) => p.id === b))
    set({ prestas: l, heure: null })
  }
  return (
    <>
      <Head n="Étape 1 sur 4" titre={<>Qu&rsquo;est-ce qui vous<br />ferait plaisir ?</>} sous="Une ou deux prestations, pas deux du même type (pas deux coupes, pas deux couleurs)." />
      <div className="vb-grid" role="group" aria-label="Prestations">
        {PRESTATIONS.map((p, i) => {
          const on = e.prestas.includes(p.id)
          let why = ""
          if (!on) {
            const conflit = sel.find((s) => s.types.some((t) => p.types.includes(t)))
            if (conflit) why = "Pas avec " + conflit.nom + " : même type"
            else if (sel.length >= 2) why = "Deux prestations maximum"
          }
          return (
            <button
              key={p.id} type="button" className={"vb-card" + (on ? " on" : "")} aria-pressed={on} aria-disabled={!!why || undefined}
              style={{ ["--rot" as string]: [-1.2, 1, -0.6, 1.4, -1, 0.8, -1.4][i] + "deg" } as React.CSSProperties}
              onClick={() => !why && toggle(p.id)}
            >
              {on && <Tp x="50%" y="0%" w="42%" r={-4} />}
              <span className="vb-check" aria-hidden="true" />
              <span className="vb-card-t">{p.nom}{p.premium && <span className="ht-prem">Premium</span>}</span>
              <span className="vb-card-p">{euro(p.prix)}</span>
              <span className="vb-card-d">{dureeTxt(p.duree)} · {polesTxt(p)}</span>
              {why && <span className="vb-why">{why}</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}

function EtapeCoiffeur({ e, set }: { e: Etat; set: (p: Partial<Etat>) => void }) {
  return (
    <>
      <Head n="Étape 2 sur 4" titre={<>Avec<br />qui ?</>} sous="Choisissez votre coiffeur, ou laissez-nous faire : on vous confie au premier disponible." />
      {e.prestas.map((id) => {
        const p = P(id), cur = e.coiffeurs[id] || "any"
        const pick = (c: string) => set({ coiffeurs: { ...e.coiffeurs, [id]: c }, heure: null })
        return (
          <div key={id} className="vb-group">
            <h2 className="vb-group-h">Pour votre {p.nom.toLowerCase()} <small>{polesTxt(p)}</small></h2>
            <div className="vb-coiffs" role="radiogroup" aria-label={"Coiffeur pour " + p.nom}>
              <button type="button" role="radio" aria-checked={cur === "any"} className={"vb-coif any" + (cur === "any" ? " on" : "")} onClick={() => pick("any")}>
                <i className="vb-av vb-av-any" aria-hidden="true">✦</i>
                <b>Peu importe</b>
                <small>le premier disponible</small>
              </button>
              {coiffeursPour(p).map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={cur === c.id} className={"vb-coif" + (cur === c.id ? " on" : "")} onClick={() => pick(c.id)}>
                  <Avatar c={c} />
                  <b>{c.nom}</b>
                  <small>{POLES[c.pole]}</small>
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </>
  )
}

function EtapeCreneau({ e, set, choix }: { e: Etat; set: (p: Partial<Etat>) => void; choix: Choix[] }) {
  const version = useVersion()
  const resas = React.useMemo(() => reservations(), [version])
  const jours = React.useMemo(() => joursOuverts(), [])
  const dispo = React.useMemo(() => {
    const d: Record<string, number[]> = {}
    for (const j of jours) d[j] = creneaux(j, choix, resas)
    return d
  }, [jours, JSON.stringify(choix), resas])
  const jour = e.jour && dispo[e.jour]?.length ? e.jour : jours.find((j) => dispo[j].length) || null
  React.useEffect(() => { if (jour !== e.jour) set({ jour, heure: null }) }, [jour])
  const { now, max } = bornes()
  const premier = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const dernier = new Date(Date.UTC(max.getUTCFullYear(), max.getUTCMonth(), 1))
  const mois = e.mois || (jour ? jour.slice(0, 7) + "-01" : dateKey(premier))
  const m = parseDate(mois)
  const decal = (m.getUTCDay() + 6) % 7
  const nb = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0)).getUTCDate()
  const moisPlus = (n: number) => { const d = parseDate(mois); d.setUTCMonth(d.getUTCMonth() + n); set({ mois: dateKey(d) }) }
  const liste = jour ? dispo[jour] : []
  const parts: [string, (t: number) => boolean][] = [["Matin", (t) => t < 720], ["Après-midi", (t) => t >= 720 && t < 1020], ["Fin de journée", (t) => t >= 1020]]
  return (
    <>
      <Head n="Étape 3 sur 4" titre={<>Quand passez-<br />vous nous voir ?</>} sous="Les jours en vert ont des créneaux libres. Réservation de 24 h à 1 mois à l'avance." />
      <div className="vb-dt">
        <div className="vb-cal vb-paper">
          <Tp x="14%" y="0%" w="26%" r={-24} />
          <Tp x="88%" y="2%" w="24%" r={30} />
          <div className="vb-cal-head">
            <button type="button" className="vb-round" onClick={() => moisPlus(-1)} disabled={m <= premier} aria-label="Mois précédent">‹</button>
            <b>{cap(MOIS[m.getUTCMonth()])} {m.getUTCFullYear()}</b>
            <button type="button" className="vb-round" onClick={() => moisPlus(1)} disabled={m >= dernier} aria-label="Mois suivant">›</button>
          </div>
          <div className="vb-cal-grid">
            {["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d} className="vb-dow">{d}</span>)}
            {Array.from({ length: decal }, (_, i) => <span key={"v" + i} />)}
            {Array.from({ length: nb }, (_, i) => {
              const k = dateKey(new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), i + 1)))
              const ferme = !JOURS_OUVERTS.includes(parseDate(k).getUTCDay())
              const has = !!dispo[k]?.length
              return (
                <button
                  key={k} type="button" disabled={!has}
                  className={"vb-day" + (has ? " ok" : "") + (ferme ? " closed" : "") + (k === jour ? " sel" : "")}
                  aria-pressed={k === jour} aria-label={dateLong(k) + (has ? "" : ferme ? ", fermé" : ", indisponible")}
                  onClick={() => set({ jour: k, heure: null })}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <div className="vb-legend"><span><i className="l-ok" />Créneaux libres</span><span><i className="l-sel" />Votre choix</span><span>Barré : fermé</span></div>
        </div>
        <div className="vb-slots" aria-live="polite">
          {!jour ? (
            <div className="vb-empty vb-paper">Aucun créneau libre dans le mois qui vient pour ce choix. Essayez « Peu importe » ou une autre prestation.</div>
          ) : (
            <>
              <h2 className="vb-slots-h">{cap(dateLong(jour))}</h2>
              <p className="vb-sous">{liste.length} créneaux libres · durée totale {dureeTxt(choix.reduce((a, c) => a + P(c.presta).duree, 0))}</p>
              {parts.map(([nom, f]) => {
                const l = liste.filter(f)
                return l.length ? (
                  <div key={nom} className="vb-part">
                    <h3>{nom}</h3>
                    <div className="vb-slot-grid">
                      {l.map((t) => (
                        <button key={t} type="button" className={"vb-slot" + (e.heure === t ? " on" : "")} aria-pressed={e.heure === t} onClick={() => set({ heure: t })}>
                          {hhmm(t)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null
              })}
            </>
          )}
        </div>
      </div>
    </>
  )
}

function Recap({ date, items }: { date: string; items: { presta: string; coiffeur: string; debut: string }[] }) {
  const prix = items.reduce((a, it) => a + P(it.presta).prix, 0)
  const ac = Math.round(items.reduce((a, it) => a + acompte(P(it.presta)), 0) * 100) / 100
  return (
    <div className="vb-recap">
      <dl>
        <dt>Prestation{items.length > 1 ? "s" : ""}</dt>
        <dd>{items.map((it) => <div key={it.presta}>{P(it.presta).nom} · {dureeTxt(P(it.presta).duree)} · {euro(P(it.presta).prix)}</div>)}</dd>
        <dt>Coiffeur</dt>
        <dd>{items.map((it) => <div key={it.presta}>{items.length > 1 ? P(it.presta).nom + " : " : ""}{it.coiffeur === "any" ? "Peu importe (le premier disponible)" : C(it.coiffeur).nom}</div>)}</dd>
        <dt>Date</dt><dd>{cap(dateLong(date))}</dd>
        <dt>Heure</dt><dd>{items[0].debut}</dd>
      </dl>
      <div className="vb-sum">
        <div className="tot"><span>Total</span><span>{euro(prix)}</span></div>
        <div><span>Acompte (indicatif, rien à payer aujourd&rsquo;hui)</span><span>{euro(ac)}</span></div>
        <div><span>À régler au salon</span><span>{euro(prix)}</span></div>
        {items.some((it) => P(it.presta).premium) && <div><span>Cheveux très longs : +10 € au salon</span><span /></div>}
      </div>
    </div>
  )
}

function EtapeContact({ e, set, choix }: { e: Etat; set: (p: Partial<Etat>) => void; choix: Choix[] }) {
  const items = segments(choix, e.heure as number).map((g) => ({ presta: g.p.id, coiffeur: g.c.coiffeur, debut: hhmm(g.s) }))
  const champ = (k: Champ, label: string, type: string, auto: string, hint: string, extra: React.InputHTMLAttributes<HTMLInputElement>) => {
    const err = e.erreurs[k]
    return (
      <div className="vb-field">
        <label htmlFor={"f-" + k}>{label} <small>(obligatoire)</small></label>
        <input
          id={"f-" + k} name={k} type={type} autoComplete={auto} value={e.form[k]} required className="ht-input"
          aria-invalid={err ? true : undefined} aria-describedby={err ? "e-" + k : "h-" + k} {...extra}
          onChange={(ev) => {
            const v = ev.target.value, er = { ...e.erreurs }
            if (er[k] && !verifier(k, v)) delete er[k]
            set({ form: { ...e.form, [k]: v }, erreurs: er })
          }}
          onBlur={(ev) => {
            const v = ev.target.value, m = v.trim() ? verifier(k, v) : ""
            const er = { ...e.erreurs }; if (m) er[k] = m
            set({ form: { ...e.form, [k]: k === "tel" && !m && v.trim() ? telFormat(v) : v }, erreurs: er })
          }}
        />
        {err ? <p className="vb-err" id={"e-" + k} role="alert"><span aria-hidden="true">✗</span> {err}</p> : <p className="vb-hint" id={"h-" + k}>{hint}</p>}
      </div>
    )
  }
  return (
    <>
      <Head n="Étape 4 sur 4" titre={<>Faisons<br />connaissance</>} sous="Trois informations pour vous accueillir et vous joindre si besoin." />
      <div className="vb-fd">
        <form className="vb-form vb-paper" noValidate onSubmit={(ev) => ev.preventDefault()}>
          <Tp x="50%" y="0%" w="34%" r={-3} k="clear" />
          {champ("nom", "Nom et prénom", "text", "name", "Comme on vous appellera au salon.", { maxLength: 80 })}
          {champ("tel", "Téléphone", "tel", "tel", "Exemple : 06 12 34 56 78", { inputMode: "tel", maxLength: 20 })}
          {champ("email", "E-mail", "email", "email", "Exemple : prenom.nom@exemple.fr", { inputMode: "email", maxLength: 120 })}
          <p className="vb-hint">Vos coordonnées servent uniquement à préparer votre rendez-vous.</p>
        </form>
        <aside className="vb-ticket">
          <Tp x="22%" y="0%" w="30%" r={-18} k="washi" />
          <Tp x="82%" y="1%" w="26%" r={14} k="washi" />
          <p className="ht-label">Votre rendez-vous</p>
          <Recap date={e.jour as string} items={items} />
        </aside>
      </div>
    </>
  )
}

function Confirmation({ r, onResas, onAgain }: { r: Reservation; onResas: () => void; onAgain: () => void }) {
  const prenom = r.nom.split(/\s+/)[0]
  React.useEffect(() => {
    titrePage("Réservation confirmée")
    requestAnimationFrame(() => document.getElementById("vb-titre")?.focus({ preventScroll: true }))
  }, [])
  const avec = r.items.map((it) => "votre " + P(it.presta).nom.toLowerCase() + " avec " + C(it.coiffeur).nom).join(", puis ")
  return (
    <div className="vb-page vb-coral">
      <div className="vb-wrap vb-conf">
        <div className="vb-stamp" aria-hidden="true">C&rsquo;est<br />noté !</div>
        <h1 className="vb-h vb-conf-h" id="vb-titre" tabIndex={-1}>À très vite,<br />{prenom} !</h1>
        <p className="vb-conf-t">On vous attend le <b>{dateLong(r.date)}</b> à <b>{hTxt(toMin(r.items[0].debut))}</b> pour {avec}.</p>
        <p className="vb-conf-s">Un empêchement ? Prévenez-nous au salon, on trouvera toujours une solution.</p>
        <div className="vb-ticket vb-conf-ticket">
          <Tp x="50%" y="0%" w="40%" r={-3} k="clear" />
          <Recap date={r.date} items={r.items} />
        </div>
        <p className="vb-conf-s vb-small">Démo : aucun e-mail n&rsquo;est réellement envoyé à <b>{r.email}</b> (en production, une confirmation part par e-mail). Rien n&rsquo;est payé aujourd&rsquo;hui.</p>
        <div className="vb-btns">
          <button type="button" className="ht-btn ht-btn-ghost" onClick={onResas}>Retour à l&rsquo;accueil</button>
          <button type="button" className="ht-btn vb-btn-ink" onClick={onAgain}>Nouvelle réservation</button>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- page « Réservations » (EF-32) */

export function ListeRdv({ resas, etat, recharge, relire }: { resas: Reservation[]; etat: "chargement" | "ok" | "erreur"; recharge: boolean; relire: () => void }) {
  const tries = resas.slice().sort((a, b) => (a.date + a.items[0].debut).localeCompare(b.date + b.items[0].debut) || a.creeLe.localeCompare(b.creeLe))
  const cree = (s: string) => (s ? dateFr(s.slice(0, 10)) + " " + s.slice(11, 16) : "")
  const tel = (t: string) => "tel:" + t.replace(/\s/g, "")
  if (etat === "erreur" && !tries.length)
    return (
      <div className="vb-empty vb-paper vb-empty-err">
        <p className="vb-empty-h">Impossible de lire les rendez-vous pour l&rsquo;instant.</p>
        <p>Le scénario « Vavou · Lire » de Make est peut-être arrêté. Vérifiez qu&rsquo;il est sur ON, puis réessayez.</p>
        <button type="button" className="ht-btn" onClick={relire} disabled={recharge}>{recharge ? "Lecture…" : "Réessayer"}</button>
      </div>
    )
  if (etat === "chargement" && !tries.length)
    return <div className="vb-empty vb-paper"><p className="vb-empty-h">Lecture des rendez-vous…</p><p>Un instant, on interroge la base du salon.</p></div>
  if (!tries.length)
    return <div className="vb-empty vb-paper"><p className="vb-empty-h">Aucun rendez-vous à venir.</p><p>Les nouvelles réservations apparaîtront ici.</p></div>
  return (
    <>
      <div className="vb-table-wrap vb-paper">
        <Tp x="6%" y="0%" w="12%" r={-28} />
        <Tp x="95%" y="0%" w="12%" r={26} />
        <table className="vb-table">
          <thead>
            <tr><th>Date</th><th>Heure</th><th>Prestation</th><th>Coiffeur</th><th>Nom</th><th>Téléphone</th><th>E-mail</th><th>Créée le</th></tr>
          </thead>
          <tbody>
            {tries.map((r) => (
              <tr key={r.id}>
                <td className="num">{dateFr(r.date)}</td>
                <td className="num">{r.items[0].debut}</td>
                <td>{r.items.map((it) => <div key={it.presta}>{P(it.presta).nom} <small>{it.debut}–{it.fin}</small></div>)}</td>
                <td>{r.items.map((it) => <div key={it.presta}>{C(it.coiffeur).nom}{it.choix === "peu importe" && <small> (peu importe)</small>}</div>)}</td>
                <td>{r.nom}</td>
                <td className="num"><a href={tel(telAff(r.tel))}>{telAff(r.tel)}</a></td>
                <td><a href={"mailto:" + r.email}>{r.email}</a></td>
                <td className="num vb-muted">{cree(r.creeLe)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="vb-cards">
        {tries.map((r, i) => (
          <article key={r.id} className="vb-rcard" style={{ ["--rot" as string]: (i % 2 ? 0.8 : -0.8) + "deg" } as React.CSSProperties}>
            <Tp x="50%" y="0%" w="30%" r={i % 2 ? 4 : -4} />
            <p className="vb-rcard-when">{cap(dateLong(r.date))} · {r.items[0].debut}</p>
            <div className="vb-rcard-lines">
              {r.items.map((it) => (
                <div key={it.presta}>{P(it.presta).nom} avec <b>{C(it.coiffeur).nom}</b> <small>{it.debut}–{it.fin}{it.choix === "peu importe" ? " · peu importe" : ""}</small></div>
              ))}
            </div>
            <p className="vb-rcard-who"><b>{r.nom}</b><br /><a href={tel(telAff(r.tel))}>{telAff(r.tel)}</a> · <a href={"mailto:" + r.email}>{r.email}</a></p>
            {r.creeLe ? <p className="vb-rcard-c">Créée le {cree(r.creeLe)}</p> : null}
          </article>
        ))}
      </div>
      {etat === "erreur" && <p className="vb-warn" role="status">La liste n&rsquo;a pas pu être actualisée : elle peut dater un peu.</p>}
    </>
  )
}

/* ---------------------------------------------------------------- styles des pages Réserver et Réservations */

export const VB_CSS = `
.vb-toast-err{display:flex;align-items:flex-start;gap:12px;background:var(--ht-paper)!important;color:var(--ht-cocoa)!important;border:2.5px solid var(--ht-cocoa)!important;border-left:10px solid var(--ht-orange)!important;width:min(92vw,560px);padding:14px 14px 14px 16px!important;line-height:1.4;border-radius:14px!important;text-align:left;font-weight:500!important;box-shadow:0 5px 0 var(--ht-cocoa),0 24px 40px -12px rgba(40,30,20,.45)}
.vb-toast-err b{display:block;font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:18px;letter-spacing:.02em;margin-bottom:2px}
.vb-toast-err p{margin:0;font-size:14px}
.vb-toast-ic{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ht-action);color:var(--ht-paper);font-weight:800;font-size:18px}
.vb-toast-x{flex:none;margin-left:auto;width:30px;height:30px;border-radius:50%;border:2px solid var(--ht-cocoa);background:var(--ht-paper);font-size:18px!important;line-height:1}
.vb-empty-err .vb-empty-h{color:var(--ht-orange-d,#A8432B)}
.vb-warn{margin:0 0 14px;padding:10px 14px;border-radius:10px;background:var(--ht-paper);border:2px dashed var(--ht-orange);font-size:14px;font-weight:500}
.vb-nav{position:sticky;top:0;z-index:30;background:rgba(255,250,244,.94);backdrop-filter:blur(8px);border-bottom:2.5px solid var(--ht-cocoa)}
.vb-nav-in{display:flex;align-items:center;justify-content:space-between;gap:10px;max-width:1200px;margin:0 auto;padding:10px 16px}
.vb-brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ht-cocoa)}
.vb-brand .ht-badge{width:50px;transition:transform .3s}
.vb-brand:hover .ht-badge{transform:rotate(-12deg)}
.vb-brand-w{font-weight:800;font-stretch:75%;font-size:22px;letter-spacing:.16em;line-height:.9}
.vb-brand-w small{display:block;font-family:var(--ht-hand);font-weight:700;font-size:18px;letter-spacing:0;color:var(--ht-orange)}
.vb-links{display:flex;align-items:center;gap:6px}
.vb-links a{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:2.5px solid transparent;color:var(--ht-cocoa);text-decoration:none;font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.05em;font-size:13px}
.vb-links a[aria-current]{border-color:var(--ht-cocoa);background:#fff}
.vb-links a.vb-cta{background:var(--ht-action);color:var(--ht-paper);border-color:var(--ht-cocoa);box-shadow:0 3px 0 var(--ht-cocoa)}
@media (max-width:560px){.vb-hide-sm{display:none!important}.vb-brand-w{display:none}.vb-links a{padding:7px 10px;font-size:14px}}

.vb-page{position:relative;min-height:calc(100svh - 72px);padding:28px 0 140px;overflow:hidden}
.vb-page::before{content:"";position:absolute;inset:0;pointer-events:none;background:var(--ht-noise);opacity:.1;mix-blend-mode:multiply}
.vb-sauge{background:radial-gradient(120% 70% at 50% 0%,var(--ht-lime2),var(--ht-lime) 60%)}
.vb-coral{background:var(--ht-action);color:var(--ht-paper)}
.vb-blush{background:var(--ht-blush);padding-bottom:60px}
.vb-wrap{position:relative;max-width:1120px;margin:0 auto;padding:0 16px}
.vb-muted{color:#5C534D}
.vb-paper{position:relative;background:var(--ht-paper);border-radius:6px;box-shadow:0 2px 2px rgba(0,0,0,.06),0 22px 30px -14px rgba(40,30,20,.45)}

.vb-steps{display:flex;gap:8px;list-style:none;padding:0;margin:0 0 26px;flex-wrap:wrap}
.vb-steps li>*{display:inline-flex;align-items:center;gap:8px;padding:6px 14px 6px 6px;border-radius:999px;border:2.5px solid var(--ht-cocoa);background:rgba(255,250,244,.6);font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.05em;font-size:12px;color:var(--ht-cocoa)}
.vb-steps li>* > span{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--ht-cocoa);color:var(--ht-paper);font-size:12px}
.vb-steps li.done button{cursor:pointer;background:var(--ht-paper)}
.vb-steps li.done button>span{background:var(--ht-grass)}
.vb-steps li.cur>*{background:var(--ht-action);color:var(--ht-paper);box-shadow:0 3px 0 var(--ht-cocoa)}
.vb-steps li.cur>*>span{background:var(--ht-paper);color:var(--ht-action)}
.vb-steps li:not(.done):not(.cur)>*{color:#5C534D;border-style:dashed}
.vb-steps li:not(.done):not(.cur)>*>span{background:#5C534D}
@media (max-width:560px){.vb-steps{gap:6px}.vb-steps li:not(.cur)>*{font-size:0;padding:4px;gap:0}.vb-steps li:not(.cur)>*>span{font-size:12px}}

.vb-head{margin-bottom:24px;color:var(--ht-cocoa)}
.vb-h{font-weight:800;font-stretch:75%;font-variation-settings:"opsz" 96;text-transform:uppercase;font-size:clamp(44px,8vw,96px);line-height:.84;letter-spacing:-.01em;margin:.12em 0 .18em;text-shadow:0 .035em 0 rgba(46,43,40,.18)}
.vb-sous{font-size:17px;font-weight:500;max-width:52ch;margin:0}

.vb-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
.vb-card{position:relative;display:grid;grid-template-columns:auto 1fr auto;gap:4px 12px;align-items:center;text-align:left;padding:18px 18px 16px;background:var(--ht-paper);border:2.5px solid var(--ht-cocoa);border-radius:8px;box-shadow:0 4px 0 var(--ht-cocoa);rotate:var(--rot,0deg);transition:transform .2s,box-shadow .2s,background .2s;color:var(--ht-cocoa)}
.vb-card:hover{transform:translateY(-3px);box-shadow:0 7px 0 var(--ht-cocoa)}
.vb-card.on{background:#FFF1EA;box-shadow:0 4px 0 var(--ht-orange),0 0 0 3px var(--ht-orange)}
.vb-card[aria-disabled]{opacity:.5;cursor:not-allowed;transform:none;box-shadow:0 2px 0 var(--ht-cocoa)}
.vb-check{width:26px;height:26px;border:2.5px solid var(--ht-cocoa);border-radius:7px;rotate:-6deg;background:#fff;display:grid;place-items:center}
.vb-card.on .vb-check{background:var(--ht-action)}
.vb-card.on .vb-check::after{content:"";width:7px;height:13px;border:solid var(--ht-paper);border-width:0 3px 3px 0;rotate:42deg;translate:0 -2px}
.vb-card-t{font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:22px;line-height:1}
.vb-card-p{font-family:var(--ht-cond);font-size:28px;line-height:1}
.vb-card-d{grid-column:2/4;font-size:14px;font-weight:500;opacity:.8}
.vb-why{grid-column:2/4;font-family:var(--ht-hand);font-size:20px;font-weight:700;color:var(--ht-brown);line-height:1}
.vb-card .ht-tp,.vb-cal .ht-tp,.vb-form .ht-tp,.vb-ticket .ht-tp,.vb-table-wrap .ht-tp,.vb-rcard .ht-tp,.vb-empty .ht-tp{height:34px}

.vb-group{margin-bottom:30px}
.vb-group-h{font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:24px;color:var(--ht-cocoa);margin:0 0 14px}
.vb-group-h small{display:block;font-family:var(--ht-hand);text-transform:none;font-size:22px;font-weight:700;color:var(--ht-brown)}
.vb-coiffs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
.vb-coif{display:flex;flex-direction:column;align-items:center;gap:2px;padding:18px 10px 14px;background:var(--ht-paper);border:2.5px solid var(--ht-cocoa);border-radius:14px;box-shadow:0 4px 0 var(--ht-cocoa);color:var(--ht-cocoa);transition:transform .2s}
.vb-coif:hover{transform:translateY(-3px) rotate(-1deg)}
.vb-coif.on{background:#FFF1EA;box-shadow:0 4px 0 var(--ht-orange),0 0 0 3px var(--ht-orange);transform:rotate(-1.5deg)}
.vb-coif b{font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:20px;margin-top:8px}
.vb-coif small{font-size:12px;text-align:center}
.vb-av{display:grid;place-items:center;width:64px;height:64px;border-radius:50%;color:#FFFCF7;font-style:normal;font-family:var(--ht-cond);font-size:30px;box-shadow:0 0 0 3px #FFFCF7,0 4px 0 3px var(--ht-cocoa)}
.vb-av-ph{overflow:hidden}
.vb-av-ph img{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%}
.vb-av-any{background:var(--ht-paper);color:var(--ht-orange);border:2.5px dashed var(--ht-orange);font-family:inherit;font-size:24px}

.vb-dt{display:grid;gap:26px}
@media (min-width:880px){.vb-dt{grid-template-columns:420px 1fr;align-items:start}}
.vb-cal{padding:22px 16px 16px;color:var(--ht-cocoa);rotate:-.8deg}
.vb-cal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.vb-cal-head b{font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:20px}
.vb-round{width:42px;height:42px;border-radius:50%;border:2.5px solid var(--ht-cocoa);background:#fff;font-size:20px;line-height:1;box-shadow:0 3px 0 var(--ht-cocoa)}
.vb-round:disabled{opacity:.3;cursor:default;box-shadow:none}
.vb-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center}
.vb-dow{font-size:12px;font-weight:700;text-transform:uppercase;color:#5C534D;padding:4px 0}
.vb-day{aspect-ratio:1;border-radius:12px;border:0;background:transparent;font-weight:600;font-size:16px;display:grid;place-items:center;color:var(--ht-cocoa)}
.vb-day:disabled{color:#9A928C;cursor:default}
.vb-day.closed{text-decoration:line-through}
.vb-day.ok{position:relative;background:#DDE7DA;border:2px solid var(--ht-grass);font-weight:800}
.vb-day.ok::after{content:"";position:absolute;left:50%;bottom:12%;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:currentColor}
.vb-day.ok:hover{background:#CBDBC6}
.vb-day.sel{background:var(--ht-action)!important;border-color:var(--ht-cocoa);color:var(--ht-paper);box-shadow:0 3px 0 var(--ht-cocoa);rotate:-4deg}
.vb-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;margin-top:12px}
.vb-legend i{display:inline-block;width:12px;height:12px;border-radius:4px;vertical-align:-1px;margin-right:5px}
.vb-legend .l-ok{position:relative;background:#DDE7DA;border:2px solid var(--ht-grass)}
.vb-legend .l-ok::after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:var(--ht-cocoa)}
.vb-legend .l-sel{background:var(--ht-action)}
.vb-slots{color:var(--ht-cocoa)}
.vb-slots-h{font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:30px;line-height:1;margin:0 0 4px}
.vb-part{margin-top:18px}
.vb-part h3{font-family:var(--ht-hand);font-size:26px;font-weight:700;margin:0 0 8px;color:var(--ht-brown)}
.vb-slot-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:10px}
.vb-slot{min-height:48px;border:2.5px solid var(--ht-cocoa);border-radius:10px;background:var(--ht-paper);font-family:var(--ht-cond);font-size:20px;letter-spacing:.02em;color:var(--ht-cocoa);box-shadow:0 3px 0 var(--ht-cocoa);transition:transform .15s}
.vb-slot:hover{transform:translateY(-2px) rotate(-2deg)}
.vb-slot.on{background:var(--ht-action);color:var(--ht-paper);rotate:-3deg}

.vb-fd{display:grid;gap:30px}
@media (min-width:880px){.vb-fd{grid-template-columns:1fr 400px;align-items:start}}
.vb-form{display:grid;gap:18px;padding:30px 22px 22px;color:var(--ht-cocoa);rotate:.4deg}
.vb-field label{display:block;font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.04em;font-size:15px;margin-bottom:6px}
.vb-field label small{text-transform:none;font-weight:500;letter-spacing:0;opacity:.7}
.vb-field .ht-input{width:100%;height:54px}
.vb-field .ht-input[aria-invalid]{border-color:#B3261E;background:#FFF4F2}
.vb-err{margin:6px 0 0;font-family:var(--ht-hand);font-size:21px;font-weight:700;line-height:1.05;color:#B3261E}
.vb-hint{margin:6px 0 0;font-size:13px;opacity:.7}
.vb-ticket{position:relative;padding:28px 22px 20px;background:linear-gradient(160deg,#FBDCCF,var(--ht-peach) 40%,#F2B9A4);color:var(--ht-brown);border-radius:6px;box-shadow:0 22px 34px -12px rgba(40,30,20,.5);rotate:-1.2deg}
.vb-ticket .ht-label{margin-bottom:10px}
.vb-recap dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:15px}
.vb-recap dt{font-weight:700;text-transform:uppercase;font-size:12px;letter-spacing:.08em;padding-top:2px;opacity:.75}
.vb-recap dd{margin:0;font-weight:600}
.vb-sum{margin-top:14px;padding-top:12px;border-top:2px dashed rgba(138,59,38,.35);display:grid;gap:4px;font-size:14px}
.vb-sum div{display:flex;justify-content:space-between;gap:10px}
.vb-sum div span+span{white-space:nowrap}
.vb-sum .tot{font-family:var(--ht-cond);font-size:28px;line-height:1.1}

.vb-bar{position:fixed;left:0;right:0;bottom:0;z-index:25;background:var(--ht-paper);border-top:2.5px solid var(--ht-cocoa);padding:12px 0 calc(12px + env(safe-area-inset-bottom))}
.vb-bar-in{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:1120px;margin:0 auto;padding:0 16px}
.vb-bar-info{min-width:0;font-size:14px;line-height:1.25;color:var(--ht-cocoa)}
.vb-bar-info b{display:block;font-family:var(--ht-cond);font-weight:400;font-size:24px;line-height:1.05}
.vb-bar-act{display:flex;gap:8px;flex-shrink:0}
.ht-btn:disabled{background:#E9E1DA;color:#4A423D;border-style:dashed;cursor:not-allowed;transform:none;box-shadow:none}
@media (max-width:420px){.vb-bar .ht-btn{padding:.75em 1em;font-size:14px}}
.vb-toast{position:fixed;left:50%;bottom:100px;translate:-50% 0;z-index:40;background:var(--ht-cocoa);color:var(--ht-paper);padding:10px 18px;border-radius:999px;font-weight:600}

.vb-conf{text-align:center;max-width:640px;padding-top:30px}
.vb-stamp{display:inline-block;padding:.25em .55em .3em;border:5px solid var(--ht-cocoa);border-radius:12px;background:var(--ht-lime);color:var(--ht-cocoa);font-weight:800;font-stretch:75%;text-transform:uppercase;font-size:clamp(30px,6vw,46px);line-height:.85;rotate:-9deg;animation:vb-stamp .5s cubic-bezier(.3,1.6,.5,1) both}
@keyframes vb-stamp{from{scale:2.2;opacity:0;rotate:-24deg}}
@media (prefers-reduced-motion: reduce){.vb-stamp{animation:none}}
.vb-conf-h{color:var(--ht-paper);text-shadow:0 .04em 0 rgba(46,43,40,.35);margin-top:.35em}
.vb-conf-t{font-size:19px;font-weight:500;margin:0 0 8px}
.vb-conf-s{font-family:var(--ht-hand);font-size:24px;font-weight:700;margin:0}
.vb-conf-ticket{text-align:left;margin:26px 0 18px}
.vb-small{font-family:var(--ht-display);font-size:13px;font-weight:500;opacity:.9}
.vb-btns{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:20px}
.vb-btn-ink{background:var(--ht-cocoa);color:var(--ht-paper)}

.vb-resa-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin:6px 0 30px;color:var(--ht-cocoa)}
.vb-count{display:inline-grid;place-items:center;min-width:.9em;padding:0 .12em;border-radius:.2em;background:var(--ht-action);color:var(--ht-paper);font-family:var(--ht-cond);font-weight:400;font-size:.6em;vertical-align:.25em;rotate:6deg;box-shadow:0 .06em 0 var(--ht-cocoa)}
.vb-table-wrap{padding:20px 8px 8px;rotate:-.3deg}
.vb-table{width:100%;border-collapse:collapse;font-size:14px;color:var(--ht-cocoa)}
.vb-table th{text-align:left;font-weight:800;font-stretch:85%;text-transform:uppercase;letter-spacing:.06em;font-size:12px;padding:10px;border-bottom:2.5px solid var(--ht-cocoa)}
.vb-table td{padding:12px 10px;border-bottom:1.5px dashed rgba(46,43,40,.25);vertical-align:top}
.vb-table td small{color:#5C534D;font-size:12px}
.vb-table td.num{font-variant-numeric:tabular-nums;white-space:nowrap}
.vb-table tr.new td{background:#FFF1EA}
.vb-table a,.vb-rcard a{color:var(--ht-brown)}
.vb-new{display:inline-block;margin-left:8px;padding:1px 8px;border-radius:99px;background:var(--ht-action);color:var(--ht-paper);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;vertical-align:1px}
.vb-cards{display:none;gap:22px}
.vb-rcard{position:relative;padding:24px 18px 16px;background:var(--ht-paper);border-radius:6px;color:var(--ht-cocoa);rotate:var(--rot,0deg);box-shadow:0 18px 26px -14px rgba(40,30,20,.5)}
.vb-rcard.new{box-shadow:0 0 0 3px var(--ht-orange),0 18px 26px -14px rgba(40,30,20,.5)}
.vb-rcard-when{margin:0;font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:20px;line-height:1.05}
.vb-rcard-lines{margin:10px 0;padding:10px 0;border-top:1.5px dashed rgba(46,43,40,.3);border-bottom:1.5px dashed rgba(46,43,40,.3);font-size:15px}
.vb-rcard-lines small{opacity:.7}
.vb-rcard-who{margin:0;font-size:15px}
.vb-rcard-c{margin:8px 0 0;font-size:12px;opacity:.65}
@media (max-width:860px){.vb-table-wrap{display:none}.vb-cards{display:grid}}
.vb-danger{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:28px;font-size:14px;color:var(--ht-cocoa)}
.vb-link{background:none;border:0;padding:6px 0;color:var(--ht-cocoa);text-decoration:underline;font-weight:600}
.vb-link.warn{color:#B3261E;font-weight:800}
.vb-empty{padding:26px;text-align:center;color:var(--ht-cocoa)}
.vb-empty-big{padding:46px 20px 34px;max-width:620px;margin:0 auto;rotate:-1deg}
.vb-empty-h{font-weight:800;font-stretch:75%;text-transform:uppercase;font-size:40px;line-height:.9;margin:0 0 10px}
.vb-empty p{margin:0 0 16px}
.vb-foot-note{margin-top:30px;font-size:13px;color:var(--ht-cocoa);opacity:.8}
`
