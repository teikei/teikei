# Proposal

## Why

On the embed map's dark teal basemap (`packages/embed`), place names are hard to read and federal state (Bundesland) borders can barely be seen. Labels are near-black on the dark land colour (about 3.2:1 contrast, water labels about 2.5:1), and state borders are a thin dashed line only about 1.5:1 against the land. Issue teikei/teikei#951 asks for more text contrast and visible regional boundaries at higher zoom levels. Its third item, the missing `basics/sprites@2x.json` sprite, was already fixed by #958 and is not part of this change.

## What Changes

- Basemap labels (place names, state and country names, water names, house numbers) become light text on a dark halo, with at least 4.5:1 contrast against the land and water they sit on. The dark teal map canvas from #968 stays.
- State (admin level 4) borders become a solid, wider, light line with at least 3:1 contrast against the land. They are fully visible from zoom 7, where the tiles start to contain them, and at every higher zoom, instead of fading in between zoom 7 and 8 as a faint dashed line.
- Country borders get the same light treatment and stay at least as prominent as state borders, so the border hierarchy is kept.
- All of these colours are still derived from the theme's map base colour, so every theme keeps working.
- `DESIGN.md` documents the light-label and boundary convention for the map.
- Not changed: state borders at zoom 6 and below (the tiles have no state lines there, so the default Germany view at zoom 6 shows only state names), default or minimum zoom levels, bundled boundary data, the tile or sprite host, the label language, and the legacy `packages/map`.

## Capabilities

### New Capabilities

- `map-basemap-style`: how the embed map's basemap renders labels and administrative boundaries: label legibility against the map canvas, and the visibility and hierarchy of state and country borders.

### Modified Capabilities

None.

## Impact

- `packages/embed/src/lib/design/map-style.ts`: label, halo and boundary colours, and post-processing of the generated `@versatiles/style` boundary layers. Used by `src/routes/Map.svelte` and `src/lib/components/forms/GeocoderPreviewMap.svelte`; both pick up the change without edits.
- `packages/embed/src/lib/design/map-style.spec.ts`: new unit test.
- `packages/embed/src/lib/design/DESIGN.md`: short note on the map colour convention.
- No API, dependency, configuration or data changes.
