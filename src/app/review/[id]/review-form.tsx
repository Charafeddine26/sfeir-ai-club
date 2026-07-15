'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus, X, Sparkle, Warning, LinkSimple, UserPlus,
} from '@phosphor-icons/react'
import type { Club, Episode, Person, DraftCredit } from '@/db/schema'
import { approveAction, attachAction, type ApprovePayload } from '@/app/actions'
import { formatEpisodeDate } from '@/lib/format'

type Role = 'presenter' | 'co_presenter' | 'organizer'
const ROLE_LABEL: Record<Role, string> = {
  presenter: 'Présentateur',
  co_presenter: 'Co-présentateur',
  organizer: 'Organisateur',
}
const ARTIFACT_LABEL: Record<ApprovePayload['artifacts'][number]['kind'], string> = {
  slides: 'Slides', repo: 'Dépôt', recording: 'Enregistrement', other: 'Autre',
}

type CreditRow = { key: string; personId: string; newName: string; role: Role }

let keyCounter = 0
const nextKey = () => `k${keyCounter++}`

function toLocalInput(d: Date | string | null): string {
  if (!d) return ''
  const date = typeof d === 'string' ? new Date(d) : d
  if (Number.isNaN(date.getTime())) return ''
  // wall-clock in the browser's local zone (demo machine = Europe/Luxembourg)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function ReviewForm({
  draft, clubs, roster, attachCandidates, draftArtifacts,
}: {
  draft: Episode
  clubs: Club[]
  roster: Person[]
  attachCandidates: { id: string; title: string }[]
  draftArtifacts: ApprovePayload['artifacts']
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState(draft.title ?? '')
  const [clubId, setClubId] = useState(draft.clubId ?? '')
  const [episodeNumber, setEpisodeNumber] = useState(
    draft.episodeNumber != null ? String(draft.episodeNumber) : '',
  )
  const [dateLocal, setDateLocal] = useState(toLocalInput(draft.date))
  const [format, setFormat] = useState(draft.format ?? '')
  const [locationOnsite, setLocationOnsite] = useState(draft.locationOnsite ?? '')
  const [locationRemote, setLocationRemote] = useState(draft.locationRemote ?? '')
  const [synopsisFr, setSynopsisFr] = useState(draft.synopsisFr ?? '')
  const [synopsisEn, setSynopsisEn] = useState(draft.synopsisEn ?? '')
  const [takeaways, setTakeaways] = useState<string[]>(draft.keyTakeaways ?? [])
  const [audienceLists, setAudienceLists] = useState<string[]>(draft.audienceLists ?? [])
  const [topics, setTopics] = useState<string[]>(draft.draftTopics ?? [])
  const [topicDraft, setTopicDraft] = useState('')
  const [artifacts, setArtifacts] = useState<ApprovePayload['artifacts']>(draftArtifacts)

  const [credits, setCredits] = useState<CreditRow[]>(() =>
    (draft.draftCredits as DraftCredit[]).map((c) => ({
      key: nextKey(),
      personId: c.suggestedPersonId ?? '',
      newName: c.suggestedPersonId ? '' : c.name,
      role: c.role,
    })),
  )

  const clubName = useMemo(
    () => clubs.find((c) => c.id === clubId)?.name ?? null,
    [clubId, clubs],
  )
  const showAttach = draft.sourceKind === 'transcript' && attachCandidates.length > 0
  const [attachTarget, setAttachTarget] = useState(attachCandidates[0]?.id ?? '')

  const previewDate = dateLocal ? new Date(dateLocal) : null
  const presenterNames = credits
    .filter((c) => c.role !== 'organizer')
    .map((c) => c.personId ? roster.find((r) => r.id === c.personId)?.displayName : c.newName)
    .filter(Boolean) as string[]
  const organizerNames = credits
    .filter((c) => c.role === 'organizer')
    .map((c) => c.personId ? roster.find((r) => r.id === c.personId)?.displayName : c.newName)
    .filter(Boolean) as string[]

  function updateCredit(key: string, patch: Partial<CreditRow>) {
    setCredits((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  function submit() {
    setError(null)
    if (!clubId) { setError('Choisissez un club avant de publier.'); return }
    const payload: ApprovePayload = {
      episodeId: draft.id,
      clubId,
      title: title.trim(),
      episodeNumber: episodeNumber.trim() ? Number(episodeNumber) : null,
      dateIso: dateLocal ? new Date(dateLocal).toISOString() : null,
      format: format.trim() || null,
      locationOnsite: locationOnsite.trim() || null,
      locationRemote: locationRemote.trim() || null,
      synopsisFr: synopsisFr.trim() || null,
      synopsisEn: synopsisEn.trim() || null,
      keyTakeaways: takeaways.map((t) => t.trim()).filter(Boolean),
      audienceLists: audienceLists.map((a) => a.trim()).filter(Boolean),
      credits: credits
        .filter((c) => c.personId || c.newName.trim())
        .map((c) => c.personId
          ? { personId: c.personId, role: c.role }
          : { newName: c.newName.trim(), role: c.role }),
      topics: topics.map((t) => t.trim()).filter(Boolean),
      artifacts: artifacts.filter((a) => a.url.trim()),
    }
    startTransition(async () => {
      try {
        await approveAction(JSON.stringify(payload))
      } catch (e) {
        // redirect() throws internally; surface only genuine errors
        if (e instanceof Error && !/NEXT_REDIRECT/.test(e.message)) setError(e.message)
      }
    })
  }

  function attach() {
    if (!attachTarget) return
    startTransition(async () => {
      try {
        await attachAction(draft.id, attachTarget)
      } catch (e) {
        if (e instanceof Error && !/NEXT_REDIRECT/.test(e.message)) setError(e.message)
      }
    })
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1fr_1fr]">
      {/* ---------------------------------------------------------------- */}
      {/* LEFT — editing form                                              */}
      {/* ---------------------------------------------------------------- */}
      <div className="min-w-0">
        <p className="eyebrow">Révision du brouillon</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-fg">
          Relire &amp; publier
        </h1>
        <p className="mt-2 text-sm text-muted">
          Vérifiez ce que l’IA a extrait. Rien n’est publié tant que vous n’avez
          pas cliqué sur <span className="font-medium text-fg">Publier</span>.
        </p>

        {showAttach && (
          <div className="mt-5 rounded-xl border border-accent-soft-border bg-accent-soft p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-accent-text">
              <LinkSimple weight="bold" className="size-4" />
              Rattacher à un épisode existant ?
            </p>
            <p className="mt-1 text-sm text-muted">
              Cette transcription ressemble à un épisode déjà publié. Vous pouvez
              la rattacher (remplit les champs vides) plutôt que créer un doublon.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                value={attachTarget}
                onChange={(e) => setAttachTarget(e.target.value)}
                className="text-input max-w-xs"
              >
                {attachCandidates.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
              <button type="button" onClick={attach} disabled={pending} className="btn-ghost h-10 px-4 text-sm">
                Rattacher
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <Warning weight="fill" className="size-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-6 space-y-6">
          <Field label="Titre">
            <input className="text-input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Club">
              <select className="text-input" value={clubId} onChange={(e) => setClubId(e.target.value)}>
                <option value="">Choisir un club…</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Numéro d’épisode">
              <input
                type="number" className="text-input" value={episodeNumber}
                onChange={(e) => setEpisodeNumber(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Date & heure">
              <input
                type="datetime-local" className="text-input" value={dateLocal}
                onChange={(e) => setDateLocal(e.target.value)}
              />
            </Field>
            <Field label="Format">
              <input
                className="text-input" value={format} placeholder="midi"
                onChange={(e) => setFormat(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Lieu (sur place)">
              <input className="text-input" value={locationOnsite} onChange={(e) => setLocationOnsite(e.target.value)} />
            </Field>
            <Field label="Lien distanciel">
              <input className="text-input" value={locationRemote} placeholder="Google Meet" onChange={(e) => setLocationRemote(e.target.value)} />
            </Field>
          </div>

          <Field label="Synopsis (FR)">
            <textarea rows={4} className="text-input resize-y" value={synopsisFr} onChange={(e) => setSynopsisFr(e.target.value)} />
          </Field>
          <Field label="Synopsis (EN)">
            <textarea rows={4} className="text-input resize-y" value={synopsisEn} onChange={(e) => setSynopsisEn(e.target.value)} />
          </Field>

          {/* Credits */}
          <div>
            <p className="field-label">Crédits</p>
            <div className="space-y-2">
              {credits.map((c) => (
                <div key={c.key} className="flex flex-wrap items-center gap-2">
                  <select
                    className="text-input min-w-0 flex-1"
                    value={c.personId ? c.personId : `new:${c.newName}`}
                    onChange={(e) => {
                      const v = e.target.value
                      if (v.startsWith('new:')) updateCredit(c.key, { personId: '', newName: v.slice(4) })
                      else updateCredit(c.key, { personId: v, newName: '' })
                    }}
                  >
                    {c.newName && !c.personId && (
                      <option value={`new:${c.newName}`}>➕ créer « {c.newName} »</option>
                    )}
                    {roster.map((p) => (
                      <option key={p.id} value={p.id}>{p.displayName}</option>
                    ))}
                  </select>
                  <select
                    className="text-input w-40 shrink-0"
                    value={c.role}
                    onChange={(e) => updateCredit(c.key, { role: e.target.value as Role })}
                  >
                    {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                      <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                    ))}
                  </select>
                  <button
                    type="button" aria-label="Retirer ce crédit"
                    onClick={() => setCredits((rows) => rows.filter((r) => r.key !== c.key))}
                    className="grid size-9 shrink-0 place-items-center rounded-lg border border-border-strong text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                  >
                    <X weight="bold" className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCredits((rows) => [...rows, { key: nextKey(), personId: roster[0]?.id ?? '', newName: '', role: 'presenter' }])}
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent-text hover:underline"
            >
              <UserPlus weight="bold" className="size-4" /> Ajouter un crédit
            </button>
          </div>

          {/* Topics */}
          <div>
            <p className="field-label">Sujets</p>
            <div className="flex flex-wrap gap-1.5">
              {topics.map((t, i) => (
                <span key={`${t}-${i}`} className="chip">
                  {t}
                  <button type="button" aria-label={`Retirer ${t}`} onClick={() => setTopics((ts) => ts.filter((_, j) => j !== i))}>
                    <X weight="bold" className="size-3" />
                  </button>
                </span>
              ))}
            </div>
            <input
              className="text-input mt-2"
              placeholder="Ajouter un sujet, puis Entrée"
              value={topicDraft}
              onChange={(e) => setTopicDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  const v = topicDraft.trim()
                  if (v && !topics.includes(v)) setTopics((ts) => [...ts, v])
                  setTopicDraft('')
                }
              }}
            />
          </div>

          {/* Takeaways */}
          <StringList label="Points clés" values={takeaways} setValues={setTakeaways} placeholder="Un point clé" />

          {/* Audience lists */}
          <StringList label="Listes de diffusion" values={audienceLists} setValues={setAudienceLists} placeholder="liste@sfeir.com" mono />

          {/* Artifacts */}
          <div>
            <p className="field-label">Ressources (URL)</p>
            <div className="space-y-2">
              {artifacts.map((a, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <select
                    className="text-input w-36 shrink-0"
                    value={a.kind}
                    onChange={(e) => setArtifacts((rows) => rows.map((r, j) => j === i ? { ...r, kind: e.target.value as typeof a.kind } : r))}
                  >
                    {(Object.keys(ARTIFACT_LABEL) as (keyof typeof ARTIFACT_LABEL)[]).map((k) => (
                      <option key={k} value={k}>{ARTIFACT_LABEL[k]}</option>
                    ))}
                  </select>
                  <input
                    className="text-input min-w-0 flex-1" placeholder="https://…" value={a.url}
                    onChange={(e) => setArtifacts((rows) => rows.map((r, j) => j === i ? { ...r, url: e.target.value } : r))}
                  />
                  <button
                    type="button" aria-label="Retirer la ressource"
                    onClick={() => setArtifacts((rows) => rows.filter((_, j) => j !== i))}
                    className="grid size-9 shrink-0 place-items-center rounded-lg border border-border-strong text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                  >
                    <X weight="bold" className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setArtifacts((rows) => [...rows, { kind: 'slides', url: '', label: null }])}
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent-text hover:underline"
            >
              <Plus weight="bold" className="size-4" /> Ajouter une ressource
            </button>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-3 border-t border-border pt-6">
          <button type="button" onClick={submit} disabled={pending} className="btn-accent h-11 px-6 text-sm">
            <Sparkle weight="fill" className="size-4" />
            {pending ? 'Publication…' : 'Publier l’épisode'}
          </button>
          <span className="text-sm text-faint">La publication déclenche une carte dans Google Chat.</span>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* RIGHT — live episode-page preview                                */}
      {/* ---------------------------------------------------------------- */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="eyebrow mb-2">Aperçu de la page</p>
        <article className="surface-card overflow-hidden">
          <div className="border-b border-border bg-surface-2 px-6 py-3 text-xs font-medium text-muted">
            {clubName ?? 'Club non défini'}
            {episodeNumber && <span className="text-faint"> · Épisode {episodeNumber}</span>}
          </div>
          <div className="p-6">
            <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-fg">
              {title || 'Titre de l’épisode'}
            </h2>
            <p className="mt-1.5 text-sm text-muted">{formatEpisodeDate(previewDate)}</p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-faint">
              {format && <span>Format : {format}</span>}
              {locationOnsite && <span>{locationOnsite}</span>}
              {locationRemote && <span>{locationRemote}</span>}
            </div>

            {(presenterNames.length > 0 || organizerNames.length > 0) && (
              <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                {presenterNames.length > 0 && (
                  <div>
                    <p className="eyebrow">Présenté par</p>
                    <p className="mt-1 font-medium text-fg">{presenterNames.join(', ')}</p>
                  </div>
                )}
                {organizerNames.length > 0 && (
                  <div>
                    <p className="eyebrow">Organisé par</p>
                    <p className="mt-1 font-medium text-fg">{organizerNames.join(', ')}</p>
                  </div>
                )}
              </div>
            )}

            {synopsisFr && (
              <div className="mt-6">
                <p className="eyebrow">FR</p>
                <p className="mt-1 leading-relaxed text-fg/90">{synopsisFr}</p>
              </div>
            )}
            {synopsisEn && (
              <div className="mt-4">
                <p className="eyebrow">EN</p>
                <p className="mt-1 leading-relaxed text-muted">{synopsisEn}</p>
              </div>
            )}

            {takeaways.filter(Boolean).length > 0 && (
              <div className="mt-6">
                <p className="eyebrow">Points clés</p>
                <ul className="mt-2 space-y-1.5">
                  {takeaways.filter(Boolean).map((t, i) => (
                    <li key={i} className="flex gap-2 text-sm text-fg/90">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {topics.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-1.5">
                {topics.map((t, i) => <span key={`${t}-${i}`} className="chip">{t}</span>)}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  )
}

function StringList({
  label, values, setValues, placeholder, mono,
}: {
  label: string
  values: string[]
  setValues: React.Dispatch<React.SetStateAction<string[]>>
  placeholder: string
  mono?: boolean
}) {
  return (
    <div>
      <p className="field-label">{label}</p>
      <div className="space-y-2">
        {values.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className={`text-input min-w-0 flex-1 ${mono ? 'font-mono text-sm' : ''}`}
              value={v} placeholder={placeholder}
              onChange={(e) => setValues((rows) => rows.map((r, j) => (j === i ? e.target.value : r)))}
            />
            <button
              type="button" aria-label="Retirer"
              onClick={() => setValues((rows) => rows.filter((_, j) => j !== i))}
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-border-strong text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <X weight="bold" className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setValues((rows) => [...rows, ''])}
        className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent-text hover:underline"
      >
        <Plus weight="bold" className="size-4" /> Ajouter
      </button>
    </div>
  )
}
