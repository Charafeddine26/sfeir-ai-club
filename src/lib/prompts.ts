const shared = (rosterNames: string[]) => `
Tu travailles pour une archive interne des clubs techniques de l'entreprise.
Langue source : français (parfois désordonné).

FORMAT DE SORTIE (impératif) :
- Réponds UNIQUEMENT avec un objet JSON brut conforme au schéma fourni.
- Aucun texte avant ou après. Aucune phrase d'introduction ou de conclusion.
- N'utilise JAMAIS de balises de code markdown (pas de \`\`\`json, pas de \`\`\`).
- Le tout premier caractère de ta réponse doit être { et le dernier }.

Règles :
- N'invente RIEN. Champ inconnu → null ou tableau vide.
- N'extrais JAMAIS de dates, heures ou lieux (gérés hors LLM).
- Rôles : "organisateur/animateur du club" → organizer ; "présente/présentation de X" → presenter ; co-présentation → co_presenter.
- Personnes connues (si un nom extrait correspond clairement à l'une d'elles, utilise EXACTEMENT cette orthographe) :
${rosterNames.map((n) => `  - ${n}`).join('\n') || '  (aucune)'}
`

export function inviteSystem(rosterNames: string[]): string {
  return `${shared(rosterNames)}
Tâche : extraire les métadonnées d'un email d'annonce d'épisode de club
(structure typique : salutation → note de format → date → intro du présentateur
→ bloc "Au programme" → instructions de participation → signature du club).
synopsisFr = réécriture propre du "Au programme". synopsisEn = sa traduction.`
}

export function transcriptSystem(rosterNames: string[]): string {
  return `${shared(rosterNames)}
Tâche : à partir d'une transcription de réunion brute et désordonnée (qualité
notes automatiques), produire un titre, un synopsis propre (FR puis EN), des
points clés concrets, les crédits (qui présente, qui organise) et les sujets.`
}
