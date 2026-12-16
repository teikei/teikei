# Proposal

## Why

The map sidebar in `packages/embed` mixes navigation patterns (a back arrow and an X close in the same profile), keeps a search field inside the entry detail view, hides search suggestions whenever the desktop sidebar is collapsed, and labels the entries list with a bare count that does not say it depends on the visible map area. Issue teikei/teikei#947 asks for a cleaner, more consistent layout.

## What Changes

- Search suggestions show while the desktop sidebar is collapsed, as a floating panel below the search field, without expanding the sidebar.
- The "All entries" / "My entries" scope switch moves below the search row.
- Pressing Escape while an entry profile is open goes back to the list, like the back button (restores the previous map view and list scroll).
- **BREAKING (UI)**: the X close button is removed from entry profiles. The back arrow is the only way out of a profile, and "deselect in place" goes away.
- **BREAKING (UI)**: the entry detail view no longer shows a search field. Its header becomes back arrow, entry icon and title, then the Edit/Share actions, with address and website below. Load-error states keep a back button but no search. The `/` and ⌘K shortcut does nothing while a profile is open.
- The contact view header shows the same entry icon and title layout as the detail view, through a shared header component.
- The entries count reads "{count} Einträge im Kartenbereich" (de) / "{count} entrées dans la zone de la carte" (fr-ch), including the capped variant. The "My entries" list keeps its plain count.

## Capabilities

### New Capabilities

- `map-sidebar`: layout and navigation of the map sidebar in the embed frontend: browse list header (search, scope switch, filters), search suggestions, the entry detail and contact headers, how to leave a selected entry (back, Escape), and the entries count label.

### Modified Capabilities

<!-- none: the only existing spec is account-management, which is unaffected -->

## Impact

- Code (all in `packages/embed`; legacy `packages/map` is untouched):
  - `src/routes/MapSidebar.svelte`, `src/routes/Map.svelte`
  - `src/lib/stores/sidebar-search.svelte.ts`
  - `src/lib/components/domain/map/MapSidebarHeader.svelte`, `SearchCommand.svelte`, `SlimSearchHeader.svelte` (removed), `index.ts`
  - `src/lib/components/domain/entries/EntryProfile.svelte`, `EntryContactView.svelte`, `EntriesList.svelte`, new `EntryHeader.svelte`, stories
  - `src/lib/components/domain/farms/FarmProfile.svelte`, `src/lib/components/domain/initiatives/InitiativeProfile.svelte`
  - `src/lib/utils/keyboard.ts`
  - `messages/{de-de,de-ch,de-at,fr-ch}.json`
  - `README.md` ("Sidebar navigation" section)
- Tests: `src/routes/MapSidebar.svelte.spec.ts`, and the e2e specs `search-discovery`, `detail-profile-polish`, `contact-drawer`, `bottom-sheet`, `responsive-shell-footer`, plus any spec that asserts the count text or scope button order.
- No API, backend or dependency changes.
