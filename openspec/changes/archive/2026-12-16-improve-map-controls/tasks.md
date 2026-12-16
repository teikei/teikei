# Tasks

## 1. Compass removal and north-up map

- [x] 1.1 In `packages/embed/src/routes/Map.svelte`, pass `showCompass={false}` to `NavigationControl`, and pass `dragRotate={false}` and `pitchWithRotate={false}` to `MapLibre`. Verify by checking that the rendered page has no `.maplibregl-ctrl-compass`.
- [x] 1.2 Add an `$effect` in `Map.svelte` that calls `map.touchZoomRotate.disableRotation()` and `map.keyboard.disableRotation()` once `map` is bound. Verify that `pnpm --filter embed check` passes.
- [x] 1.3 Add a Playwright test, `packages/embed/e2e/map-controls.test.ts` (mocked project), that asserts: the zoom in, zoom out and geolocate buttons are visible; no `.maplibregl-ctrl-compass` exists; and the map stays unrotated after a right-button drag on the canvas (the rendered map area is unchanged, since the map instance is not exposed to the page). Verify it passes with `pnpm --filter embed test:e2e -- map-controls`.

## 2. Control placement

- [x] 2.1 In `packages/embed/src/lib/design/map-controls.css`, add a `@media (min-width: 768px)` rule that centres `.maplibregl-ctrl-top-right` vertically (`top: 50%; transform: translateY(-50%)`) and drops the top margin of its first control. Keep the current mobile placement.
- [x] 2.2 Extend `e2e/map-controls.test.ts` to check that, at 1280×900, the control stack's vertical centre is within 4px of half the map height. Verify that test and the existing `e2e/auth-overlay-responsive.test.ts` mobile reachability test both pass.

## 3. Transparent attribution

- [x] 3.1 In `map-controls.css`, set `background: transparent` on `.maplibregl-ctrl-attrib`, `.maplibregl-ctrl-attrib.maplibregl-compact` and `.maplibregl-ctrl-attrib-button`. Verify by checking the attribution visually in the `teikei` and `client-demo` themes (dev server screenshot). If the text is hard to read, set a light colour from an existing map token (`--map-popup-foreground`).
- [x] 3.2 Extend `e2e/map-controls.test.ts` to assert that the computed background colour of `.maplibregl-ctrl-attrib` is transparent. Verify that test and `e2e/responsive-shell-footer.test.ts` (attribution link order) both pass.

## 4. Integration

- [x] 4.1 Run `pnpm --filter embed lint`, `pnpm --filter embed check`, `pnpm --filter embed test:unit -- --run` and the full mocked e2e suite (`pnpm --filter embed test:e2e`), and verify all pass.

## Workflow follow-up

- Archive the change after review is approved.
