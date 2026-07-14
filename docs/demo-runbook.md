# Runbook démo — Club Archive (23 juillet 2026)

> But : dérouler l'arc « archive vivante → coller une transcription → brouillon
> bilingue en <60s → valider → publication + carte Google Chat → recherche »
> devant le SFEIR LUX AI Club. Durée cible : **8 minutes**.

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
- [ ] **Filet de sécurité** : un enregistrement vidéo de l'arc complet, au cas où

## Providers (rappel)

- **Démo** : tourne sur `LLM_PROVIDER=replay` par défaut → **aucun appel réseau**, les
  brouillons viennent des fixtures committées. C'est l'assurance anti-panne.
- **Live** : `LLM_PROVIDER=raise` (idéal, in-tenant EU, données réelles autorisées) ou
  `anthropic`/`openai` (clé perso, **noms fictifs uniquement**).
- Bascule de provider = **une ligne de `.env`** — à montrer sur une slide, pas en live.

## L'arc (8 minutes)

1. **Parcourir (2 min).** Accueil → un club → une page épisode (le « hero », façon
   fiche IMDB : intervenants crédités, synopsis FR/EN, points clés, sujets). Montrer
   la page de *votre* session à venir : « cette session est déjà dans l'archive ».
2. **Coller la transcription (1 min).** `/ingest` → onglet **Transcription** → coller
   la transcription (rehearsée) de la session que la salle vient de vivre.
3. **Le brouillon se remplit (<60s).** Cliquer **Générer** → l'aperçu se remplit
   (titre, synopsis FR puis EN, points clés, crédits, sujets). *(Sur RAISE : streaming
   champ par champ. Sinon : messages d'étape, jamais un spinner figé.)*
4. **Réviser & publier (1–2 min).** **Ouvrir la révision** → vérifier le person picker
   (le présentateur est pré-matché, un nouveau nom propose « créer »), choisir le club,
   entrer la date → **Publier**.
5. **La carte tombe (30s).** Basculer sur l'espace Google Chat → la carte de l'épisode
   est arrivée (titre, présentateur, lien).
6. **Recherche (1 min).** `/search` → « qu'est-ce qu'on a couvert sur X ? » → résultats.
   Si la recherche sémantique est active : une requête FR retrouve un épisode via son
   synopsis EN (« proche du sens »).
7. **Une phrase sur RAISE/Vertex (30s)** + la slide du diff `.env` (bascule provider).

## Si le temps manque — ordre de coupe

Couper dans **cet ordre**, jamais au-delà :
1. Recherche sémantique (garder la recherche mot-clé)
2. Démo « invitation » live (le beat transcription suffit)
3. **Ne jamais couper** : le beat transcription, ni la carte Chat.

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
