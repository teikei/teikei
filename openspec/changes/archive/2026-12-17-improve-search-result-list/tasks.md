# Tasks

## 1. API: drop district results

- [x] 1.1 In `packages/api/src/services/autocomplete.ts` `parseSuggestion`, return `null` for items with `administrativeAreaType === 'county'`. States, cities and addresses stay as they are.
- [x] 1.2 Replace the empty "creates autocomplete suggestions" TODO in `packages/api/src/services/__test__/autocomplete.test.js` with tests that stub `axios.get` with a HERE payload of a city, a county and a state. Assert that the county is absent, the city and state are present (the state with `administrativeAreaType: 'state'`), and that with `entries=true` entry matches come before the places. Verify with `pnpm --filter @teikei/api test -- autocomplete`.

## 2. API: geocoder accepts bare numbers and returns the bbox

- [x] 2.1 In `packages/api/src/services/geocoder.ts`:
  - Expand a `locationid` matching `^\d+$` to `here:cm:namedplace:<digits>` before the HERE lookup; pass other IDs through unchanged.
  - Add optional `mapView {west, south, east, north}` to `HereItem`.
  - Return `bbox: [west, south, east, north]` only when `mapView` is present.
- [x] 2.2 Add `packages/api/src/services/__test__/geocoder.test.ts`, following the setup in `autocomplete.test.js`, with `axios.get` stubbed. Assert that:
  - a bare number is looked up as `here:cm:namedplace:<n>`;
  - a full `here:af:streetsection:…` ID is looked up unchanged;
  - `bbox` is returned when HERE sends `mapView`, and absent otherwise;
  - a missing `locationid` still gives BadRequest.

  Verify with `pnpm --filter @teikei/api test -- geocoder` and `pnpm --filter @teikei/api typecheck`.

## 3. Embed: entries before places

- [x] 3.1 In `packages/embed/src/lib/components/domain/map/SearchCommand.svelte`, reorder `GROUPS` to farm, depot, initiative, location, and update the comment above it.
- [x] 3.2 Add a test to `SearchCommand.svelte.spec.ts`: given one location, one farm, one depot and one initiative suggestion (location first in the input), the rendered group headings appear in the order farms, depots, initiatives, places. Verify with `pnpm --filter embed test:unit --run SearchCommand`.

## 4. Embed: short city links

- [x] 4.1 In `packages/embed/src/lib/utils/routes.ts`, make `routeBuilders.discovery.location(id)` strip a leading `here:cm:namedplace:` when the rest is digits only. Keep encoding every other ID as today.
- [x] 4.2 Extend `packages/embed/src/lib/utils/routes.spec.ts`:
  - `here:cm:namedplace:20236524` → `#/locations/20236524`;
  - `here:af:streetsection:abc` → `#/locations/here%3Aaf%3Astreetsection%3Aabc`;
  - `parseHashRoute` of both hashes yields `location` with the matching `id`.

  Verify with `pnpm --filter embed test:unit --run routes`.

## 5. Embed: frame the place area

- [x] 5.1 Add an optional `bbox?: [number, number, number, number]` to `GeocoderLocationResponse` (`lib/api/discovery.ts`) and to `DiscoveryFocus` (`lib/types/discovery.ts`, documented as `[west, south, east, north]`, location focus only). Pass it through in `routes/locations/[id]/+page.ts`.
- [x] 5.2 In `routes/Map.svelte` `applyDiscoveryFocusToMap`, when `focus.bbox` is set, call `map.fitBounds(focus.bbox, { padding: currentFitPadding(), maxZoom: zoom.searchResult, duration: FOCUS_DURATION_MS })`. Otherwise keep the existing `flyTo`.
- [x] 5.3 Update the e2e test `packages/embed/e2e/search-discovery.test.ts`. Verify with `pnpm --filter embed test:e2e search-discovery`.
  - Mock a city suggestion with ID `here:cm:namedplace:…`, and assert that the URL contains `#/locations/<number>`.
  - Mock `/geocoder` with a `bbox` spanning Zurich and Munich, and assert that both "Farm Zurich" and "Farm Main" are listed (the framed area shows both).
  - Keep the existing no-bbox case (`loc-zh`, point focus, only Farm Zurich) and the `/position/…` case unchanged.
  - Add a case where an entry and a place match the same query, and assert that the entry group is listed above the places group.

## 6. Integration checks

- [x] 6.1 Run `pnpm --filter embed check` and `pnpm --filter embed lint`, and `pnpm --filter @teikei/api typecheck`. All pass with no new warnings.
- [x] 6.2 Confirm that `git diff --stat` touches nothing under `packages/map`.

## Workflow follow-up

- Archive the change after the change request is reviewed and merged.
