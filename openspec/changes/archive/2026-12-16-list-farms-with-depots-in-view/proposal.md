# Proposal

## Why

Consumers look for pickup points (depots) near them, but the farm that supplies a depot is often outside the visible map area. The sidebar in `packages/embed` lists only farms and initiatives whose own location is in view, so those farms are missing from the list (teikei/teikei#953). The client cannot fix this alone: the bulk `GET /entries` listing carries no link between depots and farms.

## What Changes

- `GET /entries` (public listing and `?mine=true`) adds `farmIds: string[]` to every depot feature: the ids of the active farms linked to that depot, loaded in one grouped query. No other field changes.
- The embed `DepotProperties` type gains an optional `farmIds`.
- The embed sidebar's viewport filter keeps today's farms and initiatives in view and also keeps every farm linked to at least one depot in view. No duplicates, and the existing order is kept.
- Out of scope: legacy `packages/map`, map markers and the network layer, new UI hints, sort order, the my-entries scope and sidebar search.

## Capabilities

### New Capabilities

- `public-entries-listing`: what the bulk `GET /entries` listing returns for the map, here the depot→farm ids.
- `map-sidebar-entry-list`: which entries the embed map sidebar lists for the current viewport.

### Modified Capabilities

None.

## Impact

- API: `packages/api/src/repositories/depots.ts` (`findMapEntries`, `findOwnedMapEntries`), tests and snapshots in `packages/api/src/services/__test__/`.
- Embed: `packages/embed/src/lib/types/entries.ts`, `packages/embed/src/lib/utils/entries-viewport.ts` and its spec, plus a Playwright test in `packages/embed/e2e/bbox-follow.test.ts`.
- The response grows by one small array per depot. Clients that ignore unknown properties are unaffected.
