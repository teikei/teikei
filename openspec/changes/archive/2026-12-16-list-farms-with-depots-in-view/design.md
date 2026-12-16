# Design

## Context

See proposal.md, Why. Current state:

- `packages/embed/src/routes/Map.svelte` `syncSidebarEntriesToViewport()` calls `filterSidebarEntriesByViewport(mapEntries, (c) => bounds.contains(c))` on debounced map moves. Without bounds it calls it with no predicate.
- `packages/embed/src/lib/utils/entries-viewport.ts` keeps Farm/Initiative features whose own point passes the predicate.
- `GET /entries` → `domain/entries.ts` `listActive`/`listOwned` → `repositories/depots.ts` `findMapEntries` (`findActive` with `PUBLIC_ENTRY_COLUMNS`) and `findOwnedMapEntries` (`findOwnedBy`). Depots carry no farm relation. The `farmsDepots` join is used only by the detail and admin loaders (`findFarms`).
- `services/serializers.ts` `toDepot` and the `toGeoJSON` hook pass unknown row keys through into feature properties.

## Goals / Non-Goals

**Goals:** one extra grouped query per listing (no N+1); a pure, unit-tested filter change; no change to the no-bounds path.

**Non-Goals:** changing which depots or farms the listing returns; showing why a farm is listed; changing the my-entries scope (it uses `myEntries` in `MapSidebar.svelte`, not the viewport filter).

## Decisions

1. **`farmIds` on depots, not `depotIds` on farms.** The filter scans depots in view and collects their farm ids into a `Set`, then keeps farms by id: O(entries) per sync. With `depotIds` on farms, the filter would need a depot-id→coordinate map first. Rejected alternatives: client-side detail fetches for in-view depots (N requests per map move), and nested `farms` collections in the listing (payload bloat).
2. **Load in the depots repository.** Add a helper `findFarmIds(depotIds, trx)` that reuses the `findFarms` join, restricted to `farms.active = true`, selecting `farms.id`, grouped with `byEntry(rows, toId)`. `findMapEntries` and `findOwnedMapEntries` map rows to `{ ...row, farmIds: farmIds(row.id) }`. `findAllOwned` (admin) is untouched. This keeps the controller → domain → repository layering and `domain/entries.ts` unchanged. `forEntries` already skips the query for zero ids. The `in` list contains all active depot ids. Postgres handles a list of a few thousand ids well. If it ever did not, `findFarmIds` could switch to a join without the `in` list, with no contract change.
3. **Ids are strings.** They match the other entry ids in the response (`id` columns are serialized as strings, and the existing snapshots show `"id": "1"`). The embed compares them with `String(feature.properties.id)`.
4. **Filter shape.** In `filterSidebarEntriesByViewport`, with a predicate: first build `farmIdsInView` from depot features whose coordinate passes the predicate (`properties.farmIds ?? []`), then filter main entries with `inView(own point) || (type === 'Farm' && farmIdsInView.has(String(id)))`. Without a predicate, behavior stays the same. Filtering a single array keeps the order and prevents duplicates by construction.

## Risks / Trade-offs

- [The API snapshots of `/entries` change] → update them deliberately and review the diff: only `farmIds` may appear.
- [Extra query cost on the unpaginated public listing] → one indexed query over `farms_depots` (FK columns) joined to `farms`. Build can check the timing locally with the seed.
- [Legacy `packages/map` receives an extra property] → it reads named properties from features and ignores the rest. No change there (hotfix-only package).
- [Embed mocked e2e fixtures lack `farmIds`] → the field is optional, so existing fixtures keep working. The new e2e test adds it explicitly.

## Assumptions

- "In addition to existing behavior" means the union of farms in view and farms with a depot in view. Initiatives are unchanged.
- Only active farms count in `farmIds`. The listing already contains only active depots, and `?mine=true` only active owned ones.
- No reordering or visual distinction for depot-linked farms.

## Migration Plan

No data migration. The API is deployed before or together with embed. An embed running against an older API sees no `farmIds` and falls back to today's behavior. To roll back, revert either side independently.
