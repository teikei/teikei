# Design

## Context

See proposal.md (Why) for motivation and `specs/place-search/spec.md` for the required behaviour.

- `POST /autocomplete?entries=true` already returns entry matches before HERE results (`mergeWithEntries` in `packages/api/src/services/autocomplete.ts`). `SearchCommand.svelte` then regroups the flat list by type in a fixed `GROUPS` order with `location` first, which puts places on top. The sidebar search and the search widget both render `SearchCommand`. `GeocoderField.svelte` (the entry address field) calls autocomplete without entries and drops every region on the client.
- `parseSuggestion` in `autocomplete.ts` passes HERE's `administrativeAreaType` through unchanged. HERE reports districts (Landkreise, Stadtkreise, Bezirke) as `county`.
- `routeBuilders.discovery.location(id)` URL-encodes the full HERE ID. The loader `routes/locations/[id]/+page.ts` sends `params.id` to `POST /geocoder`, which calls HERE `/lookup?id=…`. HERE needs the full ID.
- The search widget links to `/karte/#/locations/…` on the host site. That page may still run the legacy `packages/map`, which also resolves `/locations/:id` through `POST /geocoder` and must not be changed.
- HERE `/lookup` returns `mapView {west, south, east, north}`, but `geocoder.ts` drops it. `Map.svelte` `applyDiscoveryFocusToMap` always calls `flyTo` at `zoom.searchResult` (14). Region browsing and network framing in the same file already call `map.fitBounds(…, { padding: currentFitPadding(), maxZoom: zoom.searchResult })`.
- `filterAllowedFields` only filters when the scope defines `fields`. `geocoder:create` defines none, so a new response field reaches clients without a permissions change.

## Goals / Non-Goals

**Goals:**

- Keep each fix in one place, so that every caller gets it: the county filter and ID expansion in the API, and group order in `SearchCommand`.
- Keep old links (full IDs) and the legacy map working.

**Non-Goals:**

- No change to `packages/map`, to `/position/…` focus, or to the entry address field (`GeocoderField`).
- No map preview inside the sidebar. "Show a map area" is read as framing the place's area on the main map (Kassel shown as a whole city).
- No change to the order within a group, or to how entries are matched.

## Decisions

### 1. Reorder `GROUPS` instead of rendering the flat API order

Move `location` to the end of `GROUPS` (farm, depot, initiative, location) and update the comment above it.
_Alternative:_ drop the grouping and render the API order. Rejected because the type headings and icons are an established part of the panel (#924), and the API order would only put entries first, not group them.

### 2. Filter counties in `parseSuggestion`

Return `null` for `administrativeAreaType === 'county'`. Null results are already dropped, so the existing filter handles them.
_Alternative:_ filter in the embed. Rejected because the widget, the sidebar and future callers would each need the filter, and the API would keep sending results that nobody shows.

### 3. Shorten in the route builder, expand in the API

- `routeBuilders.discovery.location(id)` strips a leading `here:cm:namedplace:` when the remainder is all digits, then encodes as before.
- `geocoder.ts` maps a `locationid` matching `^\d+$` to `here:cm:namedplace:<digits>` before calling HERE.
- Other IDs pass through unchanged on both sides.
- The route keeps `id` as given (`params.id`), so the map focus key stays stable.

_Alternative:_ expand in the embed loader. Rejected because widget links can land on a host page that runs the legacy map, which would then send the bare number to `/geocoder` and fail. Expanding in the API makes short links work for both frontends without touching `packages/map`.

### 4. `bbox` as `[west, south, east, north]`

- Add `mapView?: { west; south; east; north }` to `HereItem`.
- Return `bbox: [west, south, east, north]` from `/geocoder` only when `mapView` is present.
- The array order matches MapLibre's `LngLatBoundsLike`, so the embed can pass it to `fitBounds` directly.
- Add `bbox?: [number, number, number, number]` to `GeocoderLocationResponse` and to `DiscoveryFocus`. The location loader passes it through.

### 5. Frame with `fitBounds`, keep `flyTo` as fallback

In `applyDiscoveryFocusToMap`, when `focus.bbox` is set, call `map.fitBounds(focus.bbox, { padding: currentFitPadding(), maxZoom: zoom.searchResult, duration: FOCUS_DURATION_MS })`. Otherwise keep today's `flyTo`.

- Capping at `zoom.searchResult` keeps small places (addresses, villages) no closer than today, and matches region browsing.
- `currentFitPadding()` keeps the area clear of the desktop sidebar and the mobile sheet.

## Risks / Trade-offs

- [HERE IDs of other kinds could also be all digits after a different prefix] → Only `here:cm:namedplace:` is stripped, so a bare number always means a named place, and expansion cannot misread other IDs.
- [HERE omits `mapView` for some results] → `bbox` is optional and the frontend falls back to `flyTo` at zoom 14.
- [Very large areas (states) zoom far out] → That is the expected view for a state, and the map's existing `minZoom` still limits how far it can zoom out.
- [Behaviour depends on the HERE response shape] → API tests stub `axios.get` with HERE-shaped payloads (county item, item with and without `mapView`), so the mapping is checked without network access.

## Migration Plan

No data migration. Deploy the API first: the embed then sends short IDs only to an API that expands them. Old full-ID links keep working. Rollback: revert the embed first, then the API. Short links created in between would stop resolving after an API rollback.
