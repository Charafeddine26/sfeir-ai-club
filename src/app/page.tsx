import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";

// Placeholder home — the full browse surface (clubs, rails, hero episode page)
// is built in Task 12 with the big taste pass.
export default function Home() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-start px-5 py-24">
      <p className="eyebrow">Archive des clubs SFEIR</p>
      <h1 className="mt-3 font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-fg">
        La mémoire vivante
        <br />
        de nos clubs techniques.
      </h1>
      <p className="mt-5 max-w-md text-lg text-muted">
        Épisodes, intervenants et sujets, tenus à jour au fil des sessions. La
        page d’accueil complète arrive bientôt.
      </p>
      <Link href="/ingest" className="btn-accent mt-8 h-11 px-5 text-sm">
        Ajouter un épisode
        <ArrowRight weight="bold" className="size-4" />
      </Link>
    </main>
  );
}
