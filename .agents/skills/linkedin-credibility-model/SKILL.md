---
name: linkedin-credibility-model
description: >-
  Data model and scoring rules for LinkedIn "Inferred Credibility Scores.csv" — long-format schema, topic
  canonicalisation, cluster rules, evidence strength and goal-gap priority. Use when parsing, merging,
  ranking, visualising or explaining credibility scores, or when changing
  projects/project-linkedin-credibility/ (decoder.js or linkedin-credibility-decoder.html).
---

# LinkedIn Credibility Scores — data model

Source of truth: `projects/project-linkedin-credibility/`.
- `decoder.js` — **all model + rendering logic** (one IIFE, no exports, no network, no storage), loaded
  `defer` by the page. The model functions (`canonicalSignal`, `normLabel`, `mergeTopics`,
  `CLUSTER_RULES`, `applyGoal`, `TOPIC_LEVERS`) live here, not in the HTML.
- `linkedin-credibility-decoder.html` — markup/shell only, plus one small pre-paint inline block that sets
  `data-theme` from `localStorage['cm-theme']`. Public URL: **`https://linkedin.carriemdesigns.com/`**
  (short domain in front of this page — the repo path is not a link you hand anyone; see §7.1).
- `sample-scores.csv` — the demo dataset (`SAMPLE_CSV_URL`, with `FALLBACK_SAMPLE_CSV` inlined in
  `decoder.js`). It is *data*, not a spec; if you change the sample, change both copies.

  It carries **4 Broad Category themes** as `Topic normalized score` rows *only* — `Music & Live Events`,
  `Brand & Business`, `Creator`, `AI-Native Practice` — plus 10 niche topics with the five human signals.
  The asymmetry is the point: a topic with a normalized score and **no** `CRED_SIGNALS` row is
  `kind: 'ambient'` (`hasCred`, `decoder.js:560`), which is what fills the card's `TOP BROAD CATEGORY`
  slot. Give a broad theme signal rows and it silently becomes a niche topic; drop its normalized row and
  the topic disappears entirely. The sample had **zero** broad rows for a while after the `.txt`→`.csv`
  rewrite and the card read `8 niche · 0 broad tags`, which looks like a bug but was missing data.

  Niche angles hang off the themes (`Voice AI & Audio Tools` → AI-Native Practice,
  `Creator Economy & Community` → Creator, `Thought Leadership` → Brand & Business, the EDM/touring topics
  → Music & Live Events). Keep new topics inside those four buckets so the cluster rollup stays legible.

---

## 1. What the raw export actually is

```
ScoreType, Topic, Category, Range, 2026-11-26, 2026-11-23, … (59 date columns)
Knowledge, Game Product Strategy, Validation and influence, 1-4 (integer), , ,3, , …
Notability, , Honors, 0-5 (integer), ,2, ,2, …
```

Four defects, all of which the model must correct — none are display bugs:

| Defect | Consequence |
| :--- | :--- |
| **Wide + sparse** — columns E..BK are snapshot dates, most cells blank | No row has the same shape; nothing sorts |
| **Label drift** — LinkedIn regenerates topic labels per export | One topic appears as 2–5 topics; renames look like new topics |
| **Notability has no topic** — column B is empty | Renders "untitled" in any viewer |
| **No target** — a score is meaningless alone | Cannot tell whether 1.09 is a problem |

Verified on a real export: 167 raw labels, of which 31 profile topics appeared on **exactly one**
snapshot — i.e. most "topics" were one-off labels, not tracked signals.

---

## 2. Target schema (long format)

One measurement per row. The tool accepts this **and** the raw wide export, auto-detected.

```
snapshot_date, subject_type, subject_id, subject_label, signal_key, value, scale
```

- `subject_type` — `profile` (person-level) or `topic`.
- `subject_id` — stable slug, never changes. This is the field that fixes duplicate topics.
- `subject_label` — display label, free to change. Labels are aliases of an id.
- `signal_key` — snake_case; normalise every incoming spelling through `canonicalSignal()`.

**Topic signals** (1–4): `role_scope`, `tenure`, `content_output`, `education`, `validation`,
plus `topic_normalized` for topics that have no human signals.

**Profile signals**: `tier` (1–4), `aggregated` (0–5), and 0–5 criteria — `honors`, `event_speaker`,
`media_recognition`, `institutional_credibility`, `academic_contributions`, `public_reach`,
`thought_leadership`, `visibility`, `organizational_influence`.

### The comparability trick
A topic's credibility score = **mean of the five human signals present on that date**, which lands on the
same 1–4 scale as `topic_normalized`. Both topic families then become one sortable column. Do not mix
`topic_score` (raw z-like, −5..+3) into that scale.

### profile vs ambient
A topic is `kind: 'profile'` if it has any human signal, else `'ambient'`. Profile topics are "what you are
known for"; ambient topics are background tags. Rank profile first, hide ambient by default, reveal with
the "show all" toggle. On a real export this is 34 profile vs 116 ambient — without the split, the
background tags drown the answer.

---

## 3. Canonicalisation (the duplicate fix)

`mergeTopics(rawTopics, manualMerges)` — union-find over three passes:

1. **Exact normalised identity.** `normLabel()`: lowercase → `&`→`and` → `[-_/]`→space → strip
   non-alphanumerics → drop stopwords (`and, for, the, a, an, of, in, to, with, your, my`) → collapse
   whitespace. Catches `Front-End` vs `Front-end`.
2. **Manual merges** the reader accepted from the suggestion list (`state.manualMerges`, in memory only).
3. **IDF-weighted Jaccard**, with a *tighter* threshold across cluster boundaries than inside one:

```js
weight(tok) = log((N + 1) / (df(tok) + 1)) + 0.1   // df = #topics containing tok
similarity  = Σ weight(shared) / Σ weight(union)
```

| Same cluster | Different cluster |
| :--- | :--- |
| auto-merge **≥ 0.48** | auto-merge **≥ 0.65** |
| suggestion **≥ 0.32** | suggestion **≥ 0.45** |

Cross-cluster pairs are allowed to merge (a label can land in the wrong bucket), but they need much more
lexical evidence to do it. Rare words (`regulated`, `wcag`, `native`, `designops`) dominate the score;
words every topic shares (`design`, `strategy`, `leadership`) contribute almost nothing. Light stemming
strips a trailing `s` (`workflows`→`workflow`) except after `ss`/`us`/`is`.

Below the auto-merge threshold a pair becomes a **suggestion, not a merge** — the "Duplicate Label Check"
card lists it with three actions: **Combine** (merge, keeping the higher-scoring label), **Swap** (merge,
keeping the other label), and **Keep separate** (record the decision). A bulk "Use your recommendations
(n)" button applies every pending suggestion at once. Guessing is worse than asking.

Calibration from real data:

| Pair | Result |
| :--- | :--- |
| `AI-Native UX Workflows` ~ `AI-Native Workflow Design` | merges |
| `UX Design for Regulated Industries` ~ `…Regulated Markets` | merges |
| `Product Design Leadership` ~ `B2B Product Design Leadership` | merges (cross-cluster, high score) |
| `Product Design Leadership` ~ `Product Design & UX Strategy` | **stays separate** (correct — different ideas) |
| `Design Operations (DesignOps)` ~ `Design Operations & Team Management` | suggestion, not merge |

Canonical label = member with the most snapshots (tie → longest). Merged points on the same date are
averaged; signals are shallow-merged.

> **Verify thresholds before quoting them.** They have been tuned more than once. Grep the source:
> `grep -n 'score >= 0' projects/project-linkedin-credibility/decoder.js`

---

## 4. Cluster rules

Ordered, **first match wins**, tested against `normLabel(label)` (`CLUSTER_RULES` in `decoder.js`).
Order matters: `ai` first so "AI Native …" never falls through to
`craft` / `strategy`; `music` before `creative` because `edm` / `audio` / `live events` would otherwise hit
`creative`'s `media`; `regulated` before `b2b` and `health`; `b2b` before `leadership` so "B2B Product
Design Leadership" lands in B2B.

```
ai → music → regulated → b2b → systems → craft → engineering → leadership → teaching → strategy → product → creative → other
```

Current labels, in that order: AI-Native Practice · Music & Live Events · Regulated & Compliance ·
B2B & Platform · Systems & Service Design · Research, A11y & Craft · Engineering & Web · Design Leadership
& Ops · Facilitation & Teaching · Product & UX Strategy · Product & UX Craft · Creator, Brand & Business ·
Background Knowledge (`test: null`, the catch-all).

Keep this list in sync with the code — three of these names have already drifted once (`Research/A11y`
gained a comma, `Creative & Brand` became `Creator, Brand & Business`, and `Music & Live Events` was
inserted after `ai`). Check with
`grep -rn 'CLUSTER_RULES' -A 14 projects/project-linkedin-credibility/` before trusting this section.

Clusters are a display aid, not ground truth — they reduce 150 rows to ~10 bars. A few assignments are
approximate (`Thought Leadership` → Design Leadership & Ops via the word "leadership").

---

## 5. Evidence strength and staleness

`snapshots = number of distinct dates with a value`

| Snapshots | `stability` | Chip label | Confidence multiplier |
| :--- | :--- | :--- | :--- |
| 0 | `unscored` | "no signal" | 1.4 (biggest gap: you want it, there is no signal) |
| 1 | `provisional` | "Seen once" | 0.6 if a goal target, else 0.2 |
| 2–4 | `emerging` | "Seen 2–4 exports" | 0.85 |
| 5+ | `established` | "Seen 5+ exports" | 1.0 |

Chips show the human phrase from `stabilityShort`, never the raw enum. This is what stops a rename from
masquerading as growth, and stops a one-off tag from outranking a proven strength.

**Staleness.** Once the file has ≥ 4 snapshot dates, a topic is `stale` when its `latestDate` is not among
the **last 3** dates. Stale topics are hidden from the action list and gap table by default, carry
`recency = 0.35` in priority, and surface in a separate `<details class="disclosure">` "Stale / Legacy
Topics" panel where the reader can un-stale them individually (`state.unStaled`). Do not silently drop
them — a dormant strength is different from a wrong one.

`nicheTotal` = sum of the five human signals (max 20), shown next to the strongest topic in the KPI strip.
It answers "how deep is my best niche", which a mean hides.

---

## 6. Goal model and priority

```js
// gap: unscored topics are measured from the floor of the scale
gap = t.unscored ? targetLevel - 1 : max(0, targetLevel - t.latest)

// weight: how much this topic matters given the focus
weight = pivot:   isTarget ? 2   : (latest >= 3.2 ? 0.25 : 0.35)
         deepen:  isTarget ? 1.5 : (latest >= 3.0 ? 1.00 : 0.15)
         elevate: isTarget ? 1.5 : (latest >= 2.8 ? 0.75 : 0.35)

// confidence: how much evidence backs it
confidence = unscored    ? 1.4
           : provisional ? (isTarget ? 0.6 : 0.2)
           : emerging    ? 0.85
           : 1

recency  = t.stale ? 0.35 : 1
priority = gap × weight × confidence × recency
```

The `pivot` weights encode the actual strategy: a legacy topic you already score well on is worth almost
nothing to grow (0.25) — reference it, don't feed it. A goal target is worth 2×. A `provisional` non-target
is nearly worthless (0.2) because one snapshot is not evidence.

Target levels offered: **3.0 Credible / 3.5 Recognized / 3.8 Go-to**. Default 3.5.

**Target resolution** (`applyGoal`), in order: exact normalised id → substring either direction →
`TARGET_ALIASES` token bridge (`artificial intelligence` → `ai`, `user experience` → `ux`), picking the
highest-scoring candidate. Unresolved targets become synthetic `unscored` topics — which is the correct
answer, not an error: "you want to be known for Voice AI and LinkedIn has no signal for it" is the
largest actionable gap in the file.

**Next move** = `TOPIC_LEVERS[weakestSignal]` where weakest = lowest of the five human signals on the
latest date. One lever per signal, e.g. `validation` → "Get one third-party receipt: a podcast quote, a
guest workshop, or a conference slot." Profile signals get their own `PROFILE_LEVERS` map.

> Weights and thresholds are the tunable part of the model. If you change them, update this table **and**
> the matching constants in `decoder.js` (`applyGoal`) — the numbers above are transcribed from there.

---

## 7. Invariants

1. Every rendered label passes through `esc()` — labels come from a user-supplied CSV.
2. Dates are compared as ISO strings and **sorted ascending** before taking first/latest. The original
   bug was `latest = nonBlank[0]`, which assumed newest-first columns.
3. `latest`/`first` are per canonical topic, computed after merging, never per raw label.
4. Both input formats must produce an identical model. Verify after any parser change.
5. Nothing persists: no `localStorage`, no network, no upload. Manual merges live in memory only.
6. Both exported artifacts carry the **short domain**, never the repo path (§7.1).

### 7.1 Public URL and exported artifacts

The tool is published at `https://linkedin.carriemdesigns.com/` while the page stays at
`projects/project-linkedin-credibility/linkedin-credibility-decoder.html`. The short domain is a host or
redirect, not a move, so the long path still works — which is exactly why it silently leaks back in. Two
things a visitor takes away name the URL, and both must show the short domain:

| Artifact | What it must say | Rendered by |
| :--- | :--- | :--- |
| Snapshot PNG footer (the preview + the download) | `linkedin.carriemdesigns.com` | `renderSharePreview()` |
| "Try yours:" line in the post text | `https://linkedin.carriemdesigns.com/?utm_source=carriemdesigns` | `shareLines` |

Guard after touching the share step:

```bash
cd projects/project-linkedin-credibility
grep -n 'carriemdesigns\.com' decoder.js linkedin-credibility-decoder.html
```

Any `carriemdesigns.com/projects/…` hit is a regression. The `og:image` for the unfurl is a capture of the
same canvas (`assets/media/og/linkedin-credibility-snapshot.png`), so a change to the footer invalidates that
PNG too — regenerate it per the design-system skill §2.1.

> The share text is a template, not data. Editing `shareLines` changes what every visitor posts; keep the
> claim in it ("100% private", "zero data leaves your device") true of the code before changing the words.

---

## 8. Verification harness

`decoder.js` is one IIFE with no exports, so test it with a DOM stub rather than by clicking. Since it is
a real file (not an inline block any more), the first step is just a syntax check:

```bash
cd projects/project-linkedin-credibility
node --check decoder.js
```

Then in a Node harness, read `decoder.js` and evaluate it with a stubbed global scope: stub
`document.getElementById` (cache fake elements with `innerHTML`, `textContent`, `value`, `dataset`,
**`style`**, `setAttribute`, `addEventListener`), `document.querySelector` for
`input[name="primary-focus"]:checked`, plus `window.matchMedia`, `localStorage`, `navigator.clipboard`,
`fetch` (the sample CSV is fetched from `SAMPLE_CSV_URL`, so either stub it or rely on
`FALLBACK_SAMPLE_CSV`). Pre-seed the input elements with the markup's default values, then expose
internals by string-replacing the init line **with a multi-line anchor** — a single-line anchor will match
inside a handler:

```js
code = code.replace('  renderScorecard();\n  readGoal();',
                    '  global.__api = { loadCsv, state, goal };\n  renderScorecard();\n  readGoal();');
```

Load the raw wide CSV and the long-format conversion of the same file and assert both give the same
`topics.length`, `profile.length` and median.

Two harness traps that cost real time:
- **`style` and canvas.** Every real element has `.style`, and `renderSharePreview()` needs
  `canvas.getContext('2d')`. Omit either and you get a `TypeError` that looks like a product bug but is a
  stub bug.
- **A stub that auto-creates every id hides missing markup.** To catch "JS references an id the HTML no
  longer has", build the stub from the ids actually present (`grep '\bid="'`) and return `null` otherwise.

**Visual check** (headless Chrome is at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`):

```bash
--headless=new --disable-gpu --virtual-time-budget=5000 --window-size=1440,8600 --screenshot=out.png "file://$PWD/page.html"
```

**Serve the tool over HTTP, not `file://`.** Since the demo dataset moved to `sample-scores.csv` and is
loaded with `fetch(SAMPLE_CSV_URL)`, a `file://` capture silently falls back to the shorter
`FALLBACK_SAMPLE_CSV` — fewer topics, no Broad Category rows — so the screenshot looks like a model bug
that isn't one. Use `python3 -m http.server` and hit `http://localhost:<port>/…`.

Headless follows the OS theme, so to force light mode write a temp copy of the page with
`: (prefersDark ? 'dark' : 'light')` replaced by `: 'light'`, screenshot it, then delete it.

**Checking JS-populated fields.** `--dump-dom` does **not** serialize `<textarea>.value` or other
properties, so a correctly filled prompt reads as empty and looks like a crash. Append a probe that copies
what you care about into the DOM, then read it from the dump:

```html
<script>
  window.addEventListener('load', function () {
    var d = document.createElement('div');
    d.id = 'probe-out';
    d.textContent = 'PROBE ' + ['positioning-prompt-output', 'evaluator-prompt-output']
      .map(function (id) { var el = document.getElementById(id); return id + '=' + (el ? el.value.length : 'MISSING'); })
      .join(' | ') + ' | errors=' + (window.__errs || []).length;
    document.body.appendChild(d);
  });
  window.__errs = [];
  window.addEventListener('error', function (e) { window.__errs.push(e.message); });
</script>
```

**Structure check:** parse the HTML with `html.parser`, stripping `<script>` bodies first (template
literals break naive tag matching), and assert an empty tag stack, no duplicate `id`s, and that every
`getElementById('x')` target exists in the markup.

**Analytics tagging.** Every control on the tool carries a `data-analytics` label — `csv_upload_open`,
`csv_paste_toggle`, `csv_parse_pasted`, `csv_sample_load`, `snapshot_*`, `prompt_*`, `goal_*`, `action_*`,
`dup_*`, `stale_*`, `ai_*`, `score_rate` — plus `data-analytics-status` where a success/fail outcome
exists. Labels are authored in the markup and are never derived from CSV rows, topic labels or anything
the visitor typed: the shared bridge sends only the label, `location.pathname`, the referrer host,
active time and scroll depth. When you add a control, tag it — an untagged control is invisible in
reports. Conventions and the gated loader are in the design-system skill, §6.2.

---

## 9. Known limits — say these out loud rather than hiding them

- The similarity threshold is a heuristic. Distinct ideas that share vocabulary can merge; the merge
  suggestion list exists to catch the reverse case, not this one.
- Cluster assignment is regex, so a topic can land in a defensible-but-odd bucket.
- The five human signals are averaged with equal weight; LinkedIn does not publish its actual formula.
  Treat every number as directional, never as a grade.
- A topic seen once is not a trend. The UI must keep saying so.
