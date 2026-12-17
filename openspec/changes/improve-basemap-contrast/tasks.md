# Tasks

## 1. Label colours

- [x] 1.1 In `packages/embed/src/lib/design/map-style.ts`, derive a light label tint from the base colour (`chroma.mix('#ffffff', base, 0.08, 'lab')`). Use it for `label`, `labelWater` and `labelHousenumber` in `createDefaultColors`, and set `labelHalo` to ramp shade 800. Verify with a node one-off over `getMapStyle()` that the place, street, state, country, water and house number label layers have text colours at ≥ 4.5:1 against their surface (land, water, building), and halos ≥ 4.5:1 against the text.

## 2. Boundary styling

- [x] 2.1 In `map-style.ts`, set `boundary` and `boundaryDisputed` to `chroma.mix('#ffffff', base, 0.2, 'lab')`, and derive a state border tint (`chroma.mix('#ffffff', base, 0.4, 'lab')`).
- [x] 2.2 Add a post-processing step after `osm()` that updates the layers by id, as described in design.md decision 3: `boundary-state` gets the state tint, no `line-dasharray`, `line-opacity` 1, width 1.5 at z7 → 2.5 at z10 → 3 at z14 (minzoom stays 7); `boundary-state:outline` gets halo shade 800, opacity 1, width +2px; the country `:outline` layers get halo shade 800 at opacity 1; `boundary-country` and `boundary-country-disputed` get width 0 at z0 → 1 at z3 → 2 at z7 → 4 at z10. Throw an error naming the id if any of these layers is missing. Verify that `npm run check` passes in `packages/embed`.

## 3. Unit test

- [x] 3.1 Add `packages/embed/src/lib/design/map-style.spec.ts` (vitest `server` project). It builds `getMapStyle()` for every distinct `--base-color-map-base` value in `src/lib/design/theme-vars.css` and asserts, from the generated layers' paint properties, the spec's label, halo, state border and country border requirements: contrast thresholds via `chroma.contrast`; `boundary-state` minzoom 7, opacity 1 at z7, no dasharray; country width ≥ state width at z7, z10 and z14. Evaluate zoom expressions with a small local evaluator for `interpolate`/`linear` stops if `@maplibre/maplibre-gl-style-spec` is not a direct dependency (do not add a dependency just for the test). Verify it passes with `npm run test:unit -- --run --project server src/lib/design/map-style.spec.ts`, and that it fails when the post-processing step is removed.

## 4. Documentation

- [x] 4.1 Add a short note to `packages/embed/src/lib/design/DESIGN.md` under the map tokens: basemap labels are light tints with a dark halo on the dark canvas; state borders are light solid lines from z7 (tile data starts there); country borders are stronger than state borders; colours are derived from `--map-base` in `map-style.ts`.

## 5. Visual check and integration

- [ ] 5.1 Run the embed dev server and screenshot the map at z6 (default Germany view), z8 and z12 in the `teikei` and `client-demo` themes. Confirm that labels are readable, state borders are visible from z7 and weaker than country borders, and that labels do not overpower the peach markers or the network lines. Adjust the tint mix amounts if needed, keeping the unit test green.
- [ ] 5.2 In `packages/embed`, run `npm run lint`, `npm run check`, `npm run test:unit -- --run` and the mocked e2e suite (`npm run test:e2e`), and verify all pass.

## Workflow follow-up

- Archive the change after review is approved.
