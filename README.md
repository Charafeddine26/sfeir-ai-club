# Club Archive

Archive auto-alimentée des clubs SFEIR (épisodes, intervenants, sujets).

## Dev
docker compose up -d db && npm run db:push && npm run seed && npm run dev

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
