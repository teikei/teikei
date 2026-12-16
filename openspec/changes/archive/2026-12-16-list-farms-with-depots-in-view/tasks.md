# Tasks

## 1. API: depot farm ids in the entries listing

- [x] 1.1 In `packages/api/src/repositories/depots.ts`, add `findFarmIds(depotIds, trx)` (join `farmsDepots` → `farms`, `farms.active = true`, select `farms.id`, order by `farms.id`, via `forEntries`), and attach `farmIds` (grouped with `byEntry(rows, toId)`) to rows returned by `findMapEntries` and `findOwnedMapEntries`. Leave `findAllOwned` unchanged.
- [x] 1.2 In `packages/api/src/services/__test__/entriesList.test.ts` (or `entriesPublic.test.ts`), add tests: the seeded depot 1 has `farmIds: ["1"]` in `GET /entries`; a depot linked to an active and an inactive farm lists only the active one; a depot without farms has `[]`; `GET /entries?mine=true` includes `farmIds` on owned depots.
- [x] 1.3 Update the affected snapshots in `packages/api/src/services/__test__/__snapshots__/` and check that `farmIds` on depots is the only difference.

## 2. Embed: type and viewport filter

- [x] 2.1 Add `farmIds?: string[]` to `DepotProperties` in `packages/embed/src/lib/types/entries.ts`.
- [x] 2.2 Extend `filterSidebarEntriesByViewport` in `packages/embed/src/lib/utils/entries-viewport.ts`. When a predicate is given, collect farm ids from in-view depots and also keep farms whose id is in that set. The no-predicate path stays unchanged. Update the doc comment.
- [x] 2.3 Add cases to `packages/embed/src/lib/utils/entries-viewport.spec.ts`: an out-of-view farm with a depot in view is kept; an out-of-view farm whose depots are out of view is dropped; a farm in view with depots in view appears once; order is preserved; a depot without `farmIds` adds nothing; initiatives are unaffected; depots are never returned.
- [x] 2.4 Add a mocked Playwright test to `packages/embed/e2e/bbox-follow.test.ts`: `/entries` returns a farm far outside the initial view and a depot in view with `farmIds` pointing at it. The sidebar lists the farm, and the entry count includes it.

## 3. Verification

- [x] 3.1 `cd packages/api && npm run typecheck && npm test -- src/services/__test__/entriesList.test.ts src/services/__test__/entriesPublic.test.ts`
- [x] 3.2 `cd packages/api && npm test`
- [x] 3.3 `cd packages/embed && npm run check && npm run lint && npm run test:unit -- --run`
- [x] 3.4 `cd packages/embed && npx playwright test --project=mocked e2e/bbox-follow.test.ts`, then `npm run test:e2e`
