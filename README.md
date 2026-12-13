# Vavou Coiffure · Démo cliquable de réservation

Démo en ligne d'une application de réservation pour un salon de coiffure : le client réserve en quelques clics, la gérante suit les rendez-vous dans son espace privé.

**👉 Démo en ligne : https://vavou-reservations-demo.vercel.app/**

> ⚠️ **Démo front-end uniquement.** Aucun serveur, aucune base de données, aucun e-mail : tout est simulé dans le navigateur avec des données fictives (clients « Camille Exemple », « Léa Démo »…). Rien ne sort de votre appareil.

![Accueil](captures/accueil.png)
![Confirmation de réservation](captures/confirmation.png)

## Ce que vous pouvez essayer

- **Réserver** (bouton « Réserver ») : choix de 1 ou 2 prestations (jamais deux du même type), du coiffeur ou « peu importe », d'un créneau (mardi → samedi, 9 h → 19 h, pas de 15 min, entre 24 h et 1 mois à l'avance), puis nom, téléphone et e-mail vérifiés. Les créneaux déjà pris ne sont jamais proposés.
- **Espace gérante** (bouton « Espace gérante ») : identifiants préremplis, cliquez sur « Se connecter ». Vous y voyez les rendez-vous à venir (ceux que vous venez de créer y apparaissent) et gérez l'équipe (ajouter ou retirer un coiffeur, qui apparaît ou disparaît aussitôt sur la page de réservation).
- Le bouton **Réinitialiser** du bandeau remet la démo à zéro.

## Comment ça marche

Le projet complet (V2) enregistrait les réservations dans Airtable via des scénarios Make, avec e-mails Gmail. Pour cette démo, ces appels sont remplacés par un faux serveur local, `src/demo.ts` :

- les rendez-vous fictifs sont générés à chaque visite, sur les 3 prochaines semaines ;
- vos actions sont gardées dans le `localStorage` de votre navigateur ;
- la page publique ne reçoit jamais les noms des clients, seulement les créneaux occupés ; la gérante voit le détail après connexion simulée.

Le reste du code (règles de réservation, calendrier, accessibilité) est celui du vrai projet.

## Technique

React 18, TypeScript, GSAP, build avec esbuild en un seul fichier HTML statique (`public/index.html`). Les polices viennent de Google Fonts.

```bash
npm install
python3 build.py        # produit public/index.html
```

Pour publier : déposer le dossier `public/` sur Vercel, Netlify ou GitHub Pages (aucune configuration requise).

## Contenu

- `src/` : sources (`core.ts` règles de réservation, `booking.tsx` parcours client, `gerante.tsx` espace gérante, `demo.ts` faux serveur, `landing.tsx` page d'accueil)
- `template.html` : gabarit HTML (styles de base)
- `public/index.html` : démo construite, prête à publier

Les photos et visuels sont des images générées ; les noms, téléphones et e-mails sont inventés.
