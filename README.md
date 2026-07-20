# Club Archive

Archive auto-alimentée des clubs SFEIR (épisodes, intervenants, sujets).

## Prérequis

- **Node.js 20+** (testé sur 24) et **npm**
- **Docker** (Docker Desktop sur macOS) — pour la base Postgres + pgvector
- *(optionnel, pour la transcription audio locale)* **ffmpeg** + un build **whisper.cpp** — voir [Transcription audio locale](#transcription-audio-locale-stt)

## Démarrage rapide

**En une commande** (Docker + Postgres + proxy RAISE + app) :

```bash
./start-all.sh              # tout démarrer ; Ctrl+C arrête l'app + RAISE
PROVIDER=raise ./start-all.sh   # + forcer l'extraction en direct via RAISE
```

Le script lance Docker si besoin, monte la base, applique le schéma, charge les
données de démo **si la base est vide**, démarre le proxy RAISE (`../RAISE-LLM-CLIENT`,
ignoré s'il est absent) puis l'app. Options : `SKIP_RAISE=1`, `SKIP_SEED=1`,
`NO_APP=1` (monter les dépendances sans lancer l'app), `RAISE_DIR=…`, `APP_PORT=…`.

<details>
<summary>Ou, étape par étape</summary>

Tout lancer en partant de zéro :

```bash
# 1. Installer les dépendances
npm install

# 2. Créer le fichier d'environnement (les valeurs par défaut suffisent pour démarrer)
cp .env.example .env

# 3. Démarrer la base Postgres (pgvector) via Docker — écoute sur le port 5433
docker compose up -d db

# 4. Créer le schéma puis charger les données de démo (13 épisodes)
npm run db:push
npm run seed

# 5. Lancer le serveur de dev
npm run dev
```

Ouvrir **http://localhost:3000**.

> Avec les valeurs par défaut (`LLM_PROVIDER=replay`, `TRANSCRIBE_PROVIDER=replay`),
> l'app ne fait **aucun appel réseau** : l'extraction et la transcription rejouent
> des fixtures enregistrées. C'est le mode idéal pour une démo hors-ligne. Pour
> l'extraction ou la transcription en direct, voir la [Configuration](#configuration).

</details>

## Configuration

Toutes les variables sont dans `.env` (modèle : `.env.example`). Les principales :

| Variable | Rôle | Défaut |
|----------|------|--------|
| `DATABASE_URL` | Connexion Postgres | `postgres://postgres:postgres@localhost:5433/clubarchive` |
| `LLM_PROVIDER` | Fournisseur d'extraction : `replay` \| `raise` \| `openai` \| `anthropic` | `replay` |
| `TRANSCRIBE_PROVIDER` | Transcription : `replay` \| `whisper` | `replay` |
| `APP_BASE_URL` | URL de base pour les permaliens | `http://localhost:3000` |

`replay` = aucun réseau, rejoue les fixtures. Pour l'extraction en direct, renseigner
le fournisseur choisi (clé/URL RAISE, OpenAI ou Anthropic — voir les commentaires
dans `.env.example`).

## Scripts utiles

```bash
npm run dev        # serveur de développement
npm run build      # build de production
npm test           # suite de tests (crée une base clubarchive_test isolée)
npm run db:push    # applique le schéma Drizzle à la base
npm run seed       # (re)charge les données de démo
```

> `npm test` s'exécute contre une base **`clubarchive_test`** séparée (créée
> automatiquement) : il ne touche jamais aux données de démo.

## Transcription audio locale (STT)
Prérequis :
```
brew install ffmpeg cmake
git clone https://github.com/ggerganov/whisper.cpp
cd whisper.cpp
cmake -B build -DGGML_METAL=ON && cmake --build build -j
sh ./models/download-ggml-model.sh large-v3-turbo
```
Metal est utilisé automatiquement sur Apple Silicon.

Variables d'environnement :
```
TRANSCRIBE_PROVIDER=whisper
WHISPER_BIN=<chemin>/whisper.cpp/build/bin/whisper-cli
WHISPER_MODEL=<chemin>/whisper.cpp/models/ggml-large-v3-turbo.bin
```

Puis, dans `.env`, passer `TRANSCRIBE_PROVIDER=whisper` et redémarrer `npm run dev`.

Utilisation dans l'app : ouvrir **`/ingest`**, choisir le type **« Transcription »**,
puis **« …ou transcrire un enregistrement audio »** et sélectionner un fichier
audio/vidéo. Une barre de progression réelle s'affiche pendant la transcription ;
le texte obtenu remplit la zone de transcription pour **relecture et correction**
avant de lancer l'extraction (bouton **Générer**). La transcription ne déclenche
jamais l'extraction automatiquement.

L'audio est transcrit dans un fichier temporaire supprimé immédiatement après
usage — jamais stocké. Chaque transcription en direct est automatiquement
enregistrée dans `fixtures/replay/audio/<sha256>.txt` comme filet de secours
pour les démos hors-ligne. Ce chemin local ne tourne pas sur Cloud Run (déploiement
reporté) ; brancher un backend hébergé est un changement isolé à
`src/lib/transcribe.ts`.

## Données & confidentialité
Objectif : créditer des contributions volontaires et partager la connaissance —
**pas** un outil d'évaluation. Pas de notes, classements ou statistiques par
personne. Toute personne nommée peut faire corriger/supprimer ses données sur
simple demande (suppression en cascade : embeddings, artefacts). Les participants
ne sont jamais listés nominativement. Aucune donnée personnelle réelle ne
transite par un fournisseur LLM autre que RAISE/Vertex (in-tenant, UE) ; le dev
sur clé personnelle utilise exclusivement des noms fictifs. Avant tout usage en
production sur données réelles : accord de l'organisateur du club + information
du club + consultation DPO (côté entreprise).
