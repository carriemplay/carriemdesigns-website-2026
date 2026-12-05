---
name: carriem-website-design-system
description: >-
  Design tokens, component patterns, tool-page (decoder) surface, portfolio gate/deck shell (refresh
  state restore, CSP-hashed inline script, timeline pills), Umami analytics tagging and the gated loader,
  responsive breakpoints and WCAG AA rules for Carrie Mah's portfolio site. Use whenever building,
  modifying, styling or refactoring any page, component or stylesheet in carriemdesigns-website-2026 - 
  including the interactive tool pages.
---

# Carrie M Designs: Web Design System & Implementation Guide

Token names below are copied from `styles.css` (`:root`) and `projects/project-linkedin-credibility/decoder.css`
(`.tool-shell`). **Never invent a token.** If you need a value that is not listed, add a token to the
relevant block rather than hardcoding a number.

> Historical note: earlier revisions of this skill documented `--space-4: 4px`, `--space-24`, `--bg-page`,
> `--text-color`, `--font-heading`, `--border-dark-blue`. **None of those exist.** They were never defined in
> any stylesheet, so CSS written against them silently failed. Use the table below.

---

## 1. Tokens - `styles.css` `:root`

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
| `--dot-grid` | `color-mix(in srgb, var(--brand-primary) 13%, transparent)` | Dotted-grid paper dots (case-card mat, media placeholder) |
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

### Spacing - 4pt grid, numeric suffix is the *pixel* value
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
- Borders: `--border-card` (3px), `--border-control` (2px), `--border-thin` (1px) - all `solid var(--ink-primary)`.
- Shadows are **hard offsets, no blur**: `--shadow-xs` 4px, `--shadow-sm` 6px, `--shadow-md` 8px,
  `--shadow-lg` 12px, all `Npx Npx 0px var(--brand-aqua)`, with matching `-hover` / `-active` variants
  and `--shadow-note-dark`. They shrink at `max-width: 767px` automatically.
  Naming is by *elevation*, not by interaction: buttons press **down**, so hover uses the **smaller**
  `-active` offset and active collapses to flat (see §3.4). The `-hover` variants are the larger
  "lifted" shadows, used by cards; do not use them to lift a button.
- Layout: `--container-max` 1200, `--deck-max` 1280, `--header-height` 76, `--transition-fast`,
  `--deck-controls-offset` 76px (bottom clearance for the deck control bar).

---

## 2. Tool pages - the `.tool-shell` surface

Interactive tools (e.g. `projects/project-linkedin-credibility/`) do **not** use the paper palette.
`<body class="tool-shell">` scopes a second token set in `decoder.css` and re-maps the shared tokens so
header, footer, `.pill` and form controls inherit automatically.

**The tool is four files, not one page.** `linkedin-credibility-decoder.html` is the shell (head tags, chrome,
markup); `decoder.js` holds every model and render function (one `defer`red IIFE - `renderSharePreview()`,
`shareLines`, the canvas `W`/`H`); `decoder.css` holds the `.tool-shell` token set; `sample-scores.csv` is the
demo dataset, `fetch`ed at runtime with an inline fallback. Grep the JS, not just the HTML, when hunting for
anything the tool renders.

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
   Do not hardcode `#ffffff` / `#1d1d1f` - it breaks dark mode.
2. Tints that need to adapt per theme use
   `color-mix(in srgb, <hue> N%, var(--tool-surface))` rather than a fixed hex.
3. Dark mode is `:root[data-theme="dark"] .tool-shell`. The theme is resolved pre-paint by an inline
   `<script>` in `<head>` reading `localStorage['cm-theme']`, then toggled by `#theme-toggle`
   (`aria-pressed` + label swap). Any new tool page must include both.
4. Focus is already handled globally by `.tool-shell :focus-visible` (3px `--tool-focus`). Don't re-add it
   unless the element opts out of outline.

### 2.1 Public URL, canonical & unfurl (the short domain)

The LinkedIn tool's public URL is **`https://linkedin.carriemdesigns.com/`**. The file keeps its repo path
(`projects/project-linkedin-credibility/linkedin-credibility-decoder.html`) - the short domain is a host or
redirect in front of it, not a move. Consequence: the long path must never appear in **user-facing copy or
exported artifacts**, only in site nav (`projects.html`), the repo and this skill.

Every tool page that has a short domain needs this head block. `og:image` is absolute on
`carriemdesigns.com` so it resolves whichever host serves the page; `canonical` + `og:url` are the short
domain.

```html
<link rel="canonical" href="https://linkedin.carriemdesigns.com/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Carrie M Designs">
<meta property="og:url" content="https://linkedin.carriemdesigns.com/">
<meta property="og:title" content="… — Carrie Mah">
<meta property="og:description" content="…">
<meta property="og:image" content="https://carriemdesigns.com/assets/media/og/<name>.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1600">
<meta property="og:image:height" content="1040">
<meta property="og:image:alt" content="…">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="…">
<meta name="twitter:description" content="…">
<meta name="twitter:image" content="https://carriemdesigns.com/assets/media/og/<name>.png">
```

**The unfurl image is generated, not hand-drawn.** `assets/media/og/linkedin-credibility-snapshot.png`
(1600×1040) is a capture of the tool's own `#share-preview-canvas` in its **first-paint state** (whatever
profile the init line loads), so the preview a visitor sees on LinkedIn is the exact artifact the tool
exports. Regenerate it after any change to `renderSharePreview()` **or to the default profile** - otherwise
the card, the `og:image:alt` text and the download all diverge. **The `og:image:width`/`height` meta
must equal the canvas `W`/`H` constants**; the size is duplicated in three places - the `<canvas>`
attributes in the HTML, the `W`/`H` constants in `decoder.js`, the `og:image:width`/`height` meta - and a
mismatch silently crops or letterboxes the card.

Serve the repo over HTTP (the canvas must be read same-origin), then drive headless Chrome at the canvas
size:

```bash
# .tmp-og/og.html — iframe the tool off-screen, copy the canvas out as an <img>, screenshot it
# <iframe src="/projects/project-linkedin-credibility/linkedin-credibility-decoder.html"> …
#   const c = frame.contentDocument.getElementById('share-preview-canvas');
#   img.src = c.toDataURL('image/png');            // requires same-origin
python3 -m http.server 8765 &
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --hide-scrollbars --force-device-scale-factor=1 --window-size=1600,1040 \
  --virtual-time-budget=25000 --screenshot=.tmp-og/snapshot.png \
  "http://localhost:8765/.tmp-og/og.html"
```

Wait on `frame.contentDocument.fonts.ready` before reading the canvas, or the capture falls back to system
fonts. Delete the temp harness afterwards; `file` the PNG to confirm the pixel size.

**Aspect ratio.** The card is landscape (1600×1040, ≈1.54:1) because that is what the tool exports; LinkedIn's
large link card prefers 1.91:1 and letterboxes the difference. That is deliberate - a dedicated 1200×630
variant would need its own render path and would drift from the export. Do not "fix" it by cropping the
snapshot: the footer URL is the point of the image.

> Do not ship `canonical`/`og:url` pointing at a host that does not resolve yet. The tags are the promise;
the DNS/redirect has to land with them.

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

**Page headings.** A page's top-level `<h1>` uses `.hero-h1` - `index.html`, `projects.html`, and
`about.html` (`<h1 id="about-heading" class="hero-h1">`). In-page section headings use `.section-h2`
(brand blue, `--text-3xl`). The two are not interchangeable: `.hero-h1` is `--ink-body` at `--text-5xl`,
`.section-h2` is `--brand-primary` at `--text-3xl`, so swapping them silently changes size and ink.
`contact.html` still has `<h1 class="section-h2">Reach out</h1>` - the one remaining page whose `<h1>`
does not use `.hero-h1`.

**Accent underlines wrap only the highlighted words.** `.underline-accent` is `display: inline-block` and
its `.underline-accent__svg` is stretched to that box, so anything left inside the span gets underlined.
Keep the rest of the phrase outside: `I'm Carrie Mah, a <span class="underline-accent">Product Design</span>
Leader` - not `<span class="underline-accent">Product Design Leader</span>`.

**Layered hero portraits.** `.hero-portrait-card--secondary` overlaps the square hero image through a
percentage `margin-top`, so the offset scales with the column rather than the viewport. `styles.css` sets it
per breakpoint (`-52%` desktop, `-50%` at ≤991px, `-20%` at ≤767px); `index.html` raises the mobile value to
`-34%` in a page-scoped `<style>` so the portrait's head crosses the hero image instead of sitting in the
paper gap below it. `.media-frame` is `overflow: hidden`, so **never** translate `.media-frame__img` to
create the overlap - the top of the portrait is clipped and a transparent strip appears at the bottom of
the frame. Move the card (or the frame) instead; negative margins keep normal flow and leave the following
grid untouched.

### 3.2 Tool pages (`decoder.css`)

Reuse these before writing new CSS. Sections in the file: 1 tokens · 2 shared chrome · 3 theme toggle ·
4 page shell · 5 step 01 upload · 6 step 02 dashboard · 7 step 03 positioning · 8 step 04 rubric ·
8b disclosure · 9 utility & responsive. Note the page now runs five steps, while `decoder.css` groups
their styles into four step sections - put new step styles in the nearest matching section rather than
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
| **Status chips** | `.chip`, `.chip--provisional`, `.chip--emerging`, `.chip--established`, `.chip--unscored` | Amber / pale aqua / aqua / dashed outline. Labels come from a `stabilityShort` map - chips show "Seen once", not "provisional" |
| **Action rows** | `.action-list`, `.action-row`, `.action-row__head`, `.action-row__title-group`, `.action-row__title`, `.action-row__stats`, `.action-row__stat-group`, `.action-row__stat`, `.action-row__stat-label`, `.action-row__lever`, `.action-row__lever-label`, `.alias-note` | One prioritised recommendation per row |
| **Gap table** | `.table-scroll`, `.gap-table`, `.gap-table td.num` | Wrap in `.table-scroll` for horizontal overflow |
| **Explainers** | `.model-note` (2-col `<ul>`), `.muted-copy`, `.body-copy` | `.model-note strong` is `display:block` |
| Duplicates / stale | `.dup-list`, `.dup-group`, `.dup-group__title`, `.dup-group__list`, `.dup-group__actions` | Shared by the duplicate check and the stale-topic report |
| Scoring | `.scorecard-list`, `.scorecard-item`, `.scorecard-item__top`, `.scorecard-item__name`, `.scorecard-item__hint`, `.score-pills`, `.score-btn`, `.verdict-box`, `.verdict-box__score` | `.score-btn` is 32×32 |
| Chrome | `.theme-toggle`, `.theme-toggle__icon(--sun)`, `.references-list`, `.tier-banner`, `.tier-banner__label`, `.tier-banner__delta`, `.tier-banner__score`, `.compact-grid`, `.compact-row`, `.compact-row__text`, `.compact-item` | |

**Two-way drift check.** Markup without CSS and CSS without markup are both bugs. The tool's markup now
spans the HTML shell **and** the template literals in `decoder.js`, so both files count as "markup":

```bash
cd projects/project-linkedin-credibility
comm -23 \
  <(grep -oE '^\.[a-z0-9_-]+(__[a-z0-9-]+)?(--[a-z0-9-]+)?' decoder.css | sed 's/^\.//' | sort -u) \
  <(cat linkedin-credibility-decoder.html decoder.js \
    | grep -oE '[a-z0-9_-]+(__[a-z0-9-]+)?(--[a-z0-9-]+)?' | sort -u)
```

Reading the output:
- **True positives** are real dead CSS (e.g. `.body-copy`, `.form-select` after the Step 3 refactor).
- **False positives** are modifiers interpolated in JS - `chip--${t.stability}` only ever appears as
  `chip--`, so `chip--provisional` / `--emerging` / `--established` are always reported. Confirm by reading
  the render function. Grepping only the HTML made every JS-rendered class look dead, which is why
  `decoder.js` is in the pipeline.
- `__`/`--` fragments written as shorthand inside this skill (`` `--1x1` ``, `` `--tenet` ``) are BEM
  modifiers, not tokens.

Delete dead rules rather than leaving them "just in case" - the guard patterns above are cheap, but a
stylesheet full of rules nobody applies makes the next refactor harder to read.

### 3.3 Portfolio gate & deck (`portfolio.css`, loaded after `styles.css`)

`portfolio.css` is scoped to `portfolio.html` only. Sections: 14 password gate · 15 deck reader ·
16 keyboard focus · 17 print. It also owns the two-column gate layout and the paper-note cluster.

| Role | Classes | Notes |
| :--- | :--- | :--- |
| Gate shell | `.gate-page`, `.gate-layout`, `.gate-content`, `.gate-divider`, `.gate-secondary` | `.gate-page` is `min-height: calc(100vh - var(--header-height))`; `.gate-layout` is `1.25fr 1fr`, stacks at 991px |
| Gate type | `.gate-h1` | Defined in **`styles.css`** (≈ line 290, with a 767px override), not in `portfolio.css` - look there first |
| Gate form | `.gate-form`, `.gate-form__row`, `.gate-input`, `.gate-error` | `.gate-form__row` goes column at 767px. `#gate-error` is **plain content**; `#gate-error-announce` is the sr-only live region (see §4.6) |
| Notes cluster | `.notes-cluster`, `.paper-note`, `.paper-note--1/--2/--3`, `.paper-note--3-wrap`, `.paper-note-link` | Rotated notes via `transform`; `.paper-note-link` must stay `display: inline-block` (see §7) |
| Deck chrome | `.deck-controls`, `.deck-controls__left/__center/__nav`, `.deck-scrubber` | Bottom bar; clearance via `--deck-controls-offset` |
| Deck header (unlocked) | `.site-header__deck`, `.deck-back-link`, `.deck-switcher`, `.deck-menu-toggle` (`#deck-menu-toggle`), `#deck-nav`, `.deck-switcher.is-open` | Desktop: Home + inline tabs. ≤767px: Home + hamburger on the top row; tabs become a fixed dropdown below the header. JS: `initDeckMenu()` / `closeDeckMenu()` in `script.js` |
| Closing slide links | `.slide-end`, `.slide-end__body`, `.slide-end__more`, `.slide-end__more-label`, `.slide-end__more-links` | "See more case studies" row. ≤767px: left-aligned, links full-width with `padding-block: var(--space-0-5)`; desktop unchanged |
| Deck content | `.before-after`, `.before-after__*`, `.metadata-rail`, `.meta-col`, `.anchor-callout`, `.more-toggle`, `.more-drawer` | Rendered from the decrypted payload, not hand-written in `portfolio.html` |
| Slide meta | `.slide-meta-row`, `.slide-eyebrow`, `.slide-timeline` | Eyebrow and duration are **two sibling pills** in one row, never one string (see below) |

**The deck body is encrypted.** All case-study copy lives in `assets/data/slides.enc.json`
(AES-256-GCM, PBKDF2-SHA256 600k iterations). It cannot be read, grepped, copy-audited, or restyled
without `PORTFOLIO_PASSWORD`. Do not claim a deck-content fix is possible from the repo alone: edit the
plaintext source and re-run `scripts/encrypt-slides.mjs <plaintext.html>`. Note that `portfolio.html`
contains only the gate and the deck *shell* - a "Nutrien case study link" does not exist there. Nutrien
appears once, as a `<button class="deck-tab">` in the deck header. The header itself is **not** encrypted:
the `← Home` link and the four `.deck-tab` buttons live in `portfolio.html`, and at ≤767px those tabs
move into `#deck-nav` behind `#deck-menu-toggle`. The closing slide's "See more case studies" row is
inside the encrypted payload, so it can only be styled through its stable `.slide-end__*` hooks in
`portfolio.css` - do not try to edit its markup from the repo.

**Timeline pill - the duration is its own pill.** Never render the duration inside the eyebrow
(`02 · Team Leadership · 7 months`). Structure is always:

```html
<span class="slide-meta-row">
  <span class="slide-eyebrow">02 · Team Leadership</span>
  <span class="slide-timeline">7 months</span>
</span>
```

`.slide-meta-row` is the flex row (`--space-1` gap, wraps, `width: 100%`); `.slide-eyebrow` keeps its
`--bg-cyan` pill; `.slide-timeline` is a `--surface-white` pill. Both are `--text-xs` / 600 / `--radius-pill`.

Because `slides.enc.json` still ships the older combined-eyebrow markup, the split happens **at runtime**
in `portfolio.html` (`splitTimelinePills`, run from a MutationObserver on `#deck-mount`): it takes the last
`·` / `•` / `|` segment and, only when that segment matches a duration (`3 months`, `3–4 months`,
`1 year`, …), wraps the eyebrow in a `.slide-meta-row` and appends a `.slide-timeline` pill. Wording is
preserved verbatim; eyebrows without a duration (`06 · Learnings`) are untouched.

Consequences to respect:
- The transform is idempotent (an eyebrow already inside `.slide-meta-row` is skipped), so a future
  re-encrypted payload may carry the split markup directly and nothing double-wraps.
- Do **not** hand-write `.slide-meta-row` in `portfolio.html` - the deck markup is not there.
- Deleting the inline script silently reverts every slide to the combined eyebrow (and re-breaks the
  refresh restore, §6).

---

### 3.4 Buttons: press-down motion and external-link arrows

One interaction language for every pressable control (`.btn`, `.menu-toggle`). The button is a paper
cut-out resting above the page on a hard offset shadow; hovering presses it **down**, activating presses
it **further down** until the shadow collapses flat. It never lifts up.

| State | Offset | Shadow |
| :--- | :--- | :--- |
| rest | `top: 0; left: 0` | `var(--shadow-xs)` (4px) |
| hover | `top: 2px; left: 2px` | `var(--shadow-xs-active)` (2px) |
| active | `top: 4px; left: 4px` | `0 0 0 var(--brand-aqua)` (flat) |

```css
.btn { position: relative; transition: top var(--transition-fast), left var(--transition-fast),
                              box-shadow var(--transition-fast), background-color var(--transition-fast),
                              color var(--transition-fast); }
.btn:hover:not(:disabled):not(.btn--tertiary)  { top: 2px; left: 2px; box-shadow: var(--shadow-xs-active); }
.btn:active:not(:disabled):not(.btn--tertiary) { top: 4px; left: 4px; box-shadow: 0 0 0 var(--brand-aqua); }
```

**Never drive this with `transform: translate()`.** Two reasons, both visible to the user:
1. A transform promotes the element to its own GPU layer, and text on a composited layer loses LCD
   subpixel antialiasing - the label goes soft while it moves and can stay soft at rest.
2. These buttons sit at fractional layout offsets (e.g. `y: 413.90625`, `width: 307.296875`). A
   composited layer paints at that fraction instead of being pixel-snapped, so the glyphs blur.

`top`/`left` is a paint-time offset: it is pixel-snapped, does not promote a layer, and does not affect
sibling layout (relative positioning). Mid-transition the offset is fractional either way, but paint
snapping keeps the text crisp. This is the whole reason the pattern looks different from the obvious
`transform` implementation - do not "modernise" it back.

Rules:
- `.btn--tertiary` is excluded from the offset (text-only control, hover is colour + underline).
  `.btn--icon` keeps its own sizing but follows the same press pair.
- `.menu-toggle` uses the identical pair; guard its `:hover` with
  `@media (hover: hover) and (pointer: fine)` so a tap does not leave it stuck pressed.
- Under `prefers-reduced-motion: reduce`, set `transition: none` on `.btn` / `.menu-toggle`: the offset
  still applies, it just applies instantly. Do not remove the offset, or the control loses its feedback.

**External-link arrows.** Any `.btn` whose destination is an external host (`target="_blank"` plus a
non-site host) ends with the arrow and a screen-reader note; internal navigation and JS-only buttons do
not get one.

```html
<a href="https://example.com/" class="btn btn--primary" target="_blank" rel="noopener noreferrer">
  Join the club
  <span class="btn__arrow" aria-hidden="true">→</span>
  <span class="sr-only">(opens in a new tab)</span>
</a>
```

`.btn__arrow` is `inline-block` with `line-height: 1`, translating `translateX(2px)` on
`.btn:hover` / `.btn:focus-visible`, reset under reduced motion. It stays in flow (`.btn` already has
`gap: var(--space-1)`), so the hover nudge never reflows the label. Do **not** add it to the deck
prev/next buttons - they already carry `←` / `→` as their label.

---

## 4. WCAG 2.1 AA requirements

1. **Alt text (1.1.1)** - every non-decorative image gets a concise description.
   `alt="Compliance SDK user flows, configuration panels, and verification screens for Fortis Games"`.
2. **Decorative glyphs (1.1.1)** - emoji or icon spans paired with text take `aria-hidden="true"`.
   External-link arrows need `<span class="sr-only"> (opens in a new tab)</span>`.
3. **Landmarks (1.3.1)** - `<main id="main-content" tabindex="-1">` between `<header>` and `<footer>`,
   preceded by `.skip-link`.
4. **Focus (2.4.7)** - visible `:focus-visible` outline, minimum 2px `--brand-primary` (site) or
   `--tool-focus` (tool), `outline-offset: 2px`–`4px`.
   **Portfolio exception:** `portfolio.css` §16 replaces the global 3px ring - controls get a 2px
   `--ink-primary` ring, nav items get a `--bg-cyan` tint + 3px bottom rule and **no** side borders or box
   outline. Keep those overrides in that one section. The label-only text underline used for mobile
   hover/active is **not** a focus indicator; `:focus-visible` must still paint the full-width rule.
5. **Name/role/value (4.1.2)** - bars need `role="progressbar"` with `aria-valuemin` / `-max` / `-now` /
   `-valuetext`; icon-only buttons need `aria-label`; toggles need `aria-pressed`.
6. **Live regions (4.1.3)** - this rule is easy to get subtly wrong. The reference
   implementation is the portfolio password gate (`portfolio.html` + `script.js`).

   **Never put interactive controls inside a live region** - the reader re-announces them. If the status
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
     the counter on success only - not on `input`, or a user who retypes gets the long message forever.
7. **Reduced motion (2.3.3)** - both stylesheets carry `@media (prefers-reduced-motion: reduce)`.
   Keep the block; add new animation to it, never outside it.
8. **Hover on touch (2.5.1 / best practice)** - guard every `:hover` transform or shadow with
   `@media (hover: hover) and (pointer: fine)`. Without it a tap leaves the element stuck in its hover
   state on iOS. This is the established pattern in `styles.css` (`.menu-toggle`, `.brand-lockup`,
   `.hero-portrait-card--secondary`); follow it for any new hover effect.
9. **Contrast** - body ink on surfaces is AAA. Muted text is AA at `--text-sm` and up; do not use
   `--tool-ink-muted` for text below 12px unless it is decorative.

---

## 5. Breakpoints

Three systems coexist - pick by page type. Only these widths exist in the codebase:

**Marketing pages (`styles.css`)** - `991px` and `767px` only.
- `991px`: two-column grids collapse to `1fr`.
- `767px`: mobile - padding, single-column hero, stacked testimonial/date rows, smaller `--shadow-*`.
- Page-scoped overrides are acceptable when a fix must not touch the shared stylesheet (e.g. the mobile
  hero-portrait overlap in `index.html`). Put them in a `<style>` in that page's `<head>`, scope the
  selector through the page's own class chain (`.hero-portraits .hero-portrait-card--secondary`), and use
  only 991/767.

**Tool pages (`decoder.css`)** - `991px`, `767px`, `700px`, `600px`.
- `991px`: `.bento-dashboard` / `.strategy-grid` (2-col `1fr 1.15fr`) → `1fr`; `.kpi-grid` 4-up → 2-up.
- `767px`: mobile spacing.
- `700px`: compact control rows.
- `600px`: `.kpi-grid` → 1-up.

**Portfolio deck (`portfolio.css`)** - `1439px` / `1079px` height, `899px`, `767px`, `480px`.
- `(max-width: 1439px), (max-height: 1079px)`: horizontal snap deck → vertical page scroll.
- `899px`: deck card padding, type and grid compression.
- `767px`: mobile deck header (Home + hamburger; tabs in `#deck-nav`), label-only nav underline,
  closing-slide "See more case studies" trim.
- `480px`: `.metadata-rail` → 1 column.

> Earlier revisions of this skill described a `1034px → 880px → 780px → 768px` cascade. Those queries are
> not in `styles.css` and never were. Use 991 / 767 for marketing and tool pages, and 1439 / 899 / 767 / 480
> for the portfolio deck.

Stacking rules of thumb:
- Multi-column grids collapse to `1fr` at 991px.
- `--shadow-*` already shrink below 767px; don't override them per-component.
- Tables never wrap - wrap them in `.table-scroll`.
- Numerals in UI chrome use `--font-mono` so columns align.
- Add new tool breakpoints only at the four tool widths above; keep new portfolio deck rules at
  1439 / 899 / 767 / 480.

---

## 6. Shared chrome, icons & persisted state

**Header/footer are single-source.** Markup lives only in `header.html` / `footer.html`; pages mount them
with `<div data-include="header.html"></div>`. `script.js` renders them cache-first from
`sessionStorage` (`carriemah_partial_v1:<src>`), then revalidates and swaps in place (the mounted root
carries `data-partial-src`). Never paste a second copy into a page - edit the partial.

**Exception:** `portfolio.html` keeps its own header because it needs two variants - 
`.site-header__standard` (locked, mirrors `header.html`) and `.site-header__deck` (unlocked deck chrome).
Keep the standard variant in sync with the partial by hand; the deck variant is portfolio-only.

**Navigation must feel instant.** `html` uses `scroll-behavior: auto`; do not re-add a global smooth
scroll (it animates hash/anchored nav and reads as a delay). Smooth scrolling is opt-in per interaction
via `scrollIntoView({ behavior: 'smooth' })`.

**Icon geometry.** An inline SVG must render 1:1 with its `viewBox` and use **even** stroke widths on
**integer** coordinates: `viewBox="0 0 26 26"` at `26px`, `stroke-width="2"`, `y="7 13 19"`. A 24-unit
viewBox at 26px scales by 1.083×, turning a 2.5 stroke into ~2.71px and putting every edge on a
fractional pixel - the hamburger rendered blurry. All hamburger instances (`header.html`,
`projects.html`, `portfolio.html` ×2 - standard + deck - and the tool page) carry the same 26/26
hamburger; keep them identical.

**Mobile tap targets.** `.menu-toggle` is 48×48 with a 26px icon at ≤767px; `.site-nav__link` is ≥48px
tall with 8px gaps and 12px inline padding. Do not shrink below 48px.

**Mobile nav underline is label-only.** Mobile `.site-nav__link` rows are full-width, so the desktop
`border-bottom` would draw a rule across the whole menu. The `@media (max-width: 767px)` block in
`styles.css` sets `border-bottom-color: transparent` and draws hover / `.is-active` / `:active`
underlines with `text-decoration` (2px, 6px offset; `--brand-aqua`, `--brand-primary` while pressed).
This covers the standard menu, the deck tabs in `#deck-nav`, and closing-slide links. Do not replace
`:focus-visible`: the full-width 3px bottom rule in `portfolio.css` §16 stays as the keyboard indicator.

**Portfolio deck state.** The bottom scrubber is always 1-based (`01, 02, 03`, helper
`formatSlideNumber`). Position persists in the URL hash as `#<deck-slug>/<slide>` (1-based) plus
`sessionStorage['carriemah_portfolio_position_v1']`; the hash wins on load. The passphrase is kept
tab-scoped in `carriemah_portfolio_session_password` so a refresh restores the deck instead of the gate.

**A refresh must never paint the default state first.** `script.js` injects the decrypted markup and only
then reads the saved position (`unlockPortfolio` → `setDeckUnlockedState(true)` → `readSavedPosition()`),
and `buildScrubber()` builds the dots from the module-level `activeSlideIndex` *before* `goToSlide()`
applies the saved slide. The authored default - case study 1, slide `01`, `Fortis` tab - is therefore the
state that would render first: that is the "01 flash". The restore contract:

- `portfolio.html` carries a page-scoped inline bootstrap that runs **while parsing** (after the deck
tabs, before the gate/deck markup, before `script.js`, before first paint). It reads the saved position
synchronously, marks the saved deck's tab active, and wires two MutationObservers.
- Observer callbacks are microtasks: they run after the task that revealed the deck and **before the
browser paints it**, so the restored deck/slide, the scrubber's `is-active`/`aria-current` and the scroll
offset are applied as the first state ever rendered. Then `html.deck-position-restored` is added.
- Until that class exists, the page-scoped `<style>` in `portfolio.html`
(`html:not(.deck-position-restored) .deck-scrubber .scrubber-dot.is-active`) renders the dot as inactive.
It is a backstop, not the mechanism - do not rely on it instead of applying the state.
- Restore only runs when the tab will auto-unlock (`carriemah_portfolio_session_password` present); a
manual unlock still starts at the gate / first slide. Never hardcode `is-active` + `aria-current` on a
`.deck-tab` - the saved deck may be any of the four.
- Any new code path that reveals the deck must apply the restored position in the same task or in an
observer microtask, never in `requestAnimationFrame` / `setTimeout`.

### 6.1 Page-scoped inline scripts & CSP

`portfolio.html` is the only page with a `Content-Security-Policy` meta tag, and its `script-src` is
`'self'` - an inline `<script>` is **blocked** unless its hash is listed. The restore bootstrap is allowed
by hash:

```html
<meta http-equiv="Content-Security-Policy" content="… script-src 'self' 'sha256-…'; …">
```

Editing that script's bytes invalidates the hash, and the failure is silent (no console error from the
page): the deck flashes `01` again and the timeline pills disappear. Recompute after every edit and
then replace the `'sha256-…'` token:

```bash
node -e "const c=require('crypto'),f=require('fs');const s=f.readFileSync('portfolio.html','utf8');const m=/<script>([\s\S]*?)<\/script>/.exec(s);console.log('sha256-'+c.createHash('sha256').update(m[1],'utf8').digest('base64'))"
```

One hash per inline script: adding a second inline block means adding a second `'sha256-…'` source.
Other pages have no CSP - do not copy this pattern into them without also adding the meta tag and hash.

### 6.2 Analytics - Umami Cloud behind a gated loader

**There is no first-party collector.** `assets/js/analytics.js` owns **no network code**: it gates the
Umami loader, then maps existing tagging onto `window.umami.track()`. Do not add `fetch` / `sendBeacon` /
`keepalive` transports, and do not resurrect `/api/analytics/collect` - `scripts/check-leaks.mjs` fails
if either reappears.

**The script tag is inert on purpose.** Every public page carries this in `<head>`, immediately *before*
the `analytics.js` line:

```html
<script defer type="text/plain" src="https://cloud.umami.is/script.js" data-website-id="…" data-do-not-track="true" data-umami-gated></script>
<script src="/assets/js/analytics.js" defer></script>
```

`type="text/plain"` makes it a data block: the browser never fetches it. `analytics.js` clones it into a
real `<script>` only after the guards pass (`navigator.doNotTrack`, `navigator.globalPrivacyControl`,
`<html data-analytics-opt-out>`, and an http(s) origin), so an opted-out visitor makes **zero** requests to
`cloud.umami.is`. A plain `defer` tag cannot honour this - `defer` delays execution, not download, so
Umami would boot and send a pageview before any guard could run. Never drop `type="text/plain"` or
`data-umami-gated`; `check-leaks` fails on an ungated tag and on a page that loads the bridge without one.

**New page:** copy both lines from `index.html`, in that order, keeping the website id verbatim. Partials
(`header.html`, `footer.html`) carry neither - scripts injected via `innerHTML` never execute.

**`portfolio.html` is the deliberate exception.** It loads `assets/js/analytics.js` but carries **no**
gated Umami tag: it is the NDA deck, and its CSP is `script-src 'self'` (§6.1), so `cloud.umami.is`
could never load there anyway. `loadUmami()` finds no inert tag and returns early - the bridge is inert,
zero requests, no CSP violation. `scripts/check-leaks.mjs:59` whitelists it via
`UMAMI_TAG_EXEMPT_PAGES`. Do not "fix" this by adding the tag: that needs a `script-src` change and
would send a pageview from the gated deck.

**Tagging.** Put `data-analytics="snake_case_label"` on the control, plus optional
`data-analytics-status="success|fail"`. For an outcome a click cannot know (the portfolio unlock result),
dispatch from `script.js`:

```js
document.dispatchEvent(new CustomEvent('cm:analytics', { detail: { label, status } }));
```

One delegated capture-phase listener on `document` handles all of it, including controls built later in
template strings. Never add per-element listeners, and never read `.value` - clicks on
`input, textarea, select` are skipped entirely.

**Labels** are page-prefixed snake_case: `home_`, `header_`, `nav_`, `footer_`, `projects_`, `about_`,
`deck_`, `csv_`, `snapshot_`, `prompt_`, `goal_`, `action_`, `dup_`, `stale_`, `ai_`, `contact_`. The bridge
lowercases and slugs them to `[a-z0-9_.:-]`, capped at 64 chars, so the Umami event name equals the
attribute value. Keep them stable - renaming splits the event history in the dashboard.

**Payload** is exactly `label`, `path` (`location.pathname` only - no query string, no hash),
`referrerHost` (first external host of the 30-minute session, or `direct`), `activeMs` (visible time, each
idle gap capped at 30s), `scrollPercent`, and `status` when present. Plus two extra events:
`scroll_depth` at 50/100 (only when the document is actually scrollable) and one `page_engagement`
snapshot on first hide. **Never** send input values, CSV or topic content, passphrases, query strings or
URL hashes - nothing that identifies a person.

**`portfolio.html` is excluded** - its CSP is `script-src 'self'`, which blocks the Umami host, so its
`data-analytics` attributes are inert. Enabling it would require adding `https://cloud.umami.is` to both
`script-src` and `connect-src`; don't, unless asked.

**Verify:** `node --check assets/js/analytics.js && node scripts/check-leaks.mjs` (see §9.1 for what the
gate enforces).

### 6.3 Verifying deck + restore changes without the passphrase

The passphrase is not in this workspace, so `slides.enc.json` cannot be decrypted and the plaintext deck
source is usually absent. Do **not** edit the payload to test something. Build a throwaway harness outside
the repo instead - same page, same CSS, same `script.js`, synthetic payload:

1. Copy into a scratch dir (`/tmp/…`, never inside the repo): `portfolio.html`, `styles.css`,
   `portfolio.css`, `script.js`, `assets/favicon.png`, `assets/logo.png`, `assets/js/analytics.js`, and a
   stub `assets/data/media-optimized.json` (`{"images":{},"videos":{}}`).
2. Write a `decks.html` with the structure the deck expects:
   `article.gated-presentation` → `div.slide-track` →
   `<section class="deck-slide" data-slide-label="…">` → `.slide-card` holding `.slide-eyebrow` /
   `.slide-headline` / `.slide-body`. Four decks × five slides is enough; put a duration on some eyebrows
   to exercise the timeline split.
   Spell that wrapper as a CSS selector, never as the raw opening tag: `check-leaks.mjs` matches the tag
   literal in any staged file, and this skill is a staged file.
3. Encrypt it into the harness `assets/data/slides.enc.json` with the envelope `script.js` expects:
   `{ v: 1, kdf: 'PBKDF2-SHA256', iter: 600000, salt, iv, ct }` (base64; AES-256-GCM with the auth tag
   appended to the ciphertext). **Keep that generator in the scratch dir** - `scripts/encrypt-slides.mjs`
   resolves its output to the repo root and silently overwrites the real payload.
4. Serve the scratch dir (`python3 -m http.server`) and drive headless Chrome over CDP
   (`--headless=new --remote-debugging-port=…`, `Target.createTarget` + `Emulation.setDeviceMetricsOverride`).
   Record frames with a `requestAnimationFrame` loop sampling `.scrubber-dot.is-active`,
   `.deck-tab.is-active`, `#gate-view`/`#gated-view` `hidden`, the active `.slide-track` `scrollLeft` and
   the nearest `.deck-slide`; then unlock → navigate → `Page.reload` → diff the frames. **The first
   revealed frame must already be the saved deck/slide.**
5. Run both modes: 1440×900 (stacked vertical) and 1600×1200 (XL horizontal). Capture a 390 px screenshot
   for the pills.

To prove a restore bug exists (or that a fix really closes it), defer the restore by one frame in the
*harness copy* of `script.js` (`requestAnimationFrame(() => showPresentation(…))`) and re-run: pre-fix you
get frame A = deck 1 / slide 01 / `Fortis`, frame B = the saved slide.

If `scripts/encrypt-slides.mjs` is ever run by mistake, recover immediately with
`git checkout -- assets/data/slides.enc.json` and confirm `git status` no longer lists it.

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

`justify-content: flex-end` plus `overflow-x: auto` makes the **leading** items permanently unreachable - 
`scrollLeft` cannot go negative, so the first tab or card can never be scrolled into view. Use the `safe`
keyword, which falls back to `flex-start` exactly when overflow would clip:

```css
.deck-switcher { justify-content: safe flex-end; overflow-x: auto; }
```

### 7.3 Budget the visual gap, not each margin

Stacked box spacing multiplies. A card with `padding-bottom: 32px` followed by a grid with
`margin-top: 48px` reads as an **80px** gap, not 48. Likewise the last `.section` on a page contributes
`padding-block: 80px` *on top of* the footer's `padding-block: 48px` - 128px of dead paper at the page end.

When a gap looks wrong, measure the sum of the two contributing boxes before changing either one. Prefer
scoping the trim to the page that needs it via a unique section id (`#testimonials` exists only on
`about.html`) rather than editing the shared `.section` rhythm, which every page depends on.

For a CTA that sits inside a padded flex column, do not invent an arbitrary margin - match the column's own
`gap`, then add explicit `margin-bottom` for breathing room below:

```css
.about-community-card { gap: var(--space-2); }   /* 16px between children */
.about-ctas { margin-top: var(--space-2); margin-bottom: var(--space-1); }
```

### 7.4 Copy conventions

- **Apostrophes are straight (`'`), not curly (`’`).** The six prose pages (`index`, `about`, `projects`,
  `contact`, `portfolio`, `resume/resume`) contain **45 straight and 0 curly**. The only curly apostrophes in
  the repo are 2 inside `projects/project-linkedin-credibility/decoder.js` (the generated share text). Write
  `Alberta's`, not `Alberta’s`. Do not introduce `’` without converting every prose page in the same change.
- **CTAs are sentence case:** "Learn more about me", not "learn more about me".
- **User-facing copy uses the short domain.** The LinkedIn tool is `linkedin.carriemdesigns.com`, never
  `carriemdesigns.com/projects/project-linkedin-credibility/linkedin-credibility-decoder.html`. That long
  path is a repo location, not a link to hand someone (§2.1).
- **No mid-sentence hard wraps in prose markup.** A newline inside a paragraph collapses to one space and
  renders fine, but it makes the source hard to read and easy to mis-edit - keep a sentence on one line.
- **Trailing whitespace is invisible and untracked.** When auditing for it, use `grep -nE '[[:space:]]+$'`.
  **BSD/macOS `grep` treats `\t` inside a bracket expression as a literal `t`**, so the tempting
  `grep -E '[ \t]+$'` produces false positives on any line ending in `t` (e.g. `<input`). Use the POSIX
  `[[:space:]]` class instead.

---

## 8. Media pipeline & asset optimization

Three directories, three roles. Getting this wrong either ships 6.9 MB homepages or breaks the deck.

| Path | Role | Size |
| :--- | :--- | :--- |
| `assets/media/` | **Originals** (tracked). PNG/JPG stills, `.mov` deck video | ~253 MB |
| `assets/media/opt/` | **Derivatives**, generated. AVIF + WebP at 640w/1280w; MP4 + WebM + poster | ~27 MB |
| `assets/data/media-optimized.json` | **Manifest** mapping original → derivatives (27 images + 13 videos = 40 entries, 147 files) | 16 KB |
| `assets/media/og/` | **Social preview** images (`og:image` / `twitter:image`). Hand-placed, **not** derivatives | - |

Regenerate with `./scripts/optimize-media.sh`. It re-encodes everything, including all 253 MB of
video - do not run it casually. Originals are never modified or deleted.

### 8.1 Manifest shape

Keys are paths **relative to `assets/media/`** (`case-study-02/foo.png`), not repo paths. `script.js`
normalises with `mediaKey()` / `mediaBase()`.

```json
"images": { "hero-main.jpg": { "sources": [ { "w": 640, "avif": "opt/…-640.avif", "webp": "opt/…-640.webp" } ] } }
"videos": { "case-study-02/x.mov": { "mp4": "opt/…mp4", "webm": "opt/…webm", "poster": "opt/…webp" } }
```

### 8.2 Images - two delivery paths

**Hand-written `<picture>`** (index.html, all 6 images). Native format fallback, no JS needed:

```html
<picture>
  <source type="image/avif" srcset="opt/hero-640.avif 640w, opt/hero-1280.avif 1280w" sizes="…">
  <source type="image/webp" srcset="opt/hero-640.webp 640w, opt/hero-1280.webp 1280w" sizes="…">
  <img src="./assets/media/hero-main.jpg" class="media-frame__img" alt="…">   <!-- fallback only -->
</picture>
```

**JS `srcset`** - `initOptimizedMedia()` covers any `img[src]` the markup didn't wrap. Two rules here:

1. **`srcset` has no format fallback.** Unlike `<picture>`, you cannot list AVIF and WebP in one
   `srcset`. The format must be chosen once, up front, which is what `supportsAvif()` does - it decodes a
   cached 2x2 AVIF data URI. Do not hand-copy that base64; generate one with
   `ffmpeg -f lavfi -i color=c=gray:s=2x2 -frames:v 1 -c:v libaom-av1 -still-picture 1 probe.avif`.
2. **Never wrap `img` in `<picture>` programmatically.** `portfolio.css` uses
   `.product-media__composite > .product-media__img`, a **direct-child** selector that an inserted
   wrapper silently breaks. `srcset` mutates the attribute in place and is safe.

**The originals must stay.** They are the `<img src>` fallback, and their filenames are what the
`.media-frame__path` caption displays. Do not delete them after generating derivatives.

Measured: index.html 6.90 MB → 0.28 MB (**96%**), about.html 2.44 MB → 0.16 MB (**94%**).

### 8.3 Video - always the derivative

`initOptimizedMedia()` rewrites each `<video>` to three sources, **original last**:

```js
addSource(`${base}${entry.mp4}`, 'video/mp4');
addSource(`${base}${entry.webm}`, 'video/webm');
addSource(original, fallbackType);   // .mov — only if both above fail
```

Derivatives are capped at 1280px, which **equals `--deck-max`**, so there is no quality loss anywhere
in the deck. 226 MB of `.mov` becomes 7.4 MB.

**Do not re-introduce a viewport or connection gate here.** An earlier `shouldUseLightMedia()` limited
the swap to ≤767px or `saveData`/2g, which left desktop visitors pulling individual 55 MB `.mov`
files on deck playback. The `preload="metadata"` attribute is still set.

`.mov` originals are referenced **only** from the encrypted deck payload - no marketing page touches
them, so they never load unless someone unlocks the deck.

### 8.4 Known gaps

- `about-polaroid-01/03/04.png` have no derivatives (they are not in `<picture>`, so they use the JS
  path, which needs a manifest entry). Total 0.21 MB, so the impact is negligible.
- `srcset` candidates are AVIF **or** WebP, never both - the probe picks one for the whole page.

---

## 9. Automated gates

Neither gate is wired to a git hook. Run both by hand before committing.

### 9.1 `scripts/check-leaks.mjs`

```bash
node scripts/check-leaks.mjs
```

**Scope.** Leak patterns scan `portfolio.html`, `script.js`, git-staged files **and every tracked text
file** (2026-12-05). The tracked-file sweep exists because a passphrase committed in an earlier push is
still published - staging-only scanning never sees it again. That is exactly how the 2026-12-04 leak
shipped (`resume/resume.html` carried the deck passphrase and was publicly fetchable). The Umami gate
(§6.2) walks **every** `.html` file on disk, staged or not, so an ungated tag fails immediately.

**`FORBIDDEN_SLIDE_PATTERNS` must contain structural deck markers only.**

```js
// contents elided on purpose — read the constant in scripts/check-leaks.mjs
const FORBIDDEN_SLIDE_PATTERNS = [ /* structural deck markers only */ ];
```

> Do not paste that array back into this skill: it is a staged file and the checker scans staged files, so
> quoting the literals here trips the very gate they document.

**Never add a case-study title to this list.** The public marketing pages and the resume legitimately
name the same projects, so a prose pattern matches `index.html` / `resume/resume.html` and makes the
gate impossible to pass on a full staging. `"Scaling Global Compliance Infrastructure"` and
`"Conversational AI"` were removed for exactly this reason - a leak is pasted deck **markup**, not a
project title.

It also enforces:
- The Umami tag stays `type="text/plain"` + `data-umami-gated` on every page that ships it, so an
  opted-out visitor never downloads it (`portfolio.html` is exempt - its CSP blocks the host).
- No `.map` file is staged or present in the workspace.
- No passphrase literal or known passphrase hash appears in a scanned file. Hashes of every known
  passphrase live in `FORBIDDEN_PASSWORD_HASHES`; add a new one whenever the deck passphrase changes
  (store the **hash**, never the literal). Ad-hoc: `PORTFOLIO_PASSWORD="…" node scripts/check-leaks.mjs`.

### 9.2 Passphrase never ships

The deck passphrase unlocks NDA-protected client work. Treat any tracked file as public: GitHub Pages
serves the whole branch (`.nojekyll` + `CNAME`), so "nothing links to it" is not protection.

- Public resume copy says `[email for password]` - **never** the passphrase.
- `resume/resume.html` and `resume/resume.css` are gitignored: the print master is local-only, the
  published artifact is `resume/mah-carrie_resume-2026.pdf`. Do not re-track them.
- Never put the passphrase in a page, PDF, commit message, issue, PR body or screenshot.
- If it does leak: **rotate the passphrase first**, then clean up. Rewriting history is secondary - 
  the value has already been served.

### 9.2 Copy gate

```bash
grep -rniE "eprivacy|\balway\b" --include=*.html --include=*.css --include=*.js .   # must be empty
```

Note `\balway\b` does **not** match "Always" (no word boundary between `y` and `s`), so the brand
"Always Be Creative Club" passes. There is no regression script for this - see §7.4.

### 9.3 Git hygiene

`.gitignore` covers `.DS_Store`, `.env*`, `decks.html`, `*.enc.txt` and `*.map`, plus `__private/`
(the local-only home for the plaintext decks, references, agent working notes and harness run logs)
and `.tmp-og/`. The plaintext deck source is gitignored by design - never commit it, and never edit
`assets/data/slides.enc.json` directly (§3.3).

**`__private/` is never committed.** GitHub Pages publishes the whole branch (`.nojekyll` + `CNAME`), so
anything committed is fetchable at `carriemdesigns.com/<path>`. Agent reports quote internals - 
`sessionStorage['carriemah_portfolio_session_password']`, NDA deck mechanics, the CSP hash recipe - so
they stay local. The durable record is the board's `findings_summary` / `board.jsonl`; the report is only
a rendering of it. Same reasoning for `.tmp-og/` (recreated by the OG script) and harness run logs.

**gitignore does not untrack.** `.DS_Store` and `assets/.DS_Store` were committed before the rule
existed and stay tracked until removed from the index:

```bash
git rm --cached .DS_Store assets/.DS_Store
```

**Do not `git add -A`.** This workspace routinely holds in-flight work from parallel agents across
`styles.css`, `about.html`, `index.html`, the decoder files and `__private/` notes. Stage explicit
paths and review `git diff` per file.

---

## 10. Before you ship

- [ ] Every `var(--x)` resolves to a token in `styles.css` or `.tool-shell`. Grep the name.
- [ ] Any new `:hover` effect is wrapped in `@media (hover: hover) and (pointer: fine)`.
- [ ] Button press states use the shared press-down pair (`top`/`left` + shadow collapse), not
      `transform: translate()`, and no new motion is added to `.btn` / `.menu-toggle` (§3.4).
- [ ] Every external-link button carries `.btn__arrow` + `<span class="sr-only">(opens in a new tab)</span>`;
      internal and JS buttons carry neither (§3.4).
- [ ] Light **and** dark mode checked (tool pages).
- [ ] No duplicate `id`s; every `getElementById` target exists in the markup.
- [ ] Any live region is permanently in the DOM (never `hidden` / `display: none`) and contains no
      interactive controls; `role="alert"` is not paired with `aria-live="polite"`.
- [ ] No `padding` on an inline element without a matching `display: inline-block`.
- [ ] Scroll containers with `overflow-x: auto` use `safe` alignment, not plain `flex-end`.
- [ ] Heading hierarchy: page `<h1>` is `.hero-h1`, in-page headings are `.section-h2`.
- [ ] `.underline-accent` wraps only the highlighted words (its SVG stretches to the whole span).
- [ ] No `transform` on `.media-frame__img` - the frame is `overflow: hidden` and will clip it.
- [ ] Tool page with a short domain carries `canonical` + `og:url` on the short domain and an absolute
      `og:image` on `carriemdesigns.com`; the image file exists at that exact path (§2.1).
- [ ] Regenerated the unfurl PNG if `renderSharePreview()` changed (§2.1).
- [ ] No long `…/projects/project-linkedin-credibility/linkedin-credibility-decoder.html` string in
      user-facing copy or in an exported artifact.
- [ ] Tag balance verified after structural edits.
- [ ] **Verify rendered output by reading the DOM, not by trusting a `--dump-dom` capture** - it does not
      serialize `<textarea>.value`, so filled prompts look empty.
- [ ] Keyboard-only pass: skip link, focus rings, no traps.
- [ ] Every inline SVG renders 1:1 with its `viewBox` (integer coords, even stroke width).
- [ ] Mobile controls are ≥48×48 with visible spacing between them.
- [ ] Mobile nav hover/active underline follows the label (text-decoration), not the full-width row;
      `:focus-visible` still shows the full-width 3px rule (§6).
- [ ] Unlocked deck at ≤767px: Home + hamburger share the top row, tabs live in `#deck-nav`, and the
      menu closes on Escape, outside click, tab selection and resize to desktop (§3.3).
- [ ] Closing-slide "See more case studies" links are left-aligned with `padding-block: var(--space-0-5)`
      at ≤767px (§3.3).
- [ ] No second copy of the header/footer markup exists outside the partials (portfolio's two-variant
      header is the documented exception, §6).
- [ ] `portfolio.html`: the `'sha256-…'` in the CSP meta matches the current inline script bytes (§6.1).
- [ ] Refresh with a saved deck/slide paints that deck/slide first - check both the stacked vertical mode
      (`<1440px` wide or `<1080px` tall) and the XL horizontal mode. No `01` frame.
- [ ] Deck slides show the duration as its own `.slide-timeline` pill beside the `.slide-eyebrow`, not
      appended after `·` (§3.3).
- [ ] Deck/restore changes verified with the synthetic-envelope harness (§6.3), and
      `assets/data/slides.enc.json` is byte-identical to `HEAD` unless the plaintext source was available.
- [ ] New image: original in `assets/media/`, derivatives regenerated, manifest entry present, and a
      `<picture>` with AVIF + WebP `<source>`s where the markup is hand-written (§8.2).
- [ ] No `img` is wrapped in `<picture>` at runtime - direct-child selectors like
      `.product-media__composite > .product-media__img` break silently (§8.2).
- [ ] `<video>` lists MP4 + WebM with the original as the **last** `<source>`; no viewport/connection
      gate on the swap (§8.3).
- [ ] `assets/media/og/` refreshed when a page's social preview changes - it is not a derivative (§8).
- [ ] `node scripts/check-leaks.mjs` run **after** `git add` - it only sees staged files (§9.1).
- [ ] No case-study **title** in `FORBIDDEN_SLIDE_PATTERNS` - only structural deck markers (§9.1).
- [ ] Copy gate `grep -rniE "eprivacy|\balway\b"` is empty (§9.2).
- [ ] Nothing under `__private/`, `.tmp-og/` or `decks.html` is staged - those are local
      artifacts, and GitHub Pages would publish them (§9.3).
- [ ] No dead CSS rules.
- [ ] New page: the gated Umami tag sits immediately before `assets/js/analytics.js` in `<head>`, with
      `type="text/plain"` and `data-umami-gated` intact (§6.2).
- [ ] Every new interactive control carries a `data-analytics` label using the page's prefix; none is a
      raw user value and none exceeds 64 chars.
- [ ] Nothing analytics-bound is derived from an input, CSV/topic content, passphrase, query string or
      hash - check the properties passed to `umami.track()`.
- [ ] `node scripts/check-leaks.mjs` passes; it fails on an ungated Umami tag, a page that loads the bridge
      without one, or a resurrected `/api/analytics/collect` / `sendBeacon` transport.

---

## 11. Verifying in a browser (spacing, focus, includes)

Static reading proves markup; it does not prove a 48px tap target or a heading that "matches". These
are the checks that actually settle a layout task.

### 11.1 Serve over HTTP - `file://` cannot do includes

Every page mounts its header/footer through `fetch()` on `[data-include]`, which `file://` blocks. Open
the files directly and the header and footer are simply missing, which looks like a bug you introduced.

```bash
cd <repo> && python3 -m http.server 8765 &
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8765/about.html
```

Kill it when done (`pkill -f "http.server 8765"`).

### 11.2 Read computed values with an injected probe

Screenshots tell you "looks fine". A probe tells you **48×48** and **`display:none`**. Copy the page,
append a script that measures, and read the result out of the DOM:

```python
# write _probe_<page>.html = page + probe, then load it over HTTP
probe = '''
<script>
window.__errs = [];
window.addEventListener('error', e => window.__errs.push(e.message));
window.addEventListener('load', () => setTimeout(() => {
  const r = sel => { const e = document.querySelector(sel); if (!e) return 'MISSING';
    const b = e.getBoundingClientRect(), c = getComputedStyle(e);
    return `${Math.round(b.width)}x${Math.round(b.height)} disp=${c.display} tr=${c.transitionProperty}`; };
  const d = document.createElement('div');
  d.textContent = 'PROBE ' + JSON.stringify({
    menuToggle: r('.menu-toggle'), navClosed: r('#primary-nav'),
    aboutCtas: r('.about-ctas'), footer: r('.site-footer'),
    errs: window.__errs.length });
  document.body.appendChild(d);
}, 1200));
</script></body>'''
```

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --no-sandbox --virtual-time-budget=4000 --window-size=390,2400 --dump-dom \
  "http://localhost:8765/_probe_about.html" | grep -o 'PROBE {.*}'
```

Then delete the `_probe_*.html` files. This is how these were settled in practice:

| question | probe answer |
| :--- | :--- |
| hamburger ≥44px? | `.menu-toggle` `48x48`, svg `26x26` |
| nav eating the first tap? | `#primary-nav` `disp=none` when closed |
| transition delaying the tap? | `tr=color, border-color` (no `transform`) |
| about heading matches projects? | both `hero-h1`, `56px`/`700`/Poppins - identical |
| footer on every page? | `.site-footer` count `1`, `data-include` placeholders `0` |

### 11.3 `--dump-dom` does not serialize property state

`textarea.value` is a **property**, not an attribute. A correctly filled prompt dumps as empty and looks
like a crash. Same for anything set through JS. Put the value into a DOM node (as above) instead of
reading the textarea.

### 11.4 Screenshots

```bash
mkdir -p /tmp/shots   # the directory must exist first or nothing is written
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --no-sandbox --virtual-time-budget=5000 --window-size=1440,8600 --screenshot=/tmp/shots/x.png \
  "http://localhost:8765/about.html"
```

Headless follows the **OS** theme. To force light mode, write a temp copy with
`: (prefersDark ? 'dark' : 'light')` replaced by `: 'light'`, screenshot it, then delete it.

### 11.5 Two hazards specific to this repo

**Files move under you.** More than one agent edits this tree. During a single session `reports/`
appeared and vanished, and `scripts/check-copy.mjs` was **deleted after being run successfully**. Never
trust a file listing taken earlier: re-`ls` / re-`grep` immediately before you rely on a path, and say
which snapshot a claim came from.

**`git diff` can fail here** - `Bus error: 10`, `fatal: mmap failed`, `short read while indexing`. Work
around it by materialising the baseline instead of diffing the index:

```bash
git show HEAD:styles.css > /tmp/head/styles.css && diff /tmp/head/styles.css styles.css
```

**Proving a test failure is not yours:** check out clean HEAD into a throwaway worktree and run it there.
If it fails identically, it is pre-existing - say so with the evidence rather than "fixing" it.

```bash
git worktree add -f /tmp/head-check HEAD && (cd /tmp/head-check && node test/run.mjs)
git worktree remove /tmp/head-check --force && git worktree prune
```
