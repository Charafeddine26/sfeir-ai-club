# Swiss Brutalist Zine & Telemetry HUD — Design System Specification

> **Document Version:** 1.0.0  
> **Target Application:** SFEIRDEX (SFEIR Club Archive)  
> **Aesthetic Philosophy:** "Swiss Architectural Blueprint meets Retro-Arcade Zine"

---

## 1. Aesthetic Core & Design Read

This design system moves away from generic B2B SaaS layout slop (rounded cards, AI purple gradients, centered heroes) to create a bold, high-contrast, tactile identity.

* **Primary Philosophy:** High-density technical catalog ("IMDB for tech clubs") with editorial zine attitude.
* **Dial Settings:**
  * `DESIGN_VARIANCE: 8` (Artsy asymmetry, stamped labels, rotational tilts)
  * `MOTION_INTENSITY: 6` (Kinetic layout transitions, smooth spring sliding pills, live marquee tapes)
  * `VISUAL_DENSITY: 4` (Breathable grid structure, clear hierarchy)

---

## 2. Color Calibration & Design Tokens

The palette relies on warm-stone neutrals combined with a locked vibrant orange accent (`#c2410c` in light mode, `#f97316` in dark mode).

```css
:root {
  /* Light Mode (Warm-Stone Base) */
  --bg: #fafaf9;               /* stone-50 */
  --surface: #ffffff;          /* true white */
  --surface-2: #f5f5f4;        /* stone-100 */
  --border: #e7e5e4;           /* stone-200 */
  --border-strong: #d6d3d1;    /* stone-300 */
  --fg: #1c1917;               /* stone-900 */
  --muted: #57534e;            /* stone-600 */
  --faint: #a8a29e;            /* stone-400 */

  /* Locked Accent (High-Contrast Orange) */
  --accent: #c2410c;            /* orange-700 */
  --accent-hover: #9a3412;      /* orange-800 */
  --accent-fg: #ffffff;
  --accent-soft: #fff7ed;
  --accent-soft-border: #fed7aa;
  --accent-text: #9a3412;
}

@media (prefers-color-scheme: dark) {
  :root {
    /* Dark Mode (Deep Charcoal Base) */
    --bg: #0c0a09;              /* stone-950 */
    --surface: #1c1917;         /* stone-900 */
    --surface-2: #292524;       /* stone-800 */
    --border: #2a2320;
    --border-strong: #44403c;   /* stone-700 */
    --fg: #fafaf9;              /* stone-50 */
    --muted: #a8a29e;           /* stone-400 */
    --faint: #78716c;           /* stone-500 */

    --accent: #f97316;           /* orange-500 */
    --accent-hover: #fb923c;     /* orange-400 */
    --accent-fg: #1c1917;
    --accent-soft: rgba(249, 115, 22, 0.12);
    --accent-soft-border: rgba(249, 115, 22, 0.28);
    --accent-text: #fdba74;
  }
}
```

---

## 3. Typography Hierarchy & Pairings

| Role | Font Family | Variable | Usage |
|---|---|---|---|
| **Display / Headlines** | `Bricolage Grotesque` | `--font-display` | Editorial headers, rotated badges, zine titles |
| **Sans / Body** | `Geist` | `--font-sans` | Article copy, episode descriptions, metadata |
| **Mono / Telemetry** | `Geist Mono` | `--font-mono` | Navigation codes (`CAT.01 //`), coordinates, timestamps, hotkeys (`⌘K`) |

### Typographic Rules:
* **Zero Em-Dash Rule:** Never use `—` for pauses or design flourishes. Use `//`, `-`, colons `:`, or vertical bars `|`.
* **Category Stamping:** Use monospace prefixes (`01 //`, `CAT.02 //`, `SYS.REF`) with uppercase tracking.

---

## 4. Archival Component Patterns & CSS Utilities

### A. Stamped Archival Index Tab
Used for primary navigation links and filter category badges.

```tsx
<Link
  href="/calendar"
  className="relative flex items-center gap-2 rounded border-2 border-fg bg-surface px-3 py-1.5 font-mono text-xs font-black text-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-all hover:-rotate-1 hover:border-fg hover:bg-surface-2 hover:shadow-[3px_3px_0px_0px_var(--color-fg)] active:translate-x-0.5 active:translate-y-0.5"
>
  <span className="text-[10px] opacity-80">CAT.02 //</span>
  <span>CALENDRIER</span>
</Link>
```

### B. Arcade "+1 UP" Retro CTA
Primary action button for indexing sessions or submitting data.

```tsx
<Link
  href="/ingest"
  className="group relative flex items-center gap-1.5 rounded border-2 border-fg bg-fg px-3.5 py-1.5 font-mono text-xs font-black uppercase text-bg shadow-[3px_3px_0px_0px_var(--color-accent)] transition-all hover:-translate-y-0.5 hover:bg-accent hover:text-accent-fg active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
>
  <span className="flex items-center gap-0.5 rounded bg-black/25 px-1 py-0.2 text-[9px] text-accent-fg">
    INDEXER
  </span>
  <span>UN ÉPISODE</span>
</Link>
```

### C. Kinetic Floating HUD Capsule (Concept 1 Variant)
Floating heads-up dock with dynamic laser indicator slider.

```tsx
<motion.div
  layoutId="hud-active-pill"
  className="absolute inset-0 rounded-md border border-accent/40 bg-surface shadow-xs dark:bg-stone-800"
  transition={{ type: "spring", stiffness: 380, damping: 30 }}
/>
```

### D. Architectural Grid Background Patterns

```css
.bg-archival-grid {
  background-image: radial-gradient(var(--border-strong) 1px, transparent 1px);
  background-size: 24px 24px;
}

.bg-dot-matrix {
  background-image: radial-gradient(rgba(194, 65, 12, 0.12) 1.2px, transparent 1.2px);
  background-size: 16px 16px;
}
```

---

## 5. Micro-Interactions & Motion Choreography

1. **Tactile Button Press:** On click/active state, buttons displace by `translate-x-0.5 translate-y-0.5` while removing box-shadow to simulate physical micro-switch actuation.
2. **Asymmetric Rotational Hover:** Badges and nav tabs apply `-rotate-1` or `rotate-2` on hover.
3. **Infinite Marquee Ticker Tape:** Smooth linear infinite scroll for telemetry announcements with hover/button pause state.
4. **Equalizer Audio Visualizer:** Equalizer bars with staggered CSS keyframe delays (`wave 0.8s ease-in-out infinite 0.1s`).

---

## 6. Application Redesign Strategy

When re-architecting pages across SFEIRDEX using this design system:

* **Home Page (`/`):** Combine the Deconstructed Grid Header with a multi-column bento catalog of episodes, featuring high-contrast index stamps and tag chips.
* **Calendar Page (`/calendar`):** Render session cards inside Swiss blueprint grid modules with exposed date timestamps (`2026.07.23 // 18:30`).
* **Search / Index (`/search`):** Real-time command-style filter table with hotkey badges (`⌘K`), category stamps (`CAT.01`), and audio preview controls.
* **Episode Detail (`/episodes/[id]`):** Cassette tape aesthetic with equalizer visualizers, speaker credits, transcript timeline, and AI summary highlights.

---

## 7. Version Control & Git Branch Mapping

* `concept-1-floating-hud-capsule`: Implementation of Concept 1 (Kinetic Floating Dock HUD)
* `concept-2-swiss-brutalist`: Implementation of Concept 2 (Swiss Deconstructed Grid & Archive Tape)
