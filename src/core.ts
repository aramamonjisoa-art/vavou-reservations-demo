import { fetchDemo } from "./demo"
/* Vavou Coiffure · logique de réservation V1 (cahier des charges, sections 3, 4.2, 5.2, 6 et 7).
   Les réservations sont enregistrées dans Airtable via Make : « Vavou · Écrire » (POST) et « Vavou · Lire » (GET).
   La page ne connaît que les deux adresses de webhook ; la clé Airtable et Gmail restent dans Make. */

/* ---------- DÉMO : adresses factices, gérées par demo.ts (aucun appel réseau) ---------- */
export const WEBHOOK_ECRIRE = "demo://ecrire"
export const WEBHOOK_LIRE = "demo://lire"


export type PoleId = "coupe" | "couleur" | "barbier"
export type Coiffeur = { id: string; nom: string; pole: PoleId; couleur: string; actif: boolean; airtableId?: string; photo?: string }
export type Prestation = {
  id: string; nom: string; duree: number; prix: number
  poles: PoleId[]; types: string[]; premium: boolean
}
export type Item = { presta: string; coiffeur: string; choix: "peu importe" | "choisi"; debut: string; fin: string }
export type Reservation = { id: string; date: string; items: Item[]; nom: string; tel: string; email: string; creeLe: string }
export type Choix = { presta: string; coiffeur: string } // coiffeur = id ou "any"

export const POLES: Record<PoleId, string> = { coupe: "Coupe & Brushing", couleur: "Couleur & Technique", barbier: "Barbier" }
export const POLE_COURT: Record<PoleId, string> = { coupe: "Coupe", couleur: "Couleur", barbier: "Barbier" }

/* V2 : la liste vient d'Airtable (table Coiffeurs, via « Vavou · Lire »). Ces 5 prénoms ne servent que
   tant que Make n'a pas répondu. Le tableau est modifié sur place, pour que tout le reste de la page suive. */
const TEINTES: Record<string, string> = { tinah: "#EE6F51", hugo: "#D9825F", paul: "#8FA88A", amel: "#5E7859", bruno: "#2E2B28" }
const PALETTE = ["#C9604A", "#7C9A76", "#B07A4F", "#4F6B4B", "#A8432B", "#6E8B8F", "#8A5A44"]
export const COIFFEURS: Coiffeur[] = [
  { id: "tinah", nom: "Tinah", pole: "coupe", couleur: TEINTES.tinah, actif: true },
  { id: "hugo", nom: "Hugo", pole: "coupe", couleur: TEINTES.hugo, actif: true },
  { id: "paul", nom: "Paul", pole: "couleur", couleur: TEINTES.paul, actif: true },
  { id: "amel", nom: "Amel", pole: "couleur", couleur: TEINTES.amel, actif: true },
  { id: "bruno", nom: "Bruno", pole: "barbier", couleur: TEINTES.bruno, actif: true },
]
export const idCoiffeur = (nom: string) => nom.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x"
export const poleDe = (nom: string): PoleId | null => (Object.keys(POLES) as PoleId[]).find((k) => POLES[k].toLowerCase() === nom.trim().toLowerCase()) || null
function teinte(id: string) {
  if (TEINTES[id]) return TEINTES[id]
  let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}
/* Remplace la liste par celle d'Airtable. Lignes attendues : { Prénom, Pôle, Actif?, ID? }. */
/* Champ « Photo » d'Airtable (pièce jointe) : on prend la grande vignette de la 1re image, sinon l'original. */
function urlPhoto(v: unknown): string | undefined {
  let x: unknown = v
  if (typeof x === "string") { const t = x.trim(); if (/^https:\/\//.test(t)) return t; try { x = JSON.parse(t) } catch { return undefined } }
  const p = Array.isArray(x) ? x[0] : x
  if (!p || typeof p !== "object") return undefined
  const o = p as { url?: unknown; thumbnails?: { large?: { url?: unknown } } }
  const u = o.thumbnails?.large?.url ?? o.url
  return typeof u === "string" && /^https:\/\//.test(u) ? u : undefined
}

export function majCoiffeurs(lignes: Record<string, unknown>[], toutes = false) {
  const neufs: Coiffeur[] = []
  for (const l of lignes) {
    const nom = texte(l["Prénom"]), pole = poleDe(texte(l["Pôle"]))
    if (!nom || !pole) continue
    const id = idCoiffeur(nom)
    if (neufs.some((c) => c.id === id)) continue
    const a = l["Actif"]
    neufs.push({ id, nom, pole, couleur: teinte(id), actif: toutes ? a === true || a === "true" || a === 1 : true, airtableId: texte(l["ID"]) || texte(l["id"]) || undefined, photo: urlPhoto(l["Photo"]) })
  }
  if (!neufs.length) return
  COIFFEURS.splice(0, COIFFEURS.length, ...neufs)
}
/* Un nom inconnu (coiffeur retiré absent de la liste publique) : on le garde, inactif, pour l'affichage. */
function coiffeurParNom(nom: string) {
  const id = idCoiffeur(nom)
  let c = COIFFEURS.find((x) => x.id === id)
  if (!c && nom) { c = { id, nom, pole: "coupe", couleur: teinte(id), actif: false }; COIFFEURS.push(c) }
  return c
}

// Deux prestations d'un même type sont interdites (EF-03). « Coupe + barbe » compte comme une coupe et une barbe.
export const PRESTATIONS: Prestation[] = [
  { id: "coupe-femme", nom: "Coupe femme", duree: 45, prix: 42, poles: ["coupe"], types: ["coupe"], premium: false },
  { id: "coupe-homme", nom: "Coupe homme", duree: 30, prix: 28, poles: ["coupe", "barbier"], types: ["coupe"], premium: false },
  { id: "brushing", nom: "Brushing", duree: 30, prix: 25, poles: ["coupe"], types: ["brushing"], premium: false },
  { id: "couleur-racine", nom: "Couleur racine", duree: 75, prix: 55, poles: ["couleur"], types: ["couleur"], premium: true },
  { id: "balayage", nom: "Balayage", duree: 150, prix: 95, poles: ["couleur"], types: ["couleur"], premium: true },
  { id: "coupe-barbe", nom: "Coupe barbe", duree: 20, prix: 18, poles: ["barbier"], types: ["barbe"], premium: false },
  { id: "coupe-plus-barbe", nom: "Coupe + barbe", duree: 45, prix: 40, poles: ["barbier"], types: ["coupe", "barbe"], premium: false },
]

export const OUVERTURE = 9 * 60, DERNIER_DEBUT = 19 * 60, FIN_MAX = 19 * 60 + 30, FIN_MAX_PREMIUM = 19 * 60, PAS = 15
export const JOURS_OUVERTS = [2, 3, 4, 5, 6] // mardi → samedi

export const P = (id: string) => PRESTATIONS.find((p) => p.id === id) as Prestation
export const C = (id: string) => (COIFFEURS.find((c) => c.id === id) || { id, nom: id, pole: "coupe", couleur: "#999", actif: false }) as Coiffeur
export const taux = (p: Prestation) => (p.premium ? 0.4 : 0.1)
export const acompte = (p: Prestation) => Math.round(p.prix * taux(p) * 100) / 100
export const coiffeursPour = (p: Prestation) => COIFFEURS.filter((c) => c.actif && p.poles.includes(c.pole))
export const polesTxt = (p: Prestation) => p.poles.map((k) => POLES[k]).join(" ou ")

/* ---------- formats ---------- */
export const euro = (n: number) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + "\u00a0€"
export const dureeTxt = (m: number) => (m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + String(m % 60).padStart(2, "0") : ""))
export const hhmm = (m: number) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0")
export const hTxt = (m: number) => Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0")
export const toMin = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + m }
export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
export const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"]
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export function parseDate(s: string) { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)) }
export const dateKey = (d: Date) => d.toISOString().slice(0, 10)
export function dateLong(s: string) { const d = parseDate(s); return JOURS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MOIS[d.getUTCMonth()] }
export function dateCourte(s: string) { const d = parseDate(s); return JOURS[d.getUTCDay()].slice(0, 3) + " " + d.getUTCDate() }
export function dateFr(s: string) { const [y, m, d] = s.split("-"); return d + "/" + m + "/" + y }

/* Heure de Paris, quel que soit le fuseau de l'appareil. Les heures « murales » sont stockées en UTC fictif. */
export function maintenantParis() { return enParis(new Date()) }
export function enParis(d: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  )
  return new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second))
}
export function bornes() {
  const now = maintenantParis()
  const min = new Date(now.getTime() + 24 * 3600 * 1000) // au plus tard 24 h avant (RG-02)
  const max = new Date(now)
  max.setUTCMonth(max.getUTCMonth() + 1) // au plus tôt 1 mois avant
  return { now, min, max }
}

/* ---------- réservations lues dans Airtable (via « Vavou · Lire ») ---------- */
let cache: Reservation[] = []
let etat: "chargement" | "ok" | "erreur" = "chargement"
const abonnes = new Set<() => void>()
export const abonner = (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f) } }
const prevenir = () => abonnes.forEach((f) => f())
export const reservations = () => cache
export const etatChargement = () => etat

const PAR_NOM_P: Record<string, string> = Object.fromEntries(PRESTATIONS.map((p) => [p.nom.toLowerCase(), p.id]))
const texte = (v: unknown): string => (v == null ? "" : typeof v === "object" ? String((v as { name?: string }).name ?? "") : String(v)).trim()

/* Make renvoie la liste emballée de différentes façons : on cherche le premier tableau de lignes. */
function lignesDe(json: unknown): Record<string, unknown>[] {
  const estLigne = (o: unknown) => !!o && typeof o === "object" && !Array.isArray(o) && ("Date et heure" in (o as object) || "Client" in (o as object))
  const visite = (v: unknown, n: number): Record<string, unknown>[] | null => {
    if (n > 5) return null
    if (Array.isArray(v)) {
      if (v.some(estLigne)) return v.filter(estLigne) as Record<string, unknown>[]
      for (const x of v) { const r = visite(x, n + 1); if (r) return r }
    } else if (v && typeof v === "object") {
      for (const k of Object.keys(v)) { const r = visite((v as Record<string, unknown>)[k], n + 1); if (r) return r }
    } else if (typeof v === "string" && /^\s*[[{]/.test(v)) {
      try { return visite(JSON.parse(v), n + 1) } catch { return null }
    }
    return null
  }
  return visite(json, 0) || []
}

/* Les coiffeurs arrivent dans la même réponse que les réservations (clé « coiffeurs »). */
function coiffeursDe(json: unknown): Record<string, unknown>[] | null {
  const v = json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>)["coiffeurs"] : null
  const t = typeof v === "string" ? (() => { try { return JSON.parse(v) } catch { return null } })() : v
  return Array.isArray(t) ? (t.filter((o) => o && typeof o === "object" && "Prénom" in o) as Record<string, unknown>[]) : null
}

/* Une ligne Airtable = une prestation. Les lignes qui partagent un « N° réservation » forment une réservation. */
function versReservations(lignes: Record<string, unknown>[]): Reservation[] {
  const groupes = new Map<string, Reservation>()
  for (const l of lignes) {
    const presta = PAR_NOM_P[texte(l["Prestation"]).toLowerCase()]
    const coiffeur = coiffeurParNom(texte(l["Coiffeur"]))?.id
    const quand = texte(l["Date et heure"])
    if (!presta || !coiffeur || !quand || isNaN(Date.parse(quand))) continue // ligne incomplète : ignorée
    const p = enParis(new Date(quand)).toISOString() // Airtable renvoie l'heure universelle : on repasse à l'heure de Paris
    const date = p.slice(0, 10), debut = p.slice(11, 16)
    const duree = Number(l["Durée (min)"]) || P(presta).duree
    const creeIso = texte(l["Créée le"]) || texte(l["Created time"]) || texte(l["createdTime"])
    const creeLe = creeIso && !isNaN(Date.parse(creeIso)) ? enParis(new Date(creeIso)).toISOString().slice(0, 16) : ""
    const num = texte(l["N° réservation"]) || texte(l["ID"]) || texte(l["id"]) || date + debut + coiffeur
    const item: Item = { presta, coiffeur, choix: /peu/i.test(texte(l["Choix du coiffeur"])) ? "peu importe" : "choisi", debut, fin: hhmm(toMin(debut) + duree) }
    const g = groupes.get(num)
    if (g) { g.items.push(item); g.items.sort((a, b) => a.debut.localeCompare(b.debut)) }
    else groupes.set(num, { id: num, date, items: [item], nom: texte(l["Client"]), tel: texte(l["Téléphone"]), email: texte(l["Email"]), creeLe })
  }
  return [...groupes.values()]
}

export async function chargerReservations() {
  try {
    const rep = await fetchDemo(WEBHOOK_LIRE, { method: "GET", cache: "no-store" })
    if (!rep.ok) throw new Error("HTTP " + rep.status)
    const txt = await rep.text()
    let json: unknown = []
    try { json = JSON.parse(txt) } catch { json = [] } // table vide : Make peut répondre « Accepted »
    const cs = coiffeursDe(json)
    if (cs) majCoiffeurs(cs)
    cache = versReservations(lignesDe(json))
    etat = "ok"
  } catch {
    etat = "erreur"
  }
  prevenir()
  return etat
}

/* V2 · Liste complète des rendez-vous à venir, réservée à la gérante.
   Le jeton est envoyé à « Vavou · Lire », qui le vérifie dans Airtable avant de répondre.
   Jeton absent, faux ou expiré : Make ne renvoie rien d'utilisable, et la page considère la session terminée. */
export type LectureGerante = { etat: "ok"; resas: Reservation[]; coiffeurs: Coiffeur[] | null } | { etat: "expire" | "erreur" }
export async function chargerRdvGerante(jeton: string): Promise<LectureGerante> {
  try {
    const rep = await fetchDemo(WEBHOOK_LIRE, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jeton }) })
    const txt = await rep.text()
    let json: unknown = null
    try { json = JSON.parse(txt) } catch { json = null }
    const o = json as { ok?: unknown } | null
    if (!o || typeof o !== "object" || (o.ok !== true && o.ok !== "true")) return rep.ok || rep.status === 401 ? { etat: "expire" } : { etat: "erreur" }
    const cs = coiffeursDe(json)
    if (cs) majCoiffeurs(cs, true)
    return { etat: "ok", resas: versReservations(lignesDe(json)), coiffeurs: cs ? COIFFEURS.slice() : null }
  } catch {
    return { etat: "erreur" }
  }
}

/* ---------- créneaux déjà pris : uniquement les vraies réservations ---------- */
function occupation(cid: string, jour: string, resas: Reservation[]) {
  const occ: [number, number][] = []
  for (const r of resas) if (r.date === jour) for (const it of r.items) if (it.coiffeur === cid) occ.push([toMin(it.debut), toMin(it.fin)])
  return occ
}
const libre = (cid: string, jour: string, s: number, e: number, resas: Reservation[]) => occupation(cid, jour, resas).every(([a, b]) => e <= a || s >= b)

/* Les prestations s'enchaînent sans attente (RG-04). */
export function segments(choix: Choix[], t: number) {
  let cur = t
  return choix.map((c) => { const p = P(c.presta), s = cur, e = cur + p.duree; cur = e; return { c, p, s, e } })
}
function possibles(jour: string, t: number, choix: Choix[], resas: Reservation[]) {
  const res: { seg: ReturnType<typeof segments>[number]; libres: string[] }[] = []
  for (const g of segments(choix, t)) {
    if (g.e > (g.p.premium ? FIN_MAX_PREMIUM : FIN_MAX)) return null // RG-03
    const cands = g.c.coiffeur === "any" ? coiffeursPour(g.p).map((c) => c.id) : [g.c.coiffeur]
    const ok = cands.filter((id) => libre(id, jour, g.s, g.e, resas))
    if (!ok.length) return null // RG-06
    res.push({ seg: g, libres: ok })
  }
  return res
}
export function creneaux(jour: string, choix: Choix[], resas = reservations()) {
  const { min, max } = bornes(), base = parseDate(jour).getTime(), out: number[] = []
  for (let t = OUVERTURE; t <= DERNIER_DEBUT; t += PAS) {
    const instant = base + t * 60000
    if (instant < min.getTime() || instant > max.getTime()) continue // RG-02
    if (possibles(jour, t, choix, resas)) out.push(t)
  }
  return out
}
export function joursOuverts() {
  const { now, max } = bornes(), out: string[] = []
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  while (d <= max) { if (JOURS_OUVERTS.includes(d.getUTCDay())) out.push(dateKey(d)); d.setUTCDate(d.getUTCDate() + 1) }
  return out
}
export function prochainCreneau(choix: Choix[]) {
  const resas = reservations()
  for (const j of joursOuverts()) { const l = creneaux(j, choix, resas); if (l.length) return { jour: j, t: l[0] } }
  return null
}

/* « Peu importe » : premier coiffeur disponible ; si plusieurs le sont, à tour de rôle (EF-04). */
function attribuer(libres: string[], pool: string[]) {
  if (libres.length === 1) return libres[0]
  // Le dernier coiffeur attribué en « peu importe » dans ce pôle, d'après les réservations enregistrées
  let dernier = "", quand = ""
  for (const r of cache) for (const it of r.items)
    if (it.choix === "peu importe" && pool.includes(it.coiffeur) && r.creeLe >= quand) { dernier = it.coiffeur; quand = r.creeLe }
  const i = pool.indexOf(dernier)
  const ordre = pool.slice(i + 1).concat(pool.slice(0, i + 1))
  return ordre.find((id) => libres.includes(id)) || libres[0]
}

/* ---------- coordonnées (EF-07b) ---------- */
export type Champ = "nom" | "tel" | "email"
export function verifier(k: Champ, v: string) {
  v = v.trim()
  if (k === "nom") {
    if (!v) return "Indiquez votre nom pour que l'on sache qui accueillir."
    if ((v.match(/\p{L}/gu) || []).length < 2) return "Votre nom doit contenir au moins deux lettres."
    if (/[0-9@]/.test(v)) return "Votre nom ne doit contenir ni chiffre ni @."
  }
  if (k === "tel") {
    if (!v) return "Indiquez un numéro de téléphone pour que l'on puisse vous joindre."
    const n = v.replace(/[\s.\-()]/g, "")
    if (!/^(?:\+33|0033|0)[1-9]\d{8}$/.test(n) && !/^\+(?!33)\d{8,14}$/.test(n)) return "Ce numéro ne semble pas valide. Exemple : 06 12 34 56 78 ou +33 6 12 34 56 78."
  }
  if (k === "email") {
    if (!v) return "Indiquez votre e-mail."
    if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i.test(v)) return "Cette adresse e-mail ne semble pas valide. Exemple : prenom.nom@exemple.fr"
  }
  return ""
}
export function telFormat(v: string) {
  let n = v.replace(/[\s.\-()]/g, "")
  if (n.startsWith("0033")) n = "+33" + n.slice(4)
  if (/^0\d{9}$/.test(n)) return n.replace(/(\d{2})(?=\d)/g, "$1 ")
  if (/^\+33\d{9}$/.test(n)) return "+33 " + n.slice(3, 4) + " " + n.slice(4).replace(/(\d{2})(?=\d)/g, "$1 ")
  return n
}

/* ---------- enregistrement : envoi à « Vavou · Écrire » ---------- */
export type Resultat = { ok: true; r: Reservation } | { ok: false; raison: "pris" | "envoi" }

export async function enregistrer(jour: string, heure: number, choix: Choix[], f: Record<Champ, string>): Promise<Resultat> {
  await chargerReservations() // on relit la base juste avant : le créneau est-il toujours libre ?
  const pos = possibles(jour, heure, choix, cache)
  if (!pos) return { ok: false, raison: "pris" }
  const items: Item[] = pos.map(({ seg, libres }) => ({
    presta: seg.p.id,
    coiffeur: seg.c.coiffeur === "any" ? attribuer(libres, coiffeursPour(seg.p).map((c) => c.id)) : seg.c.coiffeur,
    choix: seg.c.coiffeur === "any" ? "peu importe" : "choisi",
    debut: hhmm(seg.s),
    fin: hhmm(seg.e),
  }))
  const r: Reservation = {
    id: "R-" + Date.now().toString(36).toUpperCase(),
    date: jour, items,
    nom: f.nom.trim(), tel: telFormat(f.tel.trim()), email: f.email.trim().toLowerCase(),
    creeLe: maintenantParis().toISOString().slice(0, 16),
  }
  const ligne = (it: Item | undefined) => it ? {
    prestation: P(it.presta).nom, duree: P(it.presta).duree, prix: P(it.presta).prix,
    coiffeur: C(it.coiffeur).nom, choix: it.choix === "peu importe" ? "Peu importe" : "Choisi",
    dateHeure: jour + "T" + it.debut + ":00",
  } : { prestation: "", duree: "", prix: "", coiffeur: "", choix: "", dateHeure: "" }
  const l1 = ligne(items[0]), l2 = ligne(items[1])
  const bout = (it: Item, i: number) =>
    P(it.presta).nom + " avec " + C(it.coiffeur).nom + (i ? " à " + it.debut : "") + " (" + P(it.presta).duree + " min, " + P(it.presta).prix + " €)"
  const corps = {
    numero: r.id,
    client: r.nom, telephone: r.tel, email: r.email,
    prestation1: l1.prestation, duree1: l1.duree, prix1: l1.prix, coiffeur1: l1.coiffeur, choix1: l1.choix, dateHeure1: l1.dateHeure,
    prestation2: l2.prestation, duree2: l2.duree, prix2: l2.prix, coiffeur2: l2.coiffeur, choix2: l2.choix, dateHeure2: l2.dateHeure,
    nbPrestations: items.length,
    prestations: items.map((it) => P(it.presta).nom).join(" + "),
    recap: items.map(bout).join(", puis votre "),
    dateTexte: dateFr(jour), heureTexte: items[0].debut,
    prixTotal: items.reduce((a, it) => a + P(it.presta).prix, 0),
    dureeTotale: items.reduce((a, it) => a + P(it.presta).duree, 0),
  }
  try {
    const rep = await fetchDemo(WEBHOOK_ECRIRE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) })
    const txt = await rep.text()
    let j: { ok?: unknown } | null = null
    try { j = JSON.parse(txt) } catch { j = null }
    if (!rep.ok || !j || (j.ok !== true && j.ok !== "true")) return { ok: false, raison: "envoi" }
  } catch {
    return { ok: false, raison: "envoi" }
  }
  cache = [...cache, r]
  prevenir()
  return { ok: true, r }
}
