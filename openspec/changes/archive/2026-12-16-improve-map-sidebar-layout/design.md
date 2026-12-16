# Design

## Context

See proposal.md for motivation and `specs/map-sidebar/spec.md` for the required behavior. Current state in `packages/embed`:

- `src/routes/MapSidebar.svelte` wires the sidebar. It creates its stores in the order scope → collapse → selection → search, and that order matters: the forbid-collapse effect in `sidebar-collapse.svelte.ts` relies on it. It renders a `detailSearchHeader` snippet (`SlimSearchHeader`: back arrow + `SearchCommand`) above the load-error, farm-detail and initiative-detail views, and passes `onClose={handleCloseDetail}` to `FarmProfile`/`InitiativeProfile`, in both read and edit mode. `handleDetailBack` = request scroll restore + `onRestoreDetailView` + `handleCloseDetail`.
- `EntryProfile.svelte` (the shared shell under FarmProfile/InitiativeProfile) builds its own header: icon, h2 title, address/website/`headerMeta`, and in read mode the Edit, Share and X (`entry-detail-close`) buttons.
- `EntryContactView.svelte` header: back arrow (`entry-contact-back`) + h2 name, no icon.
- `sidebar-search.svelte.ts`: `showSuggestions = (!collapsed || isMobile) && !isMyEntriesScope && trimmed.length >= 2`.
- `SearchCommand.svelte`: the panel is `absolute top-full` inside `Command.Root` (`overflow-visible`). On Escape it calls `preventDefault` + `stopPropagation` and dismisses the panel.
- `SidebarShell.svelte`: on desktop the collapsed card is `md:top-2.5 md:bottom-auto h-auto`, so a panel absolutely positioned below the input hangs down over the map, provided no ancestor clips it.
- `Map.svelte` `handleAppRootKeydown` (on the app-root element) handles `/` and ⌘K via `isSearchShortcut` (`src/lib/utils/keyboard.ts`) and calls `sidebarComponent.focusSearch()`.
- `MapSidebarHeader.svelte` renders the scope switch above the search row.
- `EntriesList.svelte` builds its count label from `map_sidebar_entries_count` / `map_sidebar_entries_capped`. `MyEntriesList.svelte` also uses `map_sidebar_entries_count`.

## Goals / Non-Goals

**Goals:**

- Use one consistent header for entry detail and contact views, with back as the only way out.
- Let users search from the collapsed desktop sidebar without it expanding.
- Add an Escape shortcut that never fights dialogs, comboboxes, the suggestions panel, or unsaved forms.

**Non-Goals:**

- No changes to editor or creation-form headers (task levels). Their only exit stays the save bar's Cancel.
- No changes to the mobile bottom-sheet snap logic or collapse policy (forbid-collapse, forced collapse on the auth-modal route).
- No changes to legacy `packages/map`.
- No new English locale. "x entries in current view" from the issue is only the intended meaning.

## Decisions

1. **Escape = Back, not deselect in place.** The X ("deselect in place") is removed, so Back is the only exit left, and Escape mirrors it (restores camera and list scroll). Alternative considered: Escape as a plain deselect. Rejected because it would bring back exactly the behavior the issue removes.
2. **Escape is wired through the existing app-root keydown handler.** Add `isCloseSelectionShortcut(event)` to `keyboard.ts`: `key === 'Escape'`, `!event.defaultPrevented`, no modifiers. `Map.svelte` calls a new exported `MapSidebar.closeSelection()`, which runs `handleDetailBack()` only when `view.shellMode === 'detail'` (this includes load errors and excludes task levels), and calls `event.preventDefault()` only when it acted (so it returns a boolean). The suggestions panel and comboboxes already `preventDefault`/`stopPropagation` on Escape. Dialogs are portaled outside the app root, so their keystrokes never reach the handler. Listening on the app root (not `window`) keeps an embed from reacting to keys in the host page, which is the same rationale the search shortcut already uses.
3. **Remove `onClose` end to end.** Delete `onClose` from `EntryProfile`/`FarmProfile`/`InitiativeProfile` and add `onBack` (read mode). MapSidebar passes `handleDetailBack` in read mode and nothing in edit mode. `handleCloseDetail` stays as the internal tail of `handleDetailBack`, which still needs it.
4. **New shared `EntryHeader.svelte` in `components/domain/entries`.** Props: `icon?`, `title`, `backLabel`, `backTestId`, `onBack?`, plus `meta` and `actions` snippets. It renders `Sidebar.Header` → row [back IconButton (`ArrowLeftIcon`, `max-md:size-11` like today's contact view)] [icon] [title + meta] [actions]. EntryProfile uses it in both modes: read mode with back + Edit/Share, edit mode with no back button (the save bar's Cancel stays the single exit), matching today's edit header. EntryContactView uses it with the entry icon (`getPlaceIcon(entryType)`) and keeps `entry-contact-back`. The profile back button gets the new test id `entry-detail-back`. This is a domain design-system component, so Tailwind is allowed there. Route files only compose it, as AGENTS.md requires.
5. **Load-error header.** Replace `detailSearchHeader` with an `EntryHeader` that has back (`entry-detail-back`, label `nav_go_back`) and no icon or title. Then delete `SlimSearchHeader.svelte` and its export from `components/domain/map/index.ts`, since it has no other users.
6. **`focusSearch()` is a no-op in detail mode.** Change its guard to `view.isNonListMode || scope.isMyEntriesScope`. Without this, the shortcut would focus an input that no longer exists.
7. **Collapsed suggestions.** Remove the `!collapsed` term from `showSuggestions` (it becomes `!isMyEntriesScope && trimmed.length >= MIN_SEARCH_CHARS`). Do not call `collapse.expand()` on typing. If the collapsed card or `Sidebar.Root` clips the absolute panel (overflow), fix the clipping in `SidebarShell`/`SearchCommand` (e.g. `overflow-visible` on the collapsed card) instead of portaling, so keyboard navigation in `Command` keeps working. The panel's `max-height` must fit the viewport below the card (e.g. `max-h-[min(60vh,24rem)] overflow-y-auto`).
8. **Copy.** Add a new key `map_sidebar_entries_in_view` ("{count} Einträge im Kartenbereich" / fr "{count} entrées dans la zone de la carte") and update `map_sidebar_entries_capped` to "{total} Einträge im Kartenbereich · {shown} angezeigt" / fr "{total} entrées dans la zone de la carte · {shown} affichées" in all four locale files. `EntriesList` uses the new key, and `MyEntriesList` keeps `map_sidebar_entries_count`, because its list does not follow the map viewport. de-ch spelling follows that file's conventions (no ß is involved here).
9. **Scope switch.** Reorder the markup in `MapSidebarHeader.svelte` only. The test ids `scope-all-entries`/`scope-my-entries` stay the same.

## Risks / Trade-offs

- [Store creation order in MapSidebar regresses silently] → Keep the edits inside MapSidebar to the template, `focusSearch`, and the new `closeSelection` export. Do not move store creation.
- [Escape also closes the profile while a MapLibre popup is open] → Accepted. The popup is closed on detail close anyway (`handleDetailClose` in Map.svelte clears it). Verify this manually.
- [Floating panel clipped by the collapsed card, or covering the map on small desktop heights] → Use a bounded max-height with internal scroll, and add a component test that checks the panel is present while collapsed. Manually check it at 768px width.
- [Users lose pivot search from a profile] → Intended by the issue. Back plus `/` gets them to search in two keystrokes (Esc, `/`).
- [E2E selectors change] → Update `entry-detail-close` → `entry-detail-back` and drop the `detail-search-back` assertions in the listed specs as part of this change.

## Migration Plan

UI-only change, shipped with the normal embed deploy. Rollback by reverting the commit. No data or API migration.
