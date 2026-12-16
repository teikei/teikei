# Tasks

All paths are relative to `packages/embed`. Read the repository and embed `AGENTS.md` rules before editing: route components only compose design-system components, and legacy `packages/map` is not touched.

## 1. Entries count wording

- [x] 1.1 In `messages/de-de.json`, `de-ch.json` and `de-at.json`, add `map_sidebar_entries_in_view` = "{count} Einträge im Kartenbereich" and change `map_sidebar_entries_capped` to "{total} Einträge im Kartenbereich · {shown} angezeigt". In `messages/fr-ch.json`, add "{count} entrées dans la zone de la carte" and "{total} entrées dans la zone de la carte · {shown} affichées". Verify that `pnpm --filter embed check` regenerates paraglide without errors.
- [x] 1.2 Switch `src/lib/components/domain/entries/EntriesList.svelte` to `m.map_sidebar_entries_in_view` and leave `MyEntriesList.svelte` on `map_sidebar_entries_count`. Update any assertions on the count text in `src/routes/MapSidebar.svelte.spec.ts` and `e2e/*.test.ts` (grep for `Einträge`). Verify that the updated specs pass and include a check for the capped wording.

## 2. Browse header order

- [x] 2.1 In `src/lib/components/domain/map/MapSidebarHeader.svelte`, reorder to search row (search + collapse toggle) → scope switch → `RegionFilters`, keeping test ids. Add a `MapSidebar.svelte.spec.ts` case asserting that `scope-all-entries` comes after the search input in document order. Verify that it passes, and that `e2e/my-entries-scope.test.ts` still passes.

## 3. Search suggestions in the collapsed desktop sidebar

- [x] 3.1 In `src/lib/stores/sidebar-search.svelte.ts`, drop the `!collapsed` term from `showSuggestions` (remove the now-unused `collapsed` source if nothing else reads it). Update `src/lib/stores/sidebar-search.svelte.spec.ts` so suggestions show while collapsed on desktop and stay hidden in my-entries scope or under 2 characters. Verify that the spec passes.
- [x] 3.2 Make sure the suggestion panel in `src/lib/components/domain/map/SearchCommand.svelte` is not clipped by the collapsed card (`src/lib/components/layout/SidebarShell.svelte` / sidebar root overflow) and give it a bounded height with internal scroll. Typing must not expand the sidebar. Add a `MapSidebar.svelte.spec.ts` case: collapsed sidebar + query of 2 or more characters → `search-suggestions` visible and `sidebar-collapse-toggle` still reports collapsed. Verify that it passes, and manually check at ~768px and ~1280px widths that the panel floats over the map.
- [x] 3.3 Extend `e2e/search-discovery.test.ts` with a collapsed-sidebar search that selects a farm suggestion and lands on its profile. Verify with `pnpm --filter embed exec playwright test --project=mocked e2e/search-discovery.test.ts`.

## 4. Shared entry header, back-only navigation, no search in detail

- [x] 4.1 Create `src/lib/components/domain/entries/EntryHeader.svelte` (props `icon?`, `title?`, `backLabel`, `backTestId`, `onBack?`, snippets `meta`, `actions`), export it from `entries/index.ts`, and add `EntryHeader.stories.svelte` (with back + actions, without back, contact variant). Verify that the stories render in Storybook and that `pnpm --filter embed check` passes.
- [x] 4.2 Refactor `src/lib/components/domain/entries/EntryProfile.svelte` to use `EntryHeader`: in read mode back (`entry-detail-back`, `nav_go_back`) + icon + title + address/website/`headerMeta` + Edit/Share. In edit mode, icon + title only. Remove the X button, the `XIcon` import and the `onClose` prop, and add `onBack`. Update `FarmProfile.svelte`, `InitiativeProfile.svelte` and `EntryProfile.stories.svelte` to match. Verify that `pnpm --filter embed check` passes.
- [x] 4.3 In `src/routes/MapSidebar.svelte`, pass `onBack={handleDetailBack}` to the read-mode profiles and nothing to the editors. Replace the `detailSearchHeader` snippet in the load-error branches with an `EntryHeader` back-only header. Change the `focusSearch()` guard to `view.isNonListMode || scope.isMyEntriesScope`. Do not move store creation. Delete `src/lib/components/domain/map/SlimSearchHeader.svelte` and its export in `map/index.ts`. Verify that grep finds no `SlimSearchHeader`, `entry-detail-close` or `detail-search-back` left in `src`.
- [x] 4.4 Update `EntryContactView.svelte` to use `EntryHeader` with `getPlaceIcon(entryType)`, keeping `entry-contact-back`. Verify that a `MapSidebar.svelte.spec.ts` (or component) case finds the entry icon image in the contact header.
- [x] 4.5 Update `src/routes/MapSidebar.svelte.spec.ts`: profiles render `entry-detail-back` and no `entry-detail-close`, no search input in detail and error states, back restores the list, and `focusSearch()` is a no-op in detail. Update `e2e/detail-profile-polish.test.ts`, `e2e/search-discovery.test.ts`, `e2e/contact-drawer.test.ts`, `e2e/bottom-sheet.test.ts` and `e2e/responsive-shell-footer.test.ts` from `entry-detail-close`/`detail-search-back` to `entry-detail-back`. Verify that `pnpm --filter embed exec vitest run src/routes/MapSidebar.svelte.spec.ts` and those Playwright specs pass.
- [x] 4.6 Update the "Sidebar navigation" section of `README.md`: the selected-entry level has no search, back is the only exit (also via Escape), and the X is gone. Verify by reading the section back against `specs/map-sidebar/spec.md`.

## 5. Escape leaves a selected entry

- [x] 5.1 Add `isCloseSelectionShortcut(event)` to `src/lib/utils/keyboard.ts` (Escape, not `defaultPrevented`, no modifiers) with unit tests in a new `src/lib/utils/keyboard.spec.ts`. Verify that the spec passes.
- [x] 5.2 Export `closeSelection(): boolean` from `src/routes/MapSidebar.svelte`. It runs `handleDetailBack()` and returns true only when `view.shellMode === 'detail'`. In `src/routes/Map.svelte` `handleAppRootKeydown`, call it on the shortcut and `preventDefault` only when it returns true. Add `MapSidebar.svelte.spec.ts` cases: in detail mode it returns true and the list returns. In the editor, contact and list views it returns false and nothing changes. Verify that they pass.
- [x] 5.3 Add an e2e case (in `e2e/detail-profile-polish.test.ts`): open a profile, press Escape, and check that the list is back. With search suggestions open on the list, Escape only closes the panel. Verify with the mocked Playwright project.

## 6. Integration verification

- [x] 6.1 Run `pnpm --filter embed check`, `pnpm --filter embed lint`, `pnpm --filter embed exec vitest run`, and `pnpm --filter embed test:e2e`. All must pass.
- [x] 6.2 Manual smoke test in `pnpm --filter embed dev` on desktop and the mobile viewport (peek/half/full snaps): collapsed search, scope switch order, profile and contact headers, Escape, count wording in de-de and fr-ch. Note the results in the PR description.
