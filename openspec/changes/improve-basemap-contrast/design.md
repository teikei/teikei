# Design

## Context

`packages/embed/src/lib/design/map-style.ts` builds the basemap with `osm()` from `@versatiles/style` 9.1.3. `createDefaultColors()` maps a 19-step LAB ramp (50–950), derived from the theme's `--map-base` (`#266050` in both the `teikei` and `client-demo` themes), onto the versatiles colour options. Its output is used by `src/routes/Map.svelte` and `src/lib/components/forms/GeocoderPreviewMap.svelte`.

Current values with the brand teal:

| Role | Shade | Colour | Contrast |
| --- | --- | --- | --- |
| land / background | 450 | `#326a5a` | — |
| water | 500 | `#266050` | — |
| label | 950 | `#050c05` | 3.15:1 vs land |
| water label | 900 | `#0d1611` | 2.52:1 vs water |
| label halo | 350 | `#497f6f` | 4.29:1 vs label |
| boundary | 600 | `#214c3f` | 1.54:1 vs land |

What the generated style does with these (checked against the 9.1.3 output):

- `label` drives the place, street, country and motorway exit labels. `label-boundary-state` uses a slightly lightened `label`. `labelWater` drives the six `label-water-*` layers and `labelHousenumber` drives `label-address-housenumber`, which has no halo. All label layers with a halo use `labelHalo` (2px, blur 1).
- `boundary` drives `boundary-country` (width 0→1 at z3 →4 at z10) and `boundary-state`. `boundary-state` has `minzoom` 7, width 1→2 by z10, `line-dasharray [3,1,1,1]` and opacity 0→1 over z7–8. `boundaryDisputed` drives `boundary-country-disputed` (dashed).
- `boundary-country:outline`, `boundary-country-disputed:outline` and `boundary-state:outline` are casings in the background colour, opacity 0.75. The state casing also fades in over z7–8. On a canvas that has the same colour they add nothing.
- The versatiles colour options have no separate state-border colour and no option for widths, dashes or opacity. Those can only be changed on the generated layers.
- Shortbread tiles carry `admin_level=4` lines only from z7. The default Germany view and the minimum zoom are z6 (`src/lib/config/app-configuration.ts`).

## Goals / Non-Goals

**Goals:**

- Meet the contrast thresholds in `specs/map-basemap-style/spec.md` for the colours derived from the brand teal, and keep every colour derived from `theme.baseColor`.
- Keep the change inside `map-style.ts` and cover it with a unit test that reads the generated style, not the helper internals.

**Non-Goals:**

- Restyling roads, buildings, land use, POI, transit or shield layers. They keep their current ramp shades; the existing "not part of the design yet" comment stays.
- New CSS design tokens. The light tints are derived in TypeScript from the base colour, like the existing ramp.

## Decisions

1. **Light labels on a dark halo instead of a lighter canvas.** Labels use a near-white tint of the base colour, `chroma.mix('#ffffff', base, 0.08, 'lab')` (≈ `#edf2f0`): 5.55:1 on land, 6.46:1 on water, 4.72:1 on buildings (shade 400) for halo-less house numbers. `label`, `labelWater` and `labelHousenumber` all use this tint. `labelHalo` becomes shade 800 (`#152720`), 13.8:1 against the text.
   - Rejected: lightening the land palette. It conflicts with the dark teal canvas unified in #968, and markers and network lines are tuned to it.
   - Rejected: keeping dark text and only lightening the halo. The halo is 2px and blurred, so text against land stays at about 3.1:1.
   - Rejected: pure white. A slight tint keeps the labels in the map's colour family at nearly the same contrast.
2. **Boundary colours as light tints, with country stronger than state.** `boundary` and `boundaryDisputed` become `chroma.mix('#ffffff', base, 0.2, 'lab')` (≈ `#d2ddd9`, 4.51:1 vs land). State borders get their own tint, `chroma.mix('#ffffff', base, 0.4, 'lab')` (≈ `#a6bdb5`, 3.16:1 vs land), so countries read as the stronger line. These mix amounts are starting values. Building may adjust them after the visual check, as long as the unit test thresholds still pass.
3. **Post-process the generated boundary layers by id.** After `osm()` returns, a small step in `map-style.ts` updates these layers:
   - `boundary-state`: line colour set to the state tint; `line-dasharray` removed; `line-opacity` set to 1; width interpolated from 1.5 at z7 to 2.5 at z10 to 3 at z14. `minzoom` stays 7, because the data starts there.
   - `boundary-state:outline`: colour set to the halo shade (800); `line-opacity` set to 1; width of the line plus 2px at the same stops. This gives the light line a dark casing that separates it from roads and land use.
   - `boundary-country:outline` and `boundary-country-disputed:outline`: colour set to the halo shade at opacity 1. Their widths stay as generated.
   - `boundary-country` and `boundary-country-disputed`: width interpolated 0 at z0, 1 at z3, 2 at z7 and 4 at z10. That keeps them at least as wide as state borders from z7 on, and they take their colour from `colors.boundary`.
   - If a layer id is missing, the step throws. A silently unstyled border after a library upgrade would be worse; the unit test catches the error first.
   - Rejected: adding separate GeoJSON-backed layers. It needs new data, which the user ruled out ("style only, from z7").
   - Rejected: forking the versatiles style. That is much more code to maintain for four layers.
4. **Test against the generated style.** `src/lib/design/map-style.spec.ts` runs in the vitest `server` (node) project. It builds `getMapStyle()` for each distinct `--base-color-map-base` value declared in `src/lib/design/theme-vars.css`, so a new or changed theme is covered automatically. It then reads the label, halo, land, water and boundary colours from the layers' paint properties and checks the spec thresholds with `chroma.contrast`. It also checks the state layer's `minzoom`, its opacity and width at z7 and z14 (MapLibre's `expression` API from `@maplibre/maplibre-gl-style-spec`, or a small evaluator if that is not a direct dependency), the absence of `line-dasharray`, and that country width is at least state width at z7, z10 and z14.

## Risks / Trade-offs

- [Layer ids are internal to `@versatiles/style` and can change on upgrade] → Post-processing throws on a missing id and the unit test fails, so an upgrade cannot silently drop the border styling.
- [Light labels could compete with the peach markers and the network lines] → Markers are drawn in separate layers above the basemap. Building checks the rendered map at z6, z8 and z12 and lowers the tint strength if labels dominate.
- [No state lines at the default Germany zoom (z6)] → Accepted, as the user decided. State names stay visible there as labels, and they get more legible with this change.
- [A future theme with a much lighter base colour would make light labels fail] → The unit test runs every theme's base colour from `theme-vars.css`, so such a theme fails CI and the colour strategy has to be revisited.

## Assumptions

- The contrast targets are this plan's own: 4.5:1 for text and 3:1 for border lines against land. The issue gives no numbers; they follow WCAG 2.x for text and non-text graphics.
- Both themes currently share `#266050`. The contrast values in this document were computed for that colour with `@versatiles/style` 9.1.3 and chroma-js 3.
- The geocoder preview map uses the same style, and it should get the same, more legible labels.

## Migration Plan

Purely presentational. Deploying the embed rolls it out; reverting the commit rolls it back. No data, cache or configuration steps.
