# Proposal

## Why

The map search mixes community entries and places in a way that buries what people mostly look for. Place results (from the HERE geocoder) are listed above farms, depots and initiatives. The list is cluttered with district results (Landkreise, Stadtkreise) that duplicate the city of the same name. Selecting a city zooms in to street level instead of showing the city, and the URL carries HERE's internal `here:cm:namedplace:` prefix (issue #954).

## What Changes

- Search suggestions list entry groups (farms, depots, initiatives) first and place results last, in both the map sidebar search and the search widget.
- The autocomplete API no longer returns district-level places (HERE administrative areas of type `county`, i.e. Landkreise and Stadtkreise). States and cantons stay.
- Selecting a city links to `#/locations/<number>` instead of `#/locations/here%3Acm%3Anamedplace%3A<number>`. The geocoder API accepts the bare number. Full HERE IDs in old links and IDs of other result kinds (streets, addresses) keep working.
- The geocoder API also returns the place's display bounding box. When a place result has one, the map frames that area (e.g. all of Kassel) instead of always flying to zoom level 14. Without a bounding box, and for `/position/…` links, the map keeps today's behaviour.

## Capabilities

### New Capabilities

- `place-search`: what the map search returns and how selecting a place result is addressed in the URL and shown on the map.

### Modified Capabilities

<!-- none -->

## Impact

- `packages/api`: `src/services/autocomplete.ts` (drop county results), `src/services/geocoder.ts` (accept bare place numbers, return the bounding box), plus tests in `src/services/__test__/`.
- `packages/embed`: `SearchCommand.svelte` (group order), `lib/utils/routes.ts` (short place IDs), `routes/locations/[id]/+page.ts` (pass the bounding box), `lib/api/discovery.ts` and `lib/types/discovery.ts` (bounding box type), `routes/Map.svelte` (frame the area), plus unit and e2e tests.
- The `/geocoder` request accepts a bare number as `locationid`, and the response gains a `bbox` field. Both are additive. The field is not filtered, because the anonymous `geocoder:create` scope lists no fields.
- The legacy `packages/map` is not changed. Because the API expands short IDs, short links from the search widget also resolve on a host page that still runs the legacy map.
