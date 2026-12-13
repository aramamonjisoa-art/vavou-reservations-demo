/* DÉMO · faux serveur dans le navigateur.
   Remplace les deux webhooks (Écrire / Lire) du vrai projet. Aucune requête réseau, aucune clé :
   les rendez-vous fictifs sont générés à chaque visite et les actions de la visiteuse sont gardées
   dans localStorage (bouton « Réinitialiser » dans le bandeau). */
import { PRESTATIONS } from "./core"

const CLE = "vavou-demo-v1"
type Ligne = Record<string, unknown>
type Etat = { resas: Ligne[]; equipe: Ligne[]; jetons: string[] }

const POLE = { coupe: "Coupe & Brushing", couleur: "Couleur & Technique", barbier: "Barbier" }
const EQUIPE0: Ligne[] = [
  { "Prénom": "Tinah", "Pôle": POLE.coupe, Actif: true, ID: "demo-1" },
  { "Prénom": "Hugo", "Pôle": POLE.coupe, Actif: true, ID: "demo-2" },
  { "Prénom": "Paul", "Pôle": POLE.couleur, Actif: true, ID: "demo-3" },
  { "Prénom": "Amel", "Pôle": POLE.couleur, Actif: true, ID: "demo-4" },
  { "Prénom": "Bruno", "Pôle": POLE.barbier, Actif: true, ID: "demo-5" },
]
const CLIENTS = ["Camille Exemple", "Léa Démo", "Nina Fictive", "Sam Test", "Jade Imaginaire", "Louis Factice", "Inès Modèle", "Malo Essai", "Zoé Maquette", "Noé Prototype", "Rose Échantillon", "Yanis Démonstration"]

/* Heure de Paris -> instant UTC (ISO). */
function parisVersUtc(jour: string, hhmm: string) {
  const [y, m, d] = jour.split("-").map(Number), [h, mi] = hhmm.split(":").map(Number)
  for (const off of [1, 2]) {
    const t = new Date(Date.UTC(y, m - 1, d, h - off, mi))
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t)
    if (p === hhmm) return t.toISOString()
  }
  return new Date(Date.UTC(y, m - 1, d, h - 1, mi)).toISOString()
}
const hm = (n: number) => String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0")

function graine(): Ligne[] {
  let s = 20260101
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
  const out: Ligne[] = []
  const auj = new Date()
  let k = 0
  for (let i = 1; i <= 21; i++) {
    const dt = new Date(Date.UTC(auj.getFullYear(), auj.getMonth(), auj.getDate() + i))
    if (![2, 3, 4, 5, 6].includes(dt.getUTCDay())) continue
    const jour = dt.toISOString().slice(0, 10)
    for (const c of EQUIPE0) {
      const pole = Object.keys(POLE).find((p) => (POLE as Record<string, string>)[p] === c["Pôle"]) as string
      const prestas = PRESTATIONS.filter((p) => p.poles.includes(pole as never) && p.duree <= 90)
      let t = 9 * 60 + Math.floor(rnd() * 4) * 15
      while (t < 17 * 60) {
        if (rnd() < 0.12) {
          const p = prestas[Math.floor(rnd() * prestas.length)]
          if (t + p.duree <= 19 * 60) {
            out.push({
              "N° réservation": "D-" + String(++k).padStart(3, "0"), Client: CLIENTS[Math.floor(rnd() * CLIENTS.length)],
              "Téléphone": "06 00 00 " + String(10 + Math.floor(rnd() * 89)).padStart(2, "0") + " " + String(10 + Math.floor(rnd() * 89)).padStart(2, "0"),
              Email: "client" + k + "@exemple.fr", Prestation: p.nom, Coiffeur: c["Prénom"], "Choix du coiffeur": rnd() < 0.5 ? "Choisi" : "Peu importe",
              "Date et heure": parisVersUtc(jour, hm(t)), "Durée (min)": p.duree, "Créée le": new Date(auj.getTime() - Math.floor(rnd() * 5) * 86400000).toISOString(),
            })
          }
          t += p.duree
        }
        t += 15 * (1 + Math.floor(rnd() * 6))
      }
    }
  }
  return out
}

function charger(): Etat {
  try {
    const e = JSON.parse(localStorage.getItem(CLE) || "null")
    if (e && Array.isArray(e.resas) && Array.isArray(e.equipe)) return e
  } catch { /* stockage indisponible */ }
  const e: Etat = { resas: graine(), equipe: EQUIPE0, jetons: [] }
  garder(e)
  return e
}
function garder(e: Etat) { try { localStorage.setItem(CLE, JSON.stringify(e)) } catch { /* navigation privée */ } }
export function reinitialiser() { try { localStorage.removeItem(CLE); sessionStorage.removeItem("vavou-gerante") } catch { /* rien */ } location.reload() }

const rep = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } })
const attente = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 250)) // petit délai, comme un vrai réseau

/* Même forme que fetch(), pour que le reste de l'application n'ait rien à changer. */
export async function fetchDemo(url: string, init?: { method?: string; body?: string; cache?: string; headers?: Record<string, string> }): Promise<Response> {
  const e = charger(), post = (init?.method || "GET") === "POST"
  const corps = post && init?.body ? JSON.parse(init.body) : {}
  if (url === "demo://lire") {
    const equipePublic = e.equipe.filter((c) => c.Actif)
    if (post) {
      if (!corps.jeton || !e.jetons.includes(corps.jeton)) return attente(rep({ ok: false }, 401))
      return attente(rep({ ok: true, coiffeurs: e.equipe, reservations: e.resas }))
    }
    // lecture publique : seulement de quoi calculer les créneaux, pas de données clients
    const bloc = e.resas.map((r) => ({ "N° réservation": r["N° réservation"], Prestation: r.Prestation, Coiffeur: r.Coiffeur, "Date et heure": r["Date et heure"], "Durée (min)": r["Durée (min)"], "Choix du coiffeur": r["Choix du coiffeur"], Client: "" }))
    return attente(rep({ coiffeurs: equipePublic, reservations: bloc }))
  }
  // demo://ecrire
  if (corps.action === "inscription") return attente(rep({ ok: true }))
  if (corps.action === "connexion") {
    const j = "demo-" + Math.random().toString(36).slice(2)
    e.jetons.push(j); garder(e)
    return attente(rep({ ok: true, jeton: j }))
  }
  if (corps.action === "deconnexion") { e.jetons = e.jetons.filter((j) => j !== corps.jeton); garder(e); return rep({ ok: true }) }
  if (corps.action === "ajouter_coiffeur") {
    e.equipe.push({ "Prénom": corps.prenom, "Pôle": corps.pole, Actif: true, ID: "demo-" + Date.now() }); garder(e)
    return attente(rep({ ok: true }))
  }
  if (corps.action === "retirer_coiffeur") {
    e.equipe = e.equipe.map((c) => (c.ID === corps.coiffeurId ? { ...c, Actif: false } : c)); garder(e)
    return attente(rep({ ok: true }))
  }
  if (corps.numero) { // nouvelle réservation (1 ou 2 prestations)
    for (const n of [1, 2]) {
      if (!corps["prestation" + n]) continue
      e.resas.push({
        "N° réservation": corps.numero, Client: corps.client, "Téléphone": corps.telephone, Email: corps.email,
        Prestation: corps["prestation" + n], Coiffeur: corps["coiffeur" + n], "Choix du coiffeur": corps["choix" + n],
        "Date et heure": parisVersUtc(String(corps["dateHeure" + n]).slice(0, 10), String(corps["dateHeure" + n]).slice(11, 16)),
        "Durée (min)": corps["duree" + n], "Créée le": new Date().toISOString(),
      })
    }
    garder(e)
    return attente(rep({ ok: true }))
  }
  return rep({ ok: false }, 400)
}
