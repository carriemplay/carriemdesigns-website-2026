---
name: carriem-website-design-system
description: >-
  Design tokens, component patterns, tool-page (decoder) surface, responsive breakpoints and WCAG AA
  rules for Carrie Mah's portfolio site. Use whenever building, modifying, styling or refactoring any
  page, component or stylesheet in carriemdesigns-website-2026 — including the interactive tool pages.
---

# Carrie M Designs: Web Design System & Implementation Guide

Token names below are copied from `styles.css` (`:root`) and `projects/project-linkedin-credibility/decoder.css`
(`.tool-shell`). **Never invent a token.** If you need a value that is not listed, add a token to the
relevant block rather than hardcoding a number.

> Historical note: earlier revisions of this skill documented `--space-4: 4px`, `--space-24`, `--bg-page`,
> `--text-color`, `--font-heading`, `--border-dark-blue`. **None of those exist.** They were never defined in
> any stylesheet, so CSS written against them silently failed. Use the table below.

---

## 1. Tokens — `styles.css` `:root`

### Surfaces & ink
| Token | Value | Use |
| :--- | :--- | :--- |
| `--bg-paper` | `#faf9f5` | Page canvas |
| `--surface-white` | `#ffffff` | Primary card surface |
| `--bg-ice` | `#f0fbff` | Soft blue section wash |
| `--bg-cyan` | `#cef8fd` | Stronger cyan wash |
| `--surface-accent` | `#eafdff` | Accent / facts card |
| `--surface-placeholder` | `#e4f8f1` | Image placeholders |
| `--grid-line` | `rgba(216,214,208,.55)` | Decorative grid |
| `--grid-line-subtle` | `rgba(218,217,213,.3)` | Fainter grid variant |
| `--ink-primary` | `#1f2427` | Body + heading ink (AAA on light) |
| `--ink-body` | `#35383a` | Long-form body copy |
| `--ink-muted` | `#4b565d` | Metadata, captions |
| `--brand-primary` | `#084887` | Links, primary buttons, accents |
| `--brand-primary-hover` | `#063b70` | Hover |
| `--brand-aqua` | `#80dfe8` | Hard-offset shadows, highlights |
| `--border-subtle` | `#d8d6d0` | Hairlines |
| `--danger` | `#c83e37` | Errors |
| `--state-disabled` | `var(--ink-muted)` | Disabled controls |
| `--callout-bg` / `--callout-border` | `#defbfe` / `#80dfe8` | Callouts |

### Type
| Token | Value | Roles |
| :--- | :--- | :--- |
| `--font-display` | `'Poppins'` | Headings, labels, numerals in UI chrome |
| `--font-body` | `'Inter'` | Body copy |
| `--font-note` | `'Caveat'` | Handwritten annotations |
| `--font-mono` | system mono | Code, CSV, scores |
| `--text-2xs` | `11px` | Chips, micro captions |
| `--text-xs` | `12px` | Metadata, table cells |
| `--text-sm` | `14px` | Secondary body, card copy |
| `--text-base` | `16px` | Body |
| `--text-lg` | `18px` | Lead paragraphs, card titles |
| `--text-xl` | `20px` | Small section titles |
| `--text-2xl` | `24px` | Case study titles, KPI values |
| `--text-3xl` | `32px` | Section headings |
| `--text-4xl` | `40px` | Hero H1 |
| `--text-5xl` / `--text-6xl` | `56px` / `64px` | Deck / display |
| `--leading-none` … `--leading-relaxed` | `1.1` … `1.6` | Line heights |

### Spacing — 4pt grid, numeric suffix is the *pixel* value
| Token | Px | Token | Px |
| :--- | :--- | :--- | :--- |
| `--space-0-25` | 2 | `--space-3` | 24 |
| `--space-0-5` | 4 | `--space-4` | 32 |
| `--space-1` | 8 | `--space-5` | 40 |
| `--space-1-5` | 12 | `--space-6` | 48 |
| `--space-2` | 16 | `--space-8` | 64 |
| `--space-2-5` | 20 | `--space-10` | 80 |

`--space-2` is the workhorse gap; `--space-3` is the standard grid gap; `--space-4`+ is card padding.

### Radii, borders, elevation, layout
- Radii: `--radius-xs` 4, `--radius-sm` 6, `--radius-default` 8, `--radius-pill` 9999.
- Borders: `--border-card` (3px), `--border-control` (2px), `--border-thin` (1px) — all `solid var(--ink-primary)`.
- Shadows are **hard offsets, no blur**: `--shadow-xs` 4px, `--shadow-sm` 6px, `--shadow-md` 8px,
  `--shadow-lg` 12px, all `Npx Npx 0px var(--brand-aqua)`, with matching `-hover` / `-active` variants
  and `--shadow-note-dark`. They shrink at `max-width: 767px` automatically.
- Layout: `--container-max` 1200, `--deck-max` 1280, `--header-height` 76, `--transition-fast`,
  `--deck-controls-offset` 76px (bottom clearance for the deck control bar).

---

## 2. Tool pages — the `.tool-shell` surface

Interactive tools (e.g. `projects/project-linkedin-credibility/`) do **not** use the paper palette.
`<body class="tool-shell">` scopes a second token set in `decoder.css` and re-maps the shared tokens so
header, footer, `.pill` and form controls inherit automatically.

```css
--tool-bg / --tool-surface / --tool-surface-sunken   /* canvas, card, inset */
--tool-surface-tint / -strong                        /* aqua washes */
--tool-ink / --tool-ink-secondary / --tool-ink-muted
--tool-border / --tool-border-strong                 /* hairline / control */
--tool-accent / --tool-focus                         /* links, focus ring */
--tool-primary-bg / -hover / --tool-primary-ink      /* primary button */
--tool-shadow                                        /* soft, blurred */
--tool-radius-lg / -md / -sm                         /* 18 / 12 / 10 */
```

**Rules for tool components**
1. Style with `--tool-*` (surfaces, ink, borders) and the shared `--space-*` / `--text-*` / `--font-*` scales.
   Do not hardcode `#ffffff` / `#1d1d1f` — it breaks dark mode.
2. Tints that need to adapt per theme use
   `color-mix(in srgb, <hue> N%, var(--tool-surface))` rather than a fixed hex.
3. Dark mode is `:root[data-theme="dark"] .tool-shell`. The theme is resolved pre-paint by an inline
   `<script>` in `<head>` reading `localStorage['cm-theme']`, then toggled by `#theme-toggle`
   (`aria-pressed` + label swap). Any new tool page must include both.
4. Focus is already handled globally by `.tool-shell :focus-visible` (3px `--tool-focus`). Don't re-add it
   unless the element opts out of outline.

---

## 3. Component inventory

### 3.1 Marketing pages (`styles.css`)

Grouped by role. All names verified against the stylesheet.

| Role | Classes |
| :--- | :--- |
| Layout | `.container`, `.section`, `.section--first`, `.section--hero`, `.section-header`, `.section-header__copy`, `.section-h2`, `.lead-copy`, `.cards-3col`, `.stats-grid`, `.capabilities-grid`, `.philosophy-group` |
| Hero | `.hero-grid`, `.hero-copy`, `.hero-h1`, `.hero-subhead`, `.hero-eyebrow`, `.hero-scroll`, `.hero-portraits`, `.hero-portrait-card`, `.hero-portrait-card--secondary` |
| Type | `.card-h3`, `.eyebrow`, `.eyebrow-dot`, `.note-caption`, `.underline-accent`, `.underline-accent__svg`, `.sr-only` |
| Buttons | `.btn`, `.btn--primary`, `.btn--secondary`, `.btn--tertiary`, `.btn--compact`, `.btn--icon`, `.btn-group`, `.btn__arrow` |
| Cards | `.stat-card` (+`__value`/`__desc`), `.principle-card` (+`--tenet`), `.philosophy-group` (+`__label`/`__cta`), `.philosophy-cta`, `.testimonial-card` (+`__quote`/`__author`/`__name`/`__role`), `.testimonials-grid` |
| Case studies | `.case-study-stack`, `.case-card`, `.case-card--fortis`, `.case-card__visual`, `.case-card__content`, `.case-card__eyebrow`, `.case-card__hook`, `.case-card__mat`, `.case-card__bullets`, `.case-card__caption` |
| Capabilities | `.capabilities-block`, `.capabilities-grid`, `.capability-card` (+`__title`/`__list`) |
| Polaroids | `.polaroid-grid`, `.polaroid-card` |
| About | `.about-intro-card` (+`__text`), `.about-narrative`, `.about-list`, `.about-community-card`, `.about-ctas` |
| Contact | `.contact-section`, `.contact-card` (+`__header`), `.contact-form` |
| Media | `.media-frame`, `.media-frame--16x9`, `--1x1`, `--4x3`, `--border`, `.media-frame__img`, `__video`, `__placeholder`, `__alt`, `__icon`, `__path` |
| Forms | `.form-field`, `.form-label`, `.form-input`, `.form-textarea`, `.form-error`, `.form-feedback` |
| Chrome | `.site-header` (+`__inner`/`__standard`/`__deck`), `.site-nav__list`, `.site-nav__link`, `.menu-toggle`, `.brand-lockup` (+`__favicon`/`__text`/`__title`/`__subtitle`), `.site-footer` (+`__inner`/`__links`/`__roles`/`__roles-label`/`__signoff`), `.pill`, `.pill--cyan`, `.pill-list`, `.skip-link`, `.deck-switcher`, `.deck-back-link` |
| Backgrounds | `.bg-graph-paper`, `.bg-ice`, `.bg-white`, `.paper-note-link` |

### 3.2 Tool pages (`decoder.css`)

Reuse these before writing new CSS. Sections in the file: 1 tokens · 2 shared chrome · 3 theme toggle ·
4 page shell · 5 step 01 upload · 6 step 02 dashboard · 7 step 03 positioning · 8 step 04 rubric ·
8b disclosure · 9 utility & responsive. Note the page now runs five steps, while `decoder.css` groups
their styles into four step sections — put new step styles in the nearest matching section rather than
appending a new one.

> **This inventory churns.** The tool CSS has been refactored repeatedly (e.g. `.action-row__chips` and
> `.action-row__scores` were replaced by `__title-group` / `__stats` / `__stat`). Before relying on a class
> name, run the check at the end of this section rather than trusting the table.

| Component | Classes | Notes |
| :--- | :--- | :--- |
| Page shell | `.tool-hero`, `.decoder-hero__copy`, `.decoder-hero__top`, `.decoder-hero__title`, `.decoder-hero__meta`, `.step-badge`, `.urgency-banner`, `.tool-notice` | Section rhythm lives here |
| Step nav | `.step-subnav`, `.step-subnav__list`, `.segmented-control`, `.segmented-control__btn`, `.segmented-control__label`, `.filter-toggle`, `.control-bar` | In-page step jumping |
| Walkthrough | `.mockup-grid`, `.mockup-card`, `.ui-window`, `.ui-window__bar`, `.ui-dot`, `.ui-crumb(--active/--muted)`, `.ui-radio(--picked/--avoid)` | Fake browser chrome |
| Upload | `.upload-panel`, `.dropzone`, `.dropzone__title`, `.dropzone__hint`, `.form-select`, `.form-textarea`, `.prompt-output`, `.step3-textarea` | `.is-dragover` is the drag state |
| Cards | `.dash-card`, `.pillar-card`, `.references-card`, `.bento-dashboard`, `.strategy-grid`, `.pillars-grid` | `.bento-dashboard` = `1fr 1.15fr`, stacks at 991px |
| **Disclosure** | `.disclosure`, `.disclosure__summary` | Native `<details>`; custom chevron via `::after`, rotates on `[open]`. Inner `.dash-card` is flattened to avoid a double frame. Used top-level and nested (a disclosure inside a disclosure) |
| **KPI strip** | `.kpi-grid`, `.kpi-tile`, `.kpi-tile__label`, `.kpi-tile__value`, `.kpi-tile__meta` | 4-up → 2-up at 991px → 1-up at 600px |
| **Bar + target** | `.metric-list`, `.metric-row`, `.metric-row__header`, `.metric-row__label`, `.metric-row__meta`, `.progress-track`, `.progress-fill(--aqua)`, `.delta-pill(--up)` | |
| **Cluster rollup** | `.cluster-list`, `.cluster-row`, `.cluster-row__label`, `.cluster-row__value`, `.cluster-row__track`, `.target-tick` | `.target-tick` is an absolutely positioned 2px `--tool-ink` line marking the goal |
| **Status chips** | `.chip`, `.chip--provisional`, `.chip--emerging`, `.chip--established`, `.chip--unscored` | Amber / pale aqua / aqua / dashed outline. Labels come from a `stabilityShort` map — chips show "Seen once", not "provisional" |
| **Action rows** | `.action-list`, `.action-row`, `.action-row__head`, `.action-row__title-group`, `.action-row__title`, `.action-row__stats`, `.action-row__stat-group`, `.action-row__stat`, `.action-row__stat-label`, `.action-row__lever`, `.action-row__lever-label`, `.alias-note` | One prioritised recommendation per row |
| **Gap table** | `.table-scroll`, `.gap-table`, `.gap-table td.num` | Wrap in `.table-scroll` for horizontal overflow |
| **Explainers** | `.model-note` (2-col `<ul>`), `.muted-copy`, `.body-copy` | `.model-note strong` is `display:block` |
| Duplicates / stale | `.dup-list`, `.dup-group`, `.dup-group__title`, `.dup-group__list`, `.dup-group__actions` | Shared by the duplicate check and the stale-topic report |
| Scoring | `.scorecard-list`, `.scorecard-item`, `.scorecard-item__top`, `.scorecard-item__name`, `.scorecard-item__hint`, `.score-pills`, `.score-btn`, `.verdict-box`, `.verdict-box__score` | `.score-btn` is 32×32 |
| Chrome | `.theme-toggle`, `.theme-toggle__icon(--sun)`, `.references-list`, `.tier-banner`, `.tier-banner__label`, `.tier-banner__delta`, `.tier-banner__score`, `.compact-grid`, `.compact-row`, `.compact-row__text`, `.compact-item` | |

**Two-way drift check.** Markup without CSS and CSS without markup are both bugs. Run:

```bash
cd projects/project-linkedin-credibility
comm -23 \
  <(grep -oE '^\.[a-z0-9_-]+(__[a-z0-9-]+)?(--[a-z0-9-]+)?' decoder.css | sed 's/^\.//' | sort -u) \
  <(grep -oE '[a-z0-9_-]+(__[a-z0-9-]+)?(--[a-z0-9-]+)?' linkedin-credibility-decoder.html | sort -u)
```

Reading the output:
- **True positives** are real dead CSS (e.g. `.body-copy`, `.form-select` after the Step 3 refactor).
- **False positives** are modifiers interpolated in JS — `chip--${t.stability}` only ever appears in the
  markup as `chip--`, so `chip--provisional` / `--emerging` / `--established` are always reported. Confirm
  by reading the render function.
- `__`/`--` fragments written as shorthand inside this skill (`` `--1x1` ``, `` `--tenet` ``) are BEM
  modifiers, not tokens.

Delete dead rules rather than leaving them "just in case" — the guard patterns above are cheap, but a
stylesheet full of rules nobody applies makes the next refactor harder to read.

### 3.3 Portfolio gate & deck (`portfolio.css`, loaded after `styles.css`)

`portfolio.css` is scoped to `portfolio.html` only. Sections: 14 password gate · 15 deck reader ·
16 keyboard focus · 17 print. It also owns the two-column gate layout and the paper-note cluster.

| Role | Classes | Notes |
| :--- | :--- | :--- |
| Gate shell | `.gate-page`, `.gate-layout`, `.gate-content`, `.gate-divider`, `.gate-secondary` | `.gate-page` is `min-height: calc(100vh - var(--header-height))`; `.gate-layout` is `1.25fr 1fr`, stacks at 991px |
| Gate type | `.gate-h1` | Defined in **`styles.css`** (≈ line 290, with a 767px override), not in `portfolio.css` — look there first |
| Gate form | `.gate-form`, `.gate-form__row`, `.gate-input`, `.gate-error` | `.gate-form__row` goes column at 767px. `#gate-error` is **plain content**; `#gate-error-announce` is the sr-only live region (see §4.6) |
| Notes cluster | `.notes-cluster`, `.paper-note`, `.paper-note--1/--2/--3`, `.paper-note--3-wrap`, `.paper-note-link` | Rotated notes via `transform`; `.paper-note-link` must stay `display: inline-block` (see §7) |
| Deck chrome | `.deck-controls`, `.deck-controls__left/__center/__nav`, `.deck-scrubber` | Bottom bar; clearance via `--deck-controls-offset` |
| Deck content | `.before-after`, `.before-after__*`, `.metadata-rail`, `.meta-col`, `.anchor-callout`, `.more-toggle`, `.more-drawer` | Rendered from the decrypted payload, not hand-written in `portfolio.html` |

**The deck body is encrypted.** All case-study copy lives in `assets/data/slides.enc.json`
(AES-256-GCM, PBKDF2-SHA256 600k iterations). It cannot be read, grepped, copy-audited, or restyled
without `PORTFOLIO_PASSWORD`. Do not claim a deck-content fix is possible from the repo alone: edit the
plaintext source and re-run `scripts/encrypt-slides.mjs <plaintext.html>`. Note that `portfolio.html`
contains only the gate and the deck *shell* — a "Nutrien case study link" does not exist there. Nutrien
appears once, as a `<button class="deck-tab">` in the header.

---

## 4. WCAG 2.1 AA requirements

1. **Alt text (1.1.1)** — every non-decorative image gets a concise description.
   `alt="Compliance SDK user flows, configuration panels, and verification screens for Fortis Games"`.
2. **Decorative glyphs (1.1.1)** — emoji or icon spans paired with text take `aria-hidden="true"`.
   External-link arrows need `<span class="sr-only"> (opens in a new tab)</span>`.
3. **Landmarks (1.3.1)** — `<main id="main-content" tabindex="-1">` between `<header>` and `<footer>`,
   preceded by `.skip-link`.
4. **Focus (2.4.7)** — visible `:focus-visible` outline, minimum 2px `--brand-primary` (site) or
   `--tool-focus` (tool), `outline-offset: 2px`–`4px`.
   **Portfolio exception:** `portfolio.css` §16 replaces the global 3px ring — controls get a 2px
   `--ink-primary` ring, nav items get a `--bg-cyan` tint + 3px bottom rule and **no** side borders or box
   outline. Keep those overrides in that one section.
5. **Name/role/value (4.1.2)** — bars need `role="progressbar"` with `aria-valuemin` / `-max` / `-now` /
   `-valuetext`; icon-only buttons need `aria-label`; toggles need `aria-pressed`.
6. **Live regions (4.1.3)** — this rule is easy to get subtly wrong. The reference
   implementation is the portfolio password gate (`portfolio.html` + `script.js`).

   **Never put interactive controls inside a live region** — the reader re-announces them. If the status
   message needs a link, split it into two elements:

   ```html
   <!-- Visible message: plain content, NOT a live region. Its link is a normal tab stop. -->
   <p id="gate-error" class="gate-error" hidden>Incorrect password. Check your invite or
     <a href="mailto:…">email me for the password</a>.</p>

   <!-- Dedicated live region: always present, plain text only, no controls. -->
   <p id="gate-error-announce" class="sr-only" role="status" aria-live="polite"></p>
   ```

   Four rules that follow from this:
   - **The live region must never be `hidden` or `display: none`.** Either drops it from the accessibility
     tree, so the mutation is never announced. Keep it permanently in the DOM and only change its
     `textContent`. `.sr-only` is safe because it uses `clip: rect(0,0,0,0)`, not `display: none`.
   - **Do not put `aria-live="polite"` on `role="alert"`.** `alert` already implies
     `aria-live="assertive"` and `aria-atomic="true"`; the explicit `polite` is silently overridden.
     If you want polite, use `role="status"`.
   - **Repeating the same string is not a mutation.** Assistive tech announces on *change*, so showing the
     same short message on attempt 3 after attempt 2 announces nothing. Clear `textContent = ''` first,
     then set the message on the next tick (`setTimeout(…, 0)`). Track the pending timer and `clearTimeout`
     it, or a stale message can be resurrected.
   - **Escalation is by attempt count.** The gate announces the full sentence on the first failure and a
     shortened one on every failure after (`GATE_ERROR_FULL` / `GATE_ERROR_SHORT` in `script.js`). Reset
     the counter on success only — not on `input`, or a user who retypes gets the long message forever.
7. **Reduced motion (2.3.3)** — both stylesheets carry `@media (prefers-reduced-motion: reduce)`.
   Keep the block; add new animation to it, never outside it.
8. **Hover on touch (2.5.1 / best practice)** — guard every `:hover` transform or shadow with
   `@media (hover: hover) and (pointer: fine)`. Without it a tap leaves the element stuck in its hover
   state on iOS. This is the established pattern in `styles.css` (`.menu-toggle`, `.brand-lockup`,
   `.hero-portrait-card--secondary`); follow it for any new hover effect.
9. **Contrast** — body ink on surfaces is AAA. Muted text is AA at `--text-sm` and up; do not use
   `--tool-ink-muted` for text below 12px unless it is decorative.

---

## 5. Breakpoints

Two systems coexist — pick by page type. Only these widths exist in the codebase:

**Marketing pages (`styles.css`)** — `991px` and `767px` only.
- `991px`: two-column grids collapse to `1fr`.
- `767px`: mobile — padding, single-column hero, stacked testimonial/date rows, smaller `--shadow-*`.

**Tool pages (`decoder.css`)** — `991px`, `767px`, `700px`, `600px`.
- `991px`: `.bento-dashboard` / `.strategy-grid` (2-col `1fr 1.15fr`) → `1fr`; `.kpi-grid` 4-up → 2-up.
- `767px`: mobile spacing.
- `700px`: compact control rows.
- `600px`: `.kpi-grid` → 1-up.

> Earlier revisions of this skill described a `1034px → 880px → 780px → 768px` cascade. Those queries are
> not in `styles.css` and never were. Use 991 / 767.

Stacking rules of thumb:
- Multi-column grids collapse to `1fr` at 991px.
- `--shadow-*` already shrink below 767px; don't override them per-component.
- Tables never wrap — wrap them in `.table-scroll`.
- Numerals in UI chrome use `--font-mono` so columns align.
- Add new tool breakpoints only at the four widths above.

---

## 6. Shared chrome, icons & persisted state

**Header/footer are single-source.** Markup lives only in `header.html` / `footer.html`; pages mount them
with `<div data-include="header.html"></div>`. `script.js` renders them cache-first from
`sessionStorage` (`carriemah_partial_v1:<src>`), then revalidates and swaps in place (the mounted root
carries `data-partial-src`). Never paste a second copy into a page — edit the partial.

**Navigation must feel instant.** `html` uses `scroll-behavior: auto`; do not re-add a global smooth
scroll (it animates hash/anchored nav and reads as a delay). Smooth scrolling is opt-in per interaction
via `scrollIntoView({ behavior: 'smooth' })`.

**Icon geometry.** An inline SVG must render 1:1 with its `viewBox` and use **even** stroke widths on
**integer** coordinates: `viewBox="0 0 26 26"` at `26px`, `stroke-width="2"`, `y="7 13 19"`. A 24-unit
viewBox at 26px scales by 1.083×, turning a 2.5 stroke into ~2.71px and putting every edge on a
fractional pixel — the hamburger rendered blurry. All four header variants (`header.html`,
`projects.html`, `portfolio.html`, the tool page) carry the same 26/26 hamburger; keep them identical.

**Mobile tap targets.** `.menu-toggle` is 48×48 with a 26px icon at ≤767px; `.site-nav__link` is ≥48px
tall with 8px gaps and 12px inline padding. Do not shrink below 48px.

**Portfolio deck state.** The bottom scrubber is always 1-based (`01, 02, 03`, helper
`formatSlideNumber`). Position persists in the URL hash as `#<deck-slug>/<slide>` (1-based) plus
`sessionStorage['carriemah_portfolio_position_v1']`; the hash wins on load. The passphrase is kept
tab-scoped in `carriemah_portfolio_session_password` so a refresh restores the deck instead of the gate.

---

## 7. Layout, spacing & copy conventions

### 7.1 Vertical padding on an inline element does nothing

`padding-block` on a non-replaced **inline** element does not affect line layout. It renders, but it
overlaps neighbours and never reserves space. This silently broke `.paper-note-link`, which carried
`padding: var(--space-3)` while still inline: 24px bled up into the rotated note above and inflated the
cluster's bottom edge.

```css
/* wrong — inline, so the vertical padding is a lie */
.paper-note-link { padding: var(--space-3); }

/* right — reserve the space for real */
.paper-note-link { display: inline-block; padding: var(--space-1) var(--space-2); }
```

Check any rule that sets `padding` on an `<a>`, `<span>`, `<em>` or `<strong>` without also setting
`display`.

### 7.2 Scroll containers must not use plain `flex-end`

`justify-content: flex-end` plus `overflow-x: auto` makes the **leading** items permanently unreachable —
`scrollLeft` cannot go negative, so the first tab or card can never be scrolled into view. Use the `safe`
keyword, which falls back to `flex-start` exactly when overflow would clip:

```css
.deck-switcher { justify-content: safe flex-end; overflow-x: auto; }
```

### 7.3 Budget the visual gap, not each margin

Stacked box spacing multiplies. A card with `padding-bottom: 32px` followed by a grid with
`margin-top: 48px` reads as an **80px** gap, not 48. Likewise the last `.section` on a page contributes
`padding-block: 80px` *on top of* the footer's `padding-block: 48px` — 128px of dead paper at the page end.

When a gap looks wrong, measure the sum of the two contributing boxes before changing either one. Prefer
scoping the trim to the page that needs it via a unique section id (`#testimonials` exists only on
`about.html`) rather than editing the shared `.section` rhythm, which every page depends on.

For a CTA that sits inside a padded flex column, do not invent an arbitrary margin — match the column's own
`gap`, then add explicit `margin-bottom` for breathing room below:

```css
.about-community-card { gap: var(--space-2); }   /* 16px between children */
.about-ctas { margin-top: var(--space-2); margin-bottom: var(--space-1); }
```

### 7.4 Copy conventions

- **Apostrophes are straight (`'`), not curly (`’`).** The six prose pages (`index`, `about`, `projects`,
  `contact`, `portfolio`, `resume/resume`) contain **45 straight and 0 curly**. The only curly apostrophes in
  the repo are 2 inside `linkedin-credibility-decoder.html`. Write `Alberta's`, not `Alberta’s`. Do not
  introduce `’` without converting every prose page in the same change.
- **CTAs are sentence case:** "Learn more about me", not "learn more about me".
- **No mid-sentence hard wraps in prose markup.** A newline inside a paragraph collapses to one space and
  renders fine, but it makes the source hard to read and easy to mis-edit — keep a sentence on one line.
- **Trailing whitespace is invisible and untracked.** When auditing for it, use `grep -nE '[[:space:]]+$'`.
  **BSD/macOS `grep` treats `\t` inside a bracket expression as a literal `t`**, so the tempting
  `grep -E '[ \t]+$'` produces false positives on any line ending in `t` (e.g. `<input`). Use the POSIX
  `[[:space:]]` class instead.

---

## 8. Before you ship

- [ ] Every `var(--x)` resolves to a token in `styles.css` or `.tool-shell`. Grep the name.
- [ ] Any new `:hover` effect is wrapped in `@media (hover: hover) and (pointer: fine)`.
- [ ] Light **and** dark mode checked (tool pages).
- [ ] No duplicate `id`s; every `getElementById` target exists in the markup.
- [ ] Any live region is permanently in the DOM (never `hidden` / `display: none`) and contains no
      interactive controls; `role="alert"` is not paired with `aria-live="polite"`.
- [ ] No `padding` on an inline element without a matching `display: inline-block`.
- [ ] Scroll containers with `overflow-x: auto` use `safe` alignment, not plain `flex-end`.
- [ ] Tag balance verified after structural edits.
- [ ] **Verify rendered output by reading the DOM, not by trusting a `--dump-dom` capture** — it does not
      serialize `<textarea>.value`, so filled prompts look empty.
- [ ] Keyboard-only pass: skip link, focus rings, no traps.
- [ ] Every inline SVG renders 1:1 with its `viewBox` (integer coords, even stroke width).
- [ ] Mobile controls are ≥48×48 with visible spacing between them.
- [ ] No second copy of the header/footer markup exists outside the partials.
- [ ] No dead CSS rules.
