# Proposal

## Why

The map's controls in the embed (`packages/embed`) are cluttered and sit awkwardly: a compass/rotation button nobody needs for a north-up farm map, a zoom/geolocate stack pinned near the top edge, and an attribution box with MapLibre's default white background that clashes with the themed map. Issue teikei/teikei#949 asks to clean this up.

## What Changes

- Remove the compass (reset-bearing) button from the navigation control, and disable user rotation so the map always stays north-up (without the compass there would be no way to reset a rotated map).
- On viewports at least 768px wide, vertically centre the right-hand control stack (zoom in/out and geolocate) at 50% of the map height. On narrower (mobile) viewports the stack keeps its current top-right position, so the bottom sheet does not cover it.
- Render the attribution control (including its compact toggle) on a transparent background instead of MapLibre's default white one. Its links and their order stay the same.
- The legacy `packages/map` is not changed.

## Capabilities

### New Capabilities

- `map-controls`: which on-map controls the embed's map shows, where they are placed, how the attribution looks, and which camera interactions users have.

### Modified Capabilities

None.

## Impact

- `packages/embed/src/routes/Map.svelte`: `NavigationControl` and `MapLibre` props, plus disabling touch/keyboard rotation once the map is bound.
- `packages/embed/src/lib/design/map-controls.css`: control placement and attribution background.
- `packages/embed/e2e/`: new Playwright coverage for the controls.
- No API, dependency or data changes.
