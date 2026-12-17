# Design System

This package uses CSS custom properties as the source of truth for design tokens and short markdown files as component-level documentation.

## Token Source

- `src/lib/design/theme-vars.css` contains one editable CSS variable rule per theme.
- `src/lib/design/themes.ts` provides the typed theme id registry and helpers for reading map tokens from computed CSS variables.
- `src/routes/layout.css` imports the token CSS and exposes the theme tokens to Tailwind.
- `src/lib/design/map-style.ts` consumes map tokens read from the mounted app element for the VersaTiles/MapLibre style.

## Token Shape

Tokens live in two layers, both defined per theme in `theme-vars.css`:

- **Base** (`--base-*`): layer 1. The literal color (oklch/hex), radius, and font values.
  These are only referenced by the layer-2 tokens, never used directly in components.
- **Semantic** (unprefixed): layer 2. Plainly named tokens such as `--primary` or `--separator`
  that alias base values by meaning and are the runtime source for Tailwind utilities. They group
  into:
  - shadcn-svelte tokens: `--background`, `--foreground`, `--card`, `--popover`, `--primary`,
    `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`,
    `--sidebar*`.
  - app tokens: `--success*`, `--warning`, `--overlay`, `--separator`.
  - map tokens: `--map-base`, `--map-place-*`, `--map-network-line*`, `--map-popup*`,
    `--map-font-*`. They have no Tailwind utilities: the map style reads them from TypeScript
    (`themes.ts` → `map-style.ts`), and `Popup.svelte` uses `--map-popup*` directly in its scoped
    CSS.
  - basemap labels and borders have no tokens of their own: `map-style.ts` derives them from
    `--map-base`. Labels are light tints with a dark halo on the dark canvas; state borders are
    light solid lines from zoom 7 (the tiles carry them from there); country borders are wider and
    lighter than state borders. `map-style.spec.ts` checks their contrast for every theme.
  - font tokens: `--font-family-body`, `--font-family-heading` (role names; any `--base-font-*` can back either).
  - `--radius`, the base for the derived `--radius-*` steps.

Semantic tokens alias base **directly** (e.g. `--primary: var(--base-color-map-base)`); there
is no separate intermediate layer. `layout.css` re-exports them to Tailwind via `@theme inline`
(e.g. `--color-primary: var(--primary)`), which generates utilities like `bg-primary`.

Use the layer-2 tokens in components:

```svelte
<div class="bg-background text-foreground border-border">
```

Avoid raw color values, `--base-*` tokens, and Tailwind default palette utilities in
components. Add a layer-2 token first, then expose it through `src/routes/layout.css` if it
needs a Tailwind utility.

## Color Direction

- **`--primary` and `--map-base` share the same deep brand teal** (`--base-color-map-base`, `#266050`),
  keeping UI chrome and map canvas in one color family. Saturated grass green
  (`--base-color-green-600`) stays reserved for `--success` status feedback.
- **One sage-tinted neutral scale (`--base-color-neutral-*`, hue `168°`)**: replaces separate olive
  and cream ramps so cards, inputs, borders, separators, and the tinted `--sidebar` panel share one
  undertone with the teal map, and every text/icon surface uses a single crisp ink (`neutral-950`).
- **Tinted drawer & auth panel**: `--sidebar` uses `--base-color-neutral-100` (≈ `#ecf1ef`), so
  white `--card` surfaces read as elevated on it. `--background` stays white (visible behind the map
  canvas).
- **One green family, one peach family**: markers/clusters/network lines use the `--map-*`
  peach/teal tokens; no new hues in components beyond the status colors (`--success`, `--warning`,
  `--destructive`).

## Typography Direction

- UI body text is sans (`--font-family-body`, Inter) everywhere: controls, labels, cards, navigation,
  profile descriptions, and the onboarding intro.
- **Headings are the one themeable face**: `Heading` and the shadcn title components use
  `font-heading` (`--font-family-heading`). It is Inter in `teikei`; `client-demo` sets it to the
  serif stack. `layout.css` maps Tailwind's `--font-sans`/`--font-heading` to the
  theme's `--font-family-body`/`--font-family-heading` tokens, so a client theme changes the face by overriding those variables.
- **Serif accent (dropped)**: F14 introduced `Paragraph serif` for editorial long-form voice
  (profile descriptions, onboarding intro), but the design-consistency pass removed it —
  it rendered inconsistently and read as accidental. There is no serif role token any more
  (`--base-font-serif` remains only as a base value, used by `client-demo` headings); do not
  reintroduce `font-serif` on controls, labels, buttons, or list cards.

## Interactive Controls & Inputs

All interactive controls — buttons, search bar, selects, text inputs, textareas, comboboxes,
checkboxes, and radios — share a single accessible resting treatment: a crisp white surface
(`bg-background`) with the unified `--input` border (`--base-color-neutral-500`, ≥3.6:1 against
`--sidebar` and ≥4.1:1 against white `--card`). Hierarchy between shell chrome (navigation buttons,
region selects, search pill) and form fields is carried by corner radius (`rounded-4xl` /
`rounded-2xl` vs. `rounded-lg`), size, and typography rather than lowering input contrast.

## Row Emphasis (hover/highlight)

`--sidebar-accent` is the fill for an emphasized entry row in the sidebar list, tuned against the
tinted `--sidebar` panel rather than white:

- `teikei`: `--base-color-neutral-300` against `--base-color-neutral-100` — **1.43:1** fill step,
  with `--sidebar-accent-foreground` (`neutral-950`) at **11.4:1**.
- `client-demo`: `--base-color-mist-300` against `--base-color-mist-100`.
- Floor: a row-emphasis fill needs **≥1.15:1** against its panel to be visible as a state change,
  and `--sidebar-accent-foreground` must stay ≥4.5:1 on the fill.

Ratios are WCAG relative-luminance figures computed from the oklch token values.

## Radius & Elevation

Radius follows a 3-tier split between floating map chrome, in-panel controls/popovers, and nested
items (Tailwind utilities generated from `--radius`):

| Tier           | Utility                        | Used by                                                                                                                                                                                                                                                                                          |
| -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Map & shell    | `rounded-4xl` / `rounded-full` | Sidebar shell, bottom sheet (top corners), dialogs, standalone auth cards, MapLibre control group (`rounded-4xl`); floating map nav and sidebar footer CTA (`AppButton shape="pill"`), search pill, map legend, and circular `IconButton`s (`rounded-full`, concentric with the sidebar corners) |
| Control & menu | `rounded-lg`                   | All in-panel buttons (`AppButton`), inputs, textareas, selects (including `RegionFilters`), comboboxes, dropdown/select/search popovers                                                                                                                                                          |
| Nested         | `rounded-md`                   | Profile section cards, depot cards, list/entry rows, profile chips (`display/Chip`), badge tags, map popups, dropdown/select/command items                                                                                                                                                       |

Small exceptions keep their standard shapes (checkboxes `rounded-[5px]`, radios/avatars/sheet drag
handle `rounded-full`). **Profile chips** (`display/Chip`: farm product chips, initiative goal
chips, membership status) stay on the nested `rounded-md` tier so they read as tags rather than
floating pills.

Elevation (Tailwind `shadow-*`):

| Level     | Utility     | Used by                                                                                                |
| --------- | ----------- | ------------------------------------------------------------------------------------------------------ |
| Nested    | `shadow-sm` | White cards nested inside the tinted sidebar (`ProfileSection`, depot cards)                           |
| Transient | `shadow-lg` | Dropdowns, select/command/geocoder popovers                                                            |
| Map/Modal | `shadow-xl` | Everything floating over the dark map (sidebar, bottom sheet, user nav, legend, zoom, banner), dialogs |

MapLibre's native controls are aligned to the same tokens via scoped global CSS in
`src/routes/Map.svelte` (they cannot take Tailwind classes).

## Spacing

Spacing is not tokenized — the package uses Tailwind's default spacing scale, constrained to an
**8pt grid with 4pt half-steps**. App-level markup (everything outside `components/ui/`) uses
only these steps:

| Step    | Utilities        | Px  | Used for                                                                |
| ------- | ---------------- | --- | ----------------------------------------------------------------------- |
| micro   | `gap-1` / `p-1`  | 4   | icon ↔ label, title ↔ meta line inside a text cluster                   |
| tight   | `gap-2` / `p-2`  | 8   | inline label (`Heading level={6}`) → content, chip wraps, checkbox rows |
| heading | `gap-3`          | 12  | section heading → section body (`ProfileSection`)                       |
| block   | `gap-4` / `p-4`  | 16  | between blocks/fields inside a section, drawer content padding          |
| section | `py-6` / `gap-6` | 24  | around section separators, intro → first section                        |
| page    | `p-8`+           | 32+ | page-level offsets                                                      |

Values of 16px and above must land on the 8-grid (16/24/32/48…) — no `gap-5`, `p-7`, `py-10`.
Below 16px the 4pt half-steps (4/8/12) are allowed; avoid `*-1.5` / `*-2.5` (6/10px) in app
components. The vendored shadcn-svelte primitives in `components/ui/` keep their internal 2px
steps (`py-1.5`, `gap-1.5` control padding) — do not "fix" them; compose `Card`, `Field`, and
`FieldGroup` instead of re-padding.

Profile/editor vertical rhythm (read and edit mode share it by construction):

- 24px above/below each section separator (`divide-y divide-separator` + `[&>*]:py-6`)
- 12px between a section heading and its body
- 16px between blocks in read mode and between fields in edit mode
- 8px between an inline `Heading level={6}` label and its content
- 4px inside text clusters (name → meta line)

Section separators, the sticky save bar, and drawer header/footer borders use the `--separator`
token (`divide-separator` / `border-separator`), a mid-tone neutral (`neutral-300`) that stays
readable on the tinted `--sidebar` panel; `--border` (`neutral-200`) remains the default for
component borders on white surfaces.

## Profile Sections (read/edit parity)

Entry profiles render the **same `ProfileSection` body sequence in read and edit mode** — same
order and wording; only each section's body swaps between display markup and form controls
(`src/lib/components/domain/entries/sections/ProfileSection.svelte`). Edit mode shows exactly one
Cancel and one Save control (the sticky `EditorSaveBar`), never a second Cancel in the header.

Two deliberate read/edit divergences:

- **Identity is header-only in read mode.** The entry name is the drawer-header heading in both
  modes; in read mode the location and website line up under it in the header too, so the
  Identity _section_ (name/url/address fields) renders only in edit mode. The membership status
  likewise moved out of the header into the Membership section, as a tinted profile chip.
- **Description and the product "additional info" have no heading in read mode** — they read as
  plain prose. The `editor_section_description` heading is kept in edit mode only, to label the
  otherwise-unlabelled textarea.

Canonical section list (heading message key → de-de value; "—" = section renders without a
heading in both modes; "edit only" = heading appears only in edit mode). In read mode a section
is skipped entirely when it has no content; checkbox-group legends in edit mode are `sr-only`
duplicates of the section heading.

**Farm** (`FarmProfile.svelte`):

| #   | Section     | Heading key                  | de-de                    |
| --- | ----------- | ---------------------------- | ------------------------ |
| 1   | Identity    | — (header-only in read)      | — (name/address/website) |
| 2   | Description | `editor_section_description` | Beschreibung (edit only) |
| 3   | Products    | `editor_section_products`    | Lebensmittelangebot      |
| 4   | Economic    | `editor_section_economic`    | Wirtschaftsweise         |
| 5   | Membership  | `editor_section_membership`  | Mitgliedschaft           |
| 6   | Badges      | `editor_section_badges`      | Verbände und Netzwerke   |
| 7   | Depots      | `details_connected_depots`   | Abholstellen             |

**Initiative** (`InitiativeProfile.svelte`):

| #   | Section     | Heading key                  | de-de                    |
| --- | ----------- | ---------------------------- | ------------------------ |
| 1   | Identity    | — (header-only in read)      | —                        |
| 2   | Description | `editor_section_description` | Beschreibung (edit only) |
| 3   | Goals       | `editor_section_goals`       | Wir suchen               |
| 4   | Badges      | `editor_section_badges`      | Verbände und Netzwerke   |

One term per section: field labels inside a section may differ from the heading (e.g.
"Erläuterungen zur Wirtschaftsweise" under "Wirtschaftsweise"), but the same concept must never
carry two names across modes (e.g. participation is "Mitgliederbeteiligung" in both the read
subheading and the edit field label — `editor_field_participation`).

## Client Themes

The default theme is `teikei`. Additional client themes can be added to `src/lib/design/theme-vars.css` and registered in `src/lib/design/themes.ts`.

Embeds can select a theme on the host element:

```html
<div id="teikei-app" data-theme="client-demo"></div>
```

or on the loader script:

```html
<script
	type="module"
	src="/teikei-loader.js"
	data-js="/main.js"
	data-host="#teikei-app"
	data-theme="client-demo"
></script>
```

The loader copies the theme to the Shadow DOM host and wrapper. The Svelte app reads the same value through embed configuration, and map tokens are read from computed CSS variables on the mounted app element.

## Component Docs

Storybook is the component documentation. Stories live next to the component they document
(`ComponentName.stories.svelte`), and public design-system component stories carry the
`autodocs` tag. See `src/lib/components/README.md` for the layer rules.

Stories are grouped by layer:

- `Design System/Tokens/*` — token docs (this folder, see below).
- `Design System/<Actions|Display|Forms|Layout|Typography>/*` — reusable design-system
  components, with variants and states.
- `App/*` — domain components (`App/Map Sidebar`, `App/Entry Profile`, `App/Auth`). These are
  deliberately a selective sample of presentational pieces rendered from static fixtures, not a
  second copy of the app.

## Storybook Token Docs

Storybook documents the active tokens under `Design System/Tokens`, in `src/lib/design/`:

- `Colors.stories.svelte` — the layer-2 color tokens.
- `Radius.stories.svelte` — the `--base-radius` scale and derived `--radius-*` steps.
- `Elevation.stories.svelte` — the three-step `shadow-*` ladder for floating chrome.
- `Typography.stories.svelte` — font-family tokens only (sans, heading, serif accent); sizes
  and weights live in the `Heading` and `Paragraph` components.
- `ZIndex.stories.svelte` — the `--z-*` layering scale (`--z-map-sidebar`, `--z-map-overlay`,
  `--z-map-controls`, `--z-modal`, `--z-popup`).

Each story reads CSS custom properties from the rendered preview, so token docs stay tied to
`theme-vars.css` / `layout.css` instead of becoming a second source of truth. Use Storybook's
theme switcher to compare registered `data-theme` values.
