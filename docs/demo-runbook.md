# Runbook — Club Archive, épisode 7 (23 juillet 2026)

> Cadrage : les épisodes précédents ont montré des nouveautés IA ; celui-ci est un
> **retour de terrain** — ce que ça coûte vraiment de *shipper* un outil IA chez
> SFEIR. L'archive est l'étude de cas, pas un produit qu'on pitch.
> Durée : **30 minutes** (dont l'arc démo de 8 minutes en segment 6).

## Avant de commencer (la veille + le matin)

Pré-vol — cocher **dans l'ordre**, tout doit être vert :

- [ ] `docker compose up -d db` puis `npm run db:migrate` (ou `db:push`) → base prête
- [ ] `npm run seed` → l'archive montre **Club Cloud & Craft** (7 épisodes) + le club réel si `seed/real-ai-club.json` est rempli
- [ ] `npm test` → **24 tests verts**
- [ ] `LLM_PROVIDER=<live> npm run golden` → **GOLDEN PASSED** (voir §Providers)
- [ ] Fixtures de replay présentes pour les 2 entrées démo (voir §Assurance replay) ; test réseau coupé OK
- [ ] Webhook Chat configuré (`CHAT_WEBHOOK_URL`) et carte de test reçue, puis épisode de test supprimé + reseed
- [ ] Fuseau du portable = **Europe/Luxembourg** (les dates s'affichent dans ce fuseau)
- [ ] `npm run dev` lancé, `http://localhost:3000` ouvert, onglets prêts
- [ ] **Captures « preuves » prêtes** (mur n°2) : trace du `generateObject` qui
      divague + l'erreur `AI_NoObjectGeneratedError`, et un run golden 3/3
- [ ] **Filet de sécurité** : un enregistrement vidéo de l'arc complet, au cas où

## Providers (rappel)

- **Démo** : tourne sur `LLM_PROVIDER=replay` par défaut → **aucun appel réseau**, les
  brouillons viennent des fixtures committées. C'est l'assurance anti-panne.
- **Live** : `LLM_PROVIDER=raise` (idéal, in-tenant EU, données réelles autorisées) ou
  `anthropic`/`openai` (clé perso, **noms fictifs uniquement**).
- Bascule de provider = **une ligne de `.env`** — à montrer sur une slide, pas en live.

## La session (30 minutes) — « De la démo à la prod »

1. **Cold open — le test de mémoire (1 min).** Sans slides. « Qu'a présenté Axel le
   2 juillet ? » Laisser le silence durer. « Et Renaud, le 25 juin ? On était tous
   là. » Thèse : la connaissance du club s'évapore.
2. **L'idée (2 min).** Le club produit déjà deux artefacts exploitables par épisode
   (l'email d'annonce, la transcription) ; personne n'avait relié les points. Une
   slide : artefact → page.
3. **Démo 1/2 — ça existe (2 min).** Étape 1 de l'arc démo ci-dessous. Quitter l'app
   après le « planter le décor ».
4. **Mur n°1 — scripter RAISE (5 min).** Contrainte (données réelles in-tenant
   uniquement) → obstacle (clés API réservées aux admins) → réponse :
   **RAISE-LLM-CLIENT**, proxy compatible OpenAI sur ma propre session. À emporter
   pour la salle : **l'accès programmatique à RAISE existe aujourd'hui, et il est
   réutilisable.** Cadrage honnête : le même accès que j'ai à la main, automatisé ;
   la prod = une clé sanctionnée (une ligne de config).
5. **Mur n°2 — l'échelle des structured outputs (6 min).** Ouvrir sur la tendance
   (c'est LE segment actu — pas de segment news séparé). « Les structured outputs,
   c'est un problème résolu — jusqu'à ce que votre gateway ignore
   `response_format`. » L'échelle, preuves à l'appui : `generateObject` qui divague
   (4000 tokens, échec ~1 fois sur 2) → schéma dans le prompt → coercition +
   validation + retry → assistant dédié à température 0 → golden 3/3 + fixtures de
   replay. Punch : « La fiabilité ne vient pas du modèle. Elle vient de l'ingénierie
   autour. » **Les échecs se montrent en captures préparées, jamais en live** — le
   chemin naïf réussit une fois sur deux, un « regardez ça planter » en direct peut
   réussir.
6. **Démo 2/2 — le climax (8 min).** Étapes 2 à 6 de l'arc démo ci-dessous.
7. **Clôture (3 min).** « Chaque présentateur dans cette salle a maintenant une
   page. » Slide roadmap, finir sur le teaser : « L'invitation de l'épisode 8 sera
   écrite par l'archive. » Puis la demande : bénédiction de l'organisateur, adoption.

## L'arc démo (8 minutes — segments 3 et 6 de la session)

1. **Parcourir (2 min).** Accueil → un club → une page épisode (le « hero », façon
   fiche IMDB : intervenants crédités, synopsis FR/EN, points clés, sujets). Viser la
   page d'un présentateur présent dans la salle (idéalement Nicolas / WebMCP). Montrer
   la page de *votre* session à venir : « cette session est déjà dans l'archive ».
2. **Coller la transcription (1 min).** Depuis la page de l'épisode 7 (« À venir »)
   → **« Ajouter la transcription »** → bannière « Rattachement à : Épisode 7 » →
   coller la transcription (rehearsée) de la session que la salle vient de vivre.
   *(Le beat : la page plantée au segment 3 va se remplir sous leurs yeux.)*
   Note : l'attachement de la transcription repasse temporairement l'épisode en
   « brouillon » (il quitte les vues publiques « À venir » et la recherche) jusqu'à
   sa republication à l'étape de révision.
3. **Le brouillon se remplit (<60s).** Cliquer **Générer** → l'aperçu se remplit
   (titre, synopsis FR puis EN, points clés, crédits, sujets). *(Sur RAISE : streaming
   champ par champ. Sinon : messages d'étape, jamais un spinner figé.)*
4. **Réviser & publier (1–2 min).** **Ouvrir la révision** →
   (club, numéro et date déjà pré-remplis — l'épisode existait), vérifier le person
   picker (le présentateur est pré-matché, un nouveau nom propose « créer ») →
   **Publier**.
5. **La carte tombe (30s).** Basculer sur l'espace Google Chat → la carte de l'épisode
   est arrivée (titre, présentateur, lien).
6. **Recherche (1 min).** `/search` → « qu'est-ce qu'on a couvert sur X ? » → résultats.
   Si la recherche sémantique est active : une requête FR retrouve un épisode via son
   synopsis EN (« proche du sens »).
*(L'histoire RAISE/provider ne se raconte plus ici : elle vit dans les murs n°1 et
n°2 de la session. La slide du diff `.env` reste en réserve pour le Q&A.)*

## Si le temps manque — ordre de coupe

Couper dans **cet ordre**, jamais au-delà :
1. Le beat recherche (étape 6 de l'arc démo)
2. Mur n°1 compressé à deux slides
3. La slide « l'idée » (segment 2)
4. **Ne jamais couper** : le cold open, les preuves du mur n°2, le beat
   transcription, ni la carte Chat.

## Questions préparées

**« Qui va maintenir ça ? »**
Contenu *auto-alimenté* ≠ logiciel *auto-maintenu*. Le pipeline remplit les brouillons ;
un humain valide toujours. Le runbook et la passation font partie des livrables de
stage ; disponible à partir de septembre.

**RGPD / données personnelles**
Interne uniquement, données de niveau annuaire (qui a présenté quoi, quand). **Pas de
notes, classements ni statistiques par personne.** Les participants ne sont jamais
listés nominativement — seulement les listes de diffusion. Toute personne peut faire
corriger/supprimer ses données (suppression en cascade). Traitement in-tenant (RAISE /
Vertex, région EU) pour les données réelles ; les clés perso ne voient que du fictif.

## Assurance replay (à enregistrer avant la démo, avec un provider live)

Le replay est indexé par le **hash SHA-256 du texte d'entrée** — le texte collé doit
être **exactement** celui enregistré.

1. Régler `LLM_PROVIDER=<live>`.
2. Passer les **2 entrées démo** (l'annonce + la transcription rehearsée) dans `/ingest`
   une fois → chaque succès écrit `fixtures/replay/<hash>.json` automatiquement.
3. Couper le réseau, rejouer les mêmes textes → le flux doit aboutir via le replay.
4. **Committer** les fixtures. Le jour J, `LLM_PROVIDER=replay` = zéro risque réseau.

## Étapes côté toi (non bloquantes pour le code)

- [ ] Remplir `seed/real-ai-club.json` (copier `seed/real-ai-club.example.json`) avec
      les ~5 épisodes réels + la session du 23 juillet, puis `npm run seed`.
- [ ] Obtenir `RAISE_BASE_URL` + `RAISE_API_KEY` (+ `RAISE_MODEL`, `RAISE_EMBEDDING_MODEL`)
      auprès de l'équipe plateforme ; sinon démo sur clé perso avec entrées synthétiques.
- [ ] Créer le webhook entrant dans l'espace Chat → `CHAT_WEBHOOK_URL`.
- [ ] Répéter l'arc **deux fois** : une avec réseau, une sans (replay).
