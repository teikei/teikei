# map-sidebar Specification

## Purpose

Defines how the map sidebar in the embed frontend is laid out and navigated: the browse list header, search suggestions, entry detail and contact headers, how to leave a selected entry, and the entries count label.

## Requirements

### Requirement: Search suggestions in the collapsed desktop sidebar

On desktop, the sidebar SHALL show search suggestions while it is collapsed, once the query has at least two characters. The suggestions SHALL appear as a floating panel below the search field, and showing them SHALL NOT expand the sidebar.

#### Scenario: Typing into the collapsed sidebar

- **GIVEN** the desktop sidebar is collapsed in "All entries" scope
- **WHEN** the user types a query of two or more characters into the search field
- **THEN** a suggestions panel appears below the search field
- **AND** the sidebar stays collapsed and the entries list stays hidden

#### Scenario: Selecting a suggestion from the collapsed sidebar

- **GIVEN** suggestions are shown while the desktop sidebar is collapsed
- **WHEN** the user selects an entry suggestion
- **THEN** the entry's profile opens in the sidebar

#### Scenario: Escape dismisses suggestions first

- **GIVEN** the suggestions panel is open
- **WHEN** the user presses Escape
- **THEN** the panel closes, the query stays in the field, and nothing else changes

### Requirement: Browse header order

The browse level header SHALL show, from top to bottom: the search row (search field and collapse toggle), then the "All entries" / "My entries" scope switch for signed-in users, then the region filters.

#### Scenario: Signed-in user sees the scope switch below search

- **GIVEN** a signed-in user on the browse level with the sidebar expanded
- **WHEN** the sidebar header renders
- **THEN** the scope switch appears below the search field and above the region filters

#### Scenario: Signed-out user

- **GIVEN** a signed-out user on the browse level
- **WHEN** the sidebar header renders
- **THEN** no scope switch is shown and the search row is followed by the region filters

### Requirement: Back is the only way to leave a selected entry

An entry profile (farm or initiative, read mode) SHALL offer a back button and SHALL NOT offer a close (X) button. Back SHALL return to the browse list, restoring the map view and list scroll position from before the profile was opened.

#### Scenario: Profile header has no close button

- **WHEN** an entry profile is open
- **THEN** its header shows a back button and no close button

#### Scenario: Back restores the list

- **GIVEN** the user scrolled the list and opened an entry, which moved the map
- **WHEN** the user activates the back button
- **THEN** the browse list is shown at its previous scroll position and the map returns to its previous view

### Requirement: Escape leaves a selected entry

While an entry profile or a profile load error is shown, pressing Escape inside the app SHALL behave like the back button. Escape SHALL NOT leave the view when another control already handled it (search suggestions, comboboxes, dialogs), nor on task levels (editors, creation forms, contact form).

#### Scenario: Escape closes the profile

- **GIVEN** an entry profile is open and no popup, dialog or suggestions panel is open
- **WHEN** the user presses Escape
- **THEN** the sidebar returns to the browse list as if back had been activated

#### Scenario: Escape in an open dialog

- **GIVEN** an entry profile is open with a dialog on top of it
- **WHEN** the user presses Escape
- **THEN** only the dialog closes and the profile stays open

#### Scenario: Escape on a task level

- **GIVEN** the contact form or an editor is open
- **WHEN** the user presses Escape
- **THEN** the view does not change

#### Scenario: Escape on the browse level

- **GIVEN** no entry is selected
- **WHEN** the user presses Escape
- **THEN** the view does not change

### Requirement: Entry detail header without search

The entry detail view SHALL NOT show a search field. Its header SHALL show, in one row, the back button, the entry type icon and the entry name, then the edit (owners only) and share actions; address and website SHALL appear below the name. A profile load error SHALL show a back button without a search field.

#### Scenario: Detail header layout

- **WHEN** a farm profile is open
- **THEN** the header shows the back button, the farm icon, the farm name, and the share action, with the address below
- **AND** no search field is shown anywhere in the sidebar

#### Scenario: Load error

- **WHEN** opening an entry fails (not found or other error)
- **THEN** the error message is shown with a back button and no search field

#### Scenario: Search shortcut while a profile is open

- **GIVEN** an entry profile is open
- **WHEN** the user presses `/` or ⌘K/Ctrl+K
- **THEN** nothing happens and the profile stays open

### Requirement: Contact view header matches the detail header

The contact view header SHALL show the back button, the entry type icon and the entry name in the same layout as the entry detail header.

#### Scenario: Contacting a farm

- **WHEN** the user opens the contact form for a farm
- **THEN** the header shows the back button, the farm icon and the farm name

### Requirement: Entries count refers to the visible map area

In "All entries" scope, the entries list count SHALL say that the entries are those in the current map area. In German locales it SHALL read "{count} Einträge im Kartenbereich" and in French "{count} entrées dans la zone de la carte". When the list is capped, the label SHALL keep this wording and also state how many are shown. The "My entries" list SHALL keep its plain count.

#### Scenario: Uncapped count in German

- **GIVEN** the locale is de-de and 12 entries lie in the current map area
- **WHEN** the entries list renders
- **THEN** the count reads "12 Einträge im Kartenbereich"

#### Scenario: Capped count

- **GIVEN** the locale is de-de and 350 entries lie in the current map area, of which 200 are listed
- **WHEN** the entries list renders
- **THEN** the count reads "350 Einträge im Kartenbereich · 200 angezeigt"

#### Scenario: French count

- **GIVEN** the locale is fr-ch and 12 entries lie in the current map area
- **WHEN** the entries list renders
- **THEN** the count reads "12 entrées dans la zone de la carte"

#### Scenario: My entries scope

- **GIVEN** a signed-in user in "My entries" scope with 3 entries
- **WHEN** the list renders
- **THEN** the count reads "3 Einträge"
