/* V2 · Espace privé de la gérante.
   La page ne vérifie rien elle-même : elle envoie l'e-mail et le mot de passe au scénario Make « Écrire »,
   qui compare l'empreinte dans Airtable et renvoie un jeton de session (valable 8 h).
   Le jeton est gardé le temps de l'onglet (sessionStorage) et renvoyé à Make à chaque demande. */
import * as React from "react"
import { fetchDemo } from "./demo"
import { WEBHOOK_ECRIRE, chargerRdvGerante, POLES, idCoiffeur, type Reservation, type Coiffeur, type PoleId } from "./core"
import { ListeRdv, Avatar, titrePage } from "./booking"

const CLE = "vavou-gerante"
type Session = { jeton: string; email: string }

export function lireSession(): Session | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(CLE) || "null")
    return s && typeof s.jeton === "string" && s.jeton ? s : null
  } catch { return null }
}
function ecrireSession(s: Session | null) {
  try { s ? sessionStorage.setItem(CLE, JSON.stringify(s)) : sessionStorage.removeItem(CLE) } catch { /* navigation privée stricte */ }
}

type Reponse = { ok: boolean; statut: number; json: Record<string, unknown> | null }
async function envoyer(corps: Record<string, string>): Promise<Reponse> {
  try {
    const rep = await fetchDemo(WEBHOOK_ECRIRE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) })
    const txt = await rep.text()
    let json: Record<string, unknown> | null = null
    try { json = JSON.parse(txt) } catch { json = null }
    return { ok: !!json && (json.ok === true || json.ok === "true"), statut: rep.status, json }
  } catch {
    return { ok: false, statut: 0, json: null }
  }
}

const EMAIL_OK = /^[^"'\\\s]+@[^"'\\\s]+\.[^"'\\\s]+$/

export function EspaceGerante() {
  const [session, setSession] = React.useState<Session | null>(() => lireSession())
  const [motif, setMotif] = React.useState("")
  const connecter = (s: Session) => { ecrireSession(s); setMotif(""); setSession(s) }
  const deconnecter = (m = "") => { ecrireSession(null); setMotif(m); setSession(null) }
  return (
    <div className="vb-page vb-blush">
      <div className="vb-wrap">
        {session ? <Tableau session={session} onSortie={deconnecter} /> : <Connexion onEntree={connecter} motif={motif} />}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- connexion / inscription */

function Connexion({ onEntree, motif }: { onEntree: (s: Session) => void; motif: string }) {
  React.useEffect(() => titrePage("Connexion à l'espace gérante"), [])
  const [mode, setMode] = React.useState<"connexion" | "inscription">("connexion")
  const [email, setEmail] = React.useState("gerante@exemple.fr")
  const [mdp, setMdp] = React.useState("demo1234")
  const [mdp2, setMdp2] = React.useState("")
  const [voir, setVoir] = React.useState(false)
  const [erreur, setErreur] = React.useState("")
  const [info, setInfo] = React.useState(motif)
  const [envoi, setEnvoi] = React.useState(false)
  const insc = mode === "inscription"

  const basculer = () => { setMode(insc ? "connexion" : "inscription"); setErreur(""); setInfo(""); setMdp(""); setMdp2("") }

  const valider = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setErreur(""); setInfo("")
    const e = email.trim().toLowerCase()
    if (!EMAIL_OK.test(e)) return setErreur("Cet e-mail ne semble pas complet.")
    if (mdp.length < 8) return setErreur("Le mot de passe doit faire au moins 8 caractères.")
    if (insc && mdp !== mdp2) return setErreur("Les deux mots de passe ne sont pas identiques.")
    setEnvoi(true)
    if (insc) {
      const r = await envoyer({ action: "inscription", email: e, motDePasse: mdp })
      if (!r.ok) {
        setEnvoi(false)
        if (r.statut === 409) { setMode("connexion"); setMdp2(""); return setErreur("Le compte gérante existe déjà. Connectez-vous avec son mot de passe.") }
        return setErreur(r.statut === 0 ? "Impossible de joindre le salon. Vérifiez la connexion internet." : "La création du compte a échoué. Réessayez dans un instant.")
      }
    }
    const r = await envoyer({ action: "connexion", email: e, motDePasse: mdp })
    setEnvoi(false)
    const jeton = r.json && typeof r.json.jeton === "string" ? r.json.jeton : ""
    if (r.ok && jeton) { setMdp(""); setMdp2(""); return onEntree({ jeton, email: e }) }
    if (insc) { setMode("connexion"); setInfo("Compte créé. Connectez-vous pour entrer.") }
    setErreur(r.statut === 0 ? "Impossible de joindre le salon. Vérifiez la connexion internet." : "E-mail ou mot de passe incorrect.")
  }

  return (
    <div className="vg-box">
      <p className="ht-label">Côté salon · accès réservé</p>
      <h1 className="vb-h vg-h">{insc ? <>Créer le compte<br />gérante</> : <>Espace<br />gérante</>}</h1>
      <p className="vg-sous">{insc ? "Une seule fois : ce compte sera le seul autorisé à entrer." : "Les rendez-vous et l'équipe du salon, rien que pour vous."}</p>
      <p className="vg-ok" role="note">Démo : identifiants préremplis, cliquez simplement sur « Se connecter ». Tout e-mail et mot de passe de 8 caractères fonctionne.</p>
      <form className="vb-form vb-paper vg-form" noValidate onSubmit={valider}>
        <div className="vb-field">
          <label htmlFor="g-email">E-mail</label>
          <input id="g-email" type="email" inputMode="email" autoComplete="username" className="ht-input" maxLength={120}
            value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="vb-field">
          <label htmlFor="g-mdp">Mot de passe {insc ? <small>(8 caractères minimum)</small> : null}</label>
          <div className="vg-mdp">
            <input id="g-mdp" type={voir ? "text" : "password"} autoComplete={insc ? "new-password" : "current-password"} className="ht-input" maxLength={100}
              value={mdp} onChange={(e) => setMdp(e.target.value)} required />
            <button type="button" className="vg-oeil" onClick={() => setVoir(!voir)} aria-pressed={voir}>{voir ? "Masquer" : "Afficher"}</button>
          </div>
        </div>
        {insc ? (
          <div className="vb-field">
            <label htmlFor="g-mdp2">Mot de passe, encore une fois</label>
            <input id="g-mdp2" type={voir ? "text" : "password"} autoComplete="new-password" className="ht-input" maxLength={100}
              value={mdp2} onChange={(e) => setMdp2(e.target.value)} required />
          </div>
        ) : null}
        {erreur ? <p className="vb-err" role="alert"><span aria-hidden="true">✗</span> {erreur}</p> : null}
        {info && !erreur ? <p className="vg-ok" role="status">{info}</p> : null}
        <button type="submit" className="ht-btn vb-btn-ink vg-go" disabled={envoi}>
          {envoi ? "Un instant…" : insc ? "Créer le compte" : "Se connecter"}
        </button>
        <button type="button" className="vg-lien" onClick={basculer}>
          {insc ? "J'ai déjà un compte : me connecter" : "Première fois ? Créer le compte gérante"}
        </button>
      </form>
    </div>
  )
}

/* ---------------------------------------------------------------- une fois connectée */

function Tableau({ session, onSortie }: { session: Session; onSortie: (motif?: string) => void }) {
  React.useEffect(() => titrePage("Espace gérante"), [])
  const [sortie, setSortie] = React.useState(false)
  const [resas, setResas] = React.useState<Reservation[]>([])
  const [etat, setEtat] = React.useState<"chargement" | "ok" | "erreur">("chargement")
  const [recharge, setRecharge] = React.useState(false)
  const [equipe, setEquipe] = React.useState<Coiffeur[] | null>(null)
  const lire = React.useCallback(async () => {
    setRecharge(true)
    const r = await chargerRdvGerante(session.jeton)
    setRecharge(false)
    if (r.etat === "expire") return onSortie("Votre session est terminée. Reconnectez-vous pour continuer.")
    if (r.etat === "ok") { setResas(r.resas); setEquipe(r.coiffeurs); setEtat("ok") } else setEtat("erreur")
  }, [session.jeton])
  React.useEffect(() => { lire() }, [lire])
  const quitter = async () => {
    setSortie(true)
    await envoyer({ action: "deconnexion", jeton: session.jeton }) // même si Make ne répond pas, on ferme côté page
    onSortie()
  }
  return (
    <>
      <div className="vb-resa-head vg-head">
        <div>
          <p className="ht-label">Espace gérante</p>
          <h1 className="vb-h">Bonjour Eva&nbsp;!</h1>
          <p className="vg-sous">Connectée avec {session.email}</p>
        </div>
        <button type="button" className="ht-btn ht-btn-ghost" onClick={quitter} disabled={sortie}>
          {sortie ? "Déconnexion…" : "Se déconnecter"}
        </button>
      </div>
      <section className="vg-sec" aria-labelledby="vg-rdv">
        <div className="vg-sec-h">
          <h2 id="vg-rdv" className="vg-h2">Rendez-vous à venir {etat === "ok" ? <span className="vb-count">{resas.length}</span> : null}</h2>
          <button type="button" className="vb-link" onClick={lire} disabled={recharge}>{recharge ? "Lecture…" : "Actualiser"}</button>
        </div>
        <p className="vg-note">Tous les coiffeurs, à partir d&rsquo;aujourd&rsquo;hui · heure de Paris</p>
        <ListeRdv resas={resas} etat={etat} recharge={recharge} relire={lire} />
      </section>
      <MesCoiffeurs equipe={equipe} etat={etat} jeton={session.jeton} relire={lire} onExpire={() => onSortie("Votre session est terminée. Reconnectez-vous pour continuer.")} />
    </>
  )
}

/* ---------------------------------------------------------------- mes coiffeurs (EF-40, EF-41) */

function MesCoiffeurs({ equipe, etat, jeton, relire, onExpire }: { equipe: Coiffeur[] | null; etat: string; jeton: string; relire: () => Promise<void>; onExpire: () => void }) {
  const [prenom, setPrenom] = React.useState("")
  const [pole, setPole] = React.useState<PoleId | "">("")
  const [erreur, setErreur] = React.useState("")
  const [info, setInfo] = React.useState("")
  const [envoi, setEnvoi] = React.useState("")
  const [confirme, setConfirme] = React.useState("")
  const actifs = (equipe || []).filter((c) => c.actif)
  const retires = (equipe || []).filter((c) => !c.actif)

  const reponse = async (r: Reponse, ok: string) => {
    if (r.ok) { setInfo(ok); await relire(); return true }
    if (r.statut === 0) setErreur("Impossible de joindre le salon. Vérifiez la connexion internet.")
    else if (!r.json) onExpire() // Make n'a rien renvoyé : jeton refusé
    else setErreur("L'opération n'a pas abouti. Réessayez dans un instant.")
    return false
  }
  const ajouter = async (ev: React.FormEvent) => {
    ev.preventDefault(); setErreur(""); setInfo("")
    const nom = prenom.trim().replace(/\s+/g, " ")
    if (nom.length < 2 || !/^[\p{L}][\p{L} '-]*$/u.test(nom)) return setErreur("Indiquez un prénom (lettres, espaces, tirets ou apostrophes).")
    if (!pole) return setErreur("Choisissez le pôle du coiffeur.")
    if (actifs.some((c) => c.id === idCoiffeur(nom))) return setErreur(nom + " fait déjà partie de l'équipe.")
    setEnvoi("ajout")
    const ok = await reponse(await envoyer({ action: "ajouter_coiffeur", jeton, prenom: nom, pole: POLES[pole] }), nom + " a rejoint l'équipe. Il ou elle est proposé(e) sur la page de réservation.")
    setEnvoi("")
    if (ok) { setPrenom(""); setPole("") }
  }
  const retirer = async (c: Coiffeur) => {
    setErreur(""); setInfo(""); setConfirme("")
    if (!c.airtableId) return setErreur("Impossible de retirer " + c.nom + " : identifiant Airtable manquant. Vérifiez le scénario « Lire ».")
    setEnvoi(c.id)
    await reponse(await envoyer({ action: "retirer_coiffeur", jeton, coiffeurId: c.airtableId }), c.nom + " est retiré(e) : il ou elle n'est plus proposé(e) à la réservation.")
    setEnvoi("")
  }

  return (
    <section className="vg-sec" aria-labelledby="vg-coif">
      <div className="vg-sec-h">
        <h2 id="vg-coif" className="vg-h2">Mes coiffeurs {equipe ? <span className="vb-count">{actifs.length}</span> : null}</h2>
      </div>
      <p className="vg-note">Un coiffeur retiré n&rsquo;est plus proposé à la réservation. Sa fiche et ses rendez-vous passés restent dans la base.</p>
      {!equipe ? (
        <div className="vb-empty vb-paper"><p>{etat === "chargement" ? "Lecture de l'équipe…" : "La liste des coiffeurs n'est pas encore disponible. Vérifiez le scénario « Vavou · Lire »."}</p></div>
      ) : (
        <div className="vg-coifs">
          <ul className="vg-liste vb-paper">
            {actifs.map((c) => (
              <li key={c.id}>
                <Avatar c={c} />
                <span><b>{c.nom}</b><small>{POLES[c.pole]}</small></span>
                {confirme === c.id ? (
                  <span className="vg-conf">
                    <button type="button" className="vg-btn-ko" onClick={() => retirer(c)} disabled={!!envoi}>Oui, retirer</button>
                    <button type="button" className="vg-lien" onClick={() => setConfirme("")}>Annuler</button>
                  </span>
                ) : (
                  <button type="button" className="vg-lien" onClick={() => { setConfirme(c.id); setInfo(""); setErreur("") }} disabled={!!envoi}>
                    {envoi === c.id ? "Retrait…" : "Retirer"}
                  </button>
                )}
              </li>
            ))}
            {retires.length ? <li className="vg-retires">Retirés : {retires.map((c) => c.nom).join(", ")}</li> : null}
          </ul>
          <form className="vb-form vb-paper vg-ajout" noValidate onSubmit={ajouter}>
            <p className="ht-label">Ajouter un coiffeur</p>
            <div className="vb-field">
              <label htmlFor="c-prenom">Prénom</label>
              <input id="c-prenom" className="ht-input" maxLength={40} value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="off" />
            </div>
            <div className="vb-field">
              <label htmlFor="c-pole">Pôle</label>
              <select id="c-pole" className="ht-input" value={pole} onChange={(e) => setPole(e.target.value as PoleId | "")}>
                <option value="">Choisir…</option>
                {(Object.keys(POLES) as PoleId[]).map((k) => <option key={k} value={k}>{POLES[k]}</option>)}
              </select>
            </div>
            <button type="submit" className="ht-btn vb-btn-ink vg-go" disabled={!!envoi}>{envoi === "ajout" ? "Ajout…" : "Ajouter"}</button>
          </form>
        </div>
      )}
      {erreur ? <p className="vb-err" role="alert"><span aria-hidden="true">✗</span> {erreur}</p> : null}
      {info && !erreur ? <p className="vg-ok" role="status">{info}</p> : null}
    </section>
  )
}

export const VG_CSS = `
.vg-box{max-width:520px;margin:0 auto}
.vg-h{margin:4px 0 8px}
.vg-sous{margin:0 0 22px;color:var(--ht-cocoa);opacity:.8}
.vg-form{rotate:-.4deg}
.vg-mdp{position:relative}
.vg-mdp .ht-input{padding-right:96px}
.vg-oeil{position:absolute;right:8px;top:50%;translate:0 -50%;border:0;background:none;color:var(--ht-cocoa);font-weight:700;font-size:13px;text-decoration:underline;padding:8px}
.vg-go{width:100%;justify-content:center}
.vg-go[disabled]{opacity:.6;cursor:wait}
.vg-lien{border:0;background:none;color:var(--ht-cocoa);text-decoration:underline;font-weight:600;padding:6px;justify-self:center}
.vg-ok{margin:0;font-weight:700;color:#2F6B3A}
.vg-head{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end;justify-content:space-between;margin-bottom:26px}
.vg-sec{margin-bottom:34px}
.vg-sec-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:10px}
.vg-h2{margin:0;font-weight:800;font-stretch:75%;text-transform:uppercase;font-size:34px;line-height:1;color:var(--ht-cocoa)}
.vg-note{margin:4px 0 16px;font-size:14px;color:var(--ht-cocoa);opacity:.75}
.vg-coifs{display:grid;gap:24px}
@media (min-width:880px){.vg-coifs{grid-template-columns:1.3fr 1fr;align-items:start}}
.vg-liste{list-style:none;margin:0;padding:8px 18px;color:var(--ht-cocoa)}
.vg-liste li{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1.5px dashed rgba(46,43,40,.2)}
.vg-liste li:last-child{border-bottom:0}
.vg-liste li>span:first-of-type{flex:1;display:grid}
.vg-liste small{opacity:.7;font-size:13px}
.vg-liste .vb-av{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;color:#fff;font-style:normal;font-weight:800;flex:none}
.vg-retires{font-size:13px;opacity:.7}
.vg-conf{display:flex;gap:6px;align-items:center}
.vg-btn-ko{border:2px solid #B3261E;background:#FFF4F2;color:#B3261E;border-radius:999px;padding:6px 12px;font-weight:700;font-size:13px}
.vg-ajout select.ht-input{width:100%;height:54px;appearance:auto}
.vg-bloc .vb-empty-h{font-size:30px}
@media (max-width:420px){.vb-links{gap:3px}.vb-links a{padding:6px 8px;letter-spacing:.02em;font-size:14px}}
`
