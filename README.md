# LOBA

Messagerie instantanée et appels audio/vidéo — notre projet pour le Projet 1
(WhatsApp Web). On a utilisé **Node.js + Express**, **Socket.IO**, **PeerJS /
WebRTC**, **PostgreSQL** et **MinIO**. Côté navigateur : du HTML, du CSS et du
JavaScript, sans framework et sans étape de build.

## L'équipe

Projet fait à quatre, sans répartition fixe des rôles : on a tous touché au
serveur, à l'interface, aux tests et à la documentation.

- Jenovi DANDOU
- Jeremie ASSASSA
- Justice EYOBELE
- Steven BOTA

## L'app tourne sur la VM de test

Pour la démo, LOBA est déployée sur la VM accessible en SSH sur
`test@192.168.99.11` :

- **Application** : https://192.168.99.11:3000
- **Comptes de démo** : `jenovi`, `jeremy`, `justice`, `steven`
  (mot de passe : `loba2026`)
- **Appels hors réseau** : OK. Le `.env` de la VM utilise Cloudflare Realtime
  TURN (`CF_TURN_KEY_ID` + `CF_TURN_API_TOKEN`), donc les appels audio/vidéo
  passent même quand les deux personnes ne sont pas sur le même réseau.

On a testé les quatre comptes ensemble : messages, groupes, vocaux, fichiers,
appels audio et vidéo. Un appel vidéo entre deux navigateurs a été validé avec
des candidats `relay` Cloudflare de chaque côté (donc pas seulement en direct
sur le réseau local).

## Ce que fait l'application

- création de compte et connexion (mot de passe haché avec bcrypt, session dans
  un cookie `HttpOnly`)
- discussions privées (une seule conversation directe par paire d'utilisateurs)
  et discussions de groupe
- messages en temps réel avec Socket.IO, présence en ligne, « en train
  d'écrire… », messages non lus, historique paginé
- appels audio et vidéo 1‑à‑1 et appels de groupe (PeerJS / WebRTC, maillage
  entre participants)
- messages vocaux enregistrés dans le navigateur (`MediaRecorder`)
- partage de fichiers : images, PDF, documents (stockés dans MinIO, accès
  contrôlé par l'API)
- sonnerie d'appel entrant et tonalité d'appel sortant générées avec Web Audio
  (aucun fichier MP3)
- journal des appels dans la table `calls`

## Aperçu

### Connexion

![Écran de connexion](docs/screenshots/01-connexion.png)

### Discussion privée

![Discussion privée](docs/screenshots/02-discussion.png)

### Groupe

![Discussion de groupe](docs/screenshots/03-groupe.png)

### Appel entrant

![Appel entrant](docs/screenshots/04-appel-entrant.png)

## Lancer le projet en local

Il faut Node.js 20 ou plus, et Docker (pour PostgreSQL et MinIO).

```bash
cp .env.example .env
docker compose up -d
npm install
npm start
```

Ensuite ouvrir **https://localhost:3000**. Au premier lancement le serveur
génère un certificat auto-signé : le navigateur affiche un avertissement,
clique sur « Paramètres avancés » puis « Continuer vers localhost ». Sans HTTPS
le navigateur refuse l'accès au micro et à la caméra.

Pas de Docker ? Il y a une doc pour l'installation manuelle et un faux S3 de
développement avec `npm run s3` (voir `docs/04-installation-pas-a-pas.md`).

### Commandes

| Commande | Effet |
|---|---|
| `npm start` | démarre le serveur HTTPS sur le port 3000 |
| `npm run dev` | pareil avec rechargement auto |
| `npm run cert` | régénère le certificat auto-signé |
| `npm run s3` | stockage S3 local sans Docker |
| `docker compose up -d` | lance PostgreSQL + MinIO |
| `docker compose -f docker-compose.turn.yml up -d` | lance coturn (optionnel) |

## Les appels et le TURN

Socket.IO sert à envoyer les invitations d'appel et la présence ; une fois
l'appel accepté, PeerJS/WebRTC fait circuler l'audio et la vidéo directement
entre les navigateurs.

Quand les deux personnes sont sur des réseaux différents (4G, NAT strict,
etc.), il faut un serveur TURN pour relayer le média. C'est configuré sur la VM
avec Cloudflare Realtime TURN. Pour un autre déploiement, il y a deux options
dans `.env.example` : coturn (`TURN_URLS` + `TURN_SECRET`) ou Cloudflare
(`CF_TURN_KEY_ID` + `CF_TURN_API_TOKEN`). Plus de détails dans
`docs/06-aller-plus-loin.md`.

## Structure du dépôt

```
src/          code serveur (Express, Socket.IO, PeerJS, PostgreSQL, MinIO)
public/       interface : index.html, css/, js/, img/
sql/          schéma PostgreSQL
scripts/      génération du certificat, faux S3 pour le dev
docs/         documentation détaillée + captures
LOBA-Documentation-Projet.docx   document de présentation du projet
```

## Limites connues

- **Appels de groupe en maillage** : chaque participant est connecté à tous les
  autres. Ça va bien jusqu'à 4 personnes environ ; au-delà il faudrait un
  serveur SFU (LiveKit, mediasoup…).
- **Pas de chiffrement de bout en bout applicatif** : les messages sont stockés
  en clair dans PostgreSQL. Les médias WebRTC restent chiffrés en transit
  (DTLS‑SRTP).
- **Pas de limitation des tentatives de connexion**, pas de vérification
  d'e-mail, pas de modération.
- **Présence en mémoire** : un seul serveur Node (pas de Redis ni de montée en
  charge horizontale).
- **Certificat auto-signé** en local : normal, c'est pour ça que le navigateur
  râle au début.

## Documentation

- [01 — Comment ça marche](docs/01-comment-ca-marche.md)
- [02 — Architecture du code](docs/02-architecture-du-code.md)
- [03 — Guide d'utilisation](docs/03-guide-utilisation.md)
- [04 — Installation pas à pas](docs/04-installation-pas-a-pas.md)
- [05 — Dépannage](docs/05-depannage.md)
- [06 — Aller plus loin](docs/06-aller-plus-loin.md)

## Licence

MIT (voir `LICENSE`).
