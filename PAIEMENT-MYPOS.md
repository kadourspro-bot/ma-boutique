# Paiement myPOS : comment ça marche et comment le tester

## Le principe
1. Sur `/commande`, le navigateur envoie seulement les articles (slug + quantité), la livraison choisie et les coordonnées à `/api/commande`.
2. Le serveur recalcule tous les prix depuis `src/config/products.ts` et `src/config/site.ts`, enregistre la commande « en attente » dans `.data/orders.json`, signe la demande de paiement puis renvoie le client vers la page de paiement myPOS.
3. Après le paiement, myPOS appelle `/api/mypos/notification`. Le serveur vérifie la signature, le Checkout, le montant et la devise. **C'est seulement à ce moment-là que la commande passe à « payée ».**
4. La page `/commande/merci` affiche l'état enregistré. Elle ne confirme jamais rien d'elle-même.

## Les variables (fichier `.env.local`, jamais publié)
| Variable | Sandbox | Production |
| --- | --- | --- |
| `MYPOS_CONFIG_PACK` | Configuration Pack de test public (déjà rempli) | Configuration Pack de ton Checkout myPOS |
| `MYPOS_TEST_MODE` | `true` | `false` |
| `SITE_URL` | inutile (l'adresse du tunnel est prise automatiquement) | `https://ton-domaine.fr` |

## Tester en sandbox sur ton PC
1. `npm install`
2. Dans un premier terminal : `npm run dev`
3. Dans un deuxième terminal : `npx cloudflared tunnel --url http://localhost:3000`. Il affiche une adresse `https://….trycloudflare.com`.
4. (Rien à configurer : en sandbox le site utilise automatiquement l'adresse du tunnel.)
5. Ouvre le site **par l'adresse du tunnel**, ajoute un produit, passe commande et paie avec une carte de test myPOS (developers.mypos.com → Testing in sandbox → Test cards).
6. Tu reviens sur la page de remerciement et la commande passe à `"status": "payee"` dans `.data/orders.json`.

## Passer en production
1. Dans myPOS : Stores → eCommerce → crée le Checkout (adresse publique du site, devise EUR), télécharge le Configuration Pack et attends la validation de myPOS.
2. Mets le site en ligne sur un hébergement Node.js (Vercel, VPS…) en HTTPS.
3. Chez l'hébergeur, renseigne `MYPOS_CONFIG_PACK` (le pack de production), `MYPOS_TEST_MODE=false` et `SITE_URL`.
4. ⚠️ Remplace le stockage `.data/orders.json` (`src/lib/orders.ts`) par une vraie base de données si l'hébergeur ne garde pas les fichiers (c'est le cas de Vercel).
5. Il reste à ajouter l'e-mail de confirmation au client (repère `TODO` dans `src/app/api/mypos/notification/route.ts`).
