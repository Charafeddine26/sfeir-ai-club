# Club Archive

Archive auto-alimentée des clubs SFEIR (épisodes, intervenants, sujets).

## Dev
docker compose up -d db && npm run db:push && npm run seed && npm run dev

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
