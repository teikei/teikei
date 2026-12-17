# map-basemap-style Specification

## Purpose

Defines how the embed map's basemap (`packages/embed`) renders labels and administrative boundaries, so that map text stays legible on the themed map canvas and state and country borders are visible in a consistent hierarchy.

## Requirements

### Requirement: Basemap labels are legible on the map canvas

The embed basemap SHALL draw place, street, state, country, water and house number labels in text colours with at least 4.5:1 contrast (WCAG relative luminance) against the surface beneath them: land for all of them except water labels, which use water. This SHALL hold for every configured design theme. Point-of-interest, transit and road shield labels are out of scope.

#### Scenario: Place and boundary labels on land

- **WHEN** the basemap style is built for any configured design theme
- **THEN** the text colour of every place, street, state, country and house number label has a contrast ratio of at least 4.5:1 against the land colour

#### Scenario: Water labels on water

- **WHEN** the basemap style is built for any configured design theme
- **THEN** the text colour of every water name label has a contrast ratio of at least 4.5:1 against the water colour

#### Scenario: Map canvas keeps the theme colour

- **WHEN** the basemap style is built for a theme
- **THEN** the land colour is still derived from that theme's map base colour, so the canvas stays in the theme's colour family

### Requirement: Label halos separate text from the canvas

For the labels covered by the legibility requirement, the embed basemap SHALL draw any halo darker than the label text and at least 4.5:1 apart from it, so labels stay readable where they cross roads, borders or other features.

#### Scenario: Halo behind a place label

- **WHEN** the basemap style is built for any configured design theme
- **THEN** every place, street, state, country and water label that has a halo uses a halo colour darker than its text colour, with a contrast ratio of at least 4.5:1 between them

### Requirement: State borders are visible from zoom 7

The embed basemap SHALL draw state (admin level 4) borders as a solid line with at least 3:1 contrast against the land colour, fully opaque at zoom 7 and at every higher zoom. Below zoom 7 the map tiles contain no state border lines, so none are drawn there.

#### Scenario: State borders at zoom 7

- **WHEN** the map is shown at zoom 7
- **THEN** state borders are drawn at full opacity as a solid (undashed) line
- **AND** the line colour has a contrast ratio of at least 3:1 against the land colour

#### Scenario: State borders at higher zoom

- **WHEN** the map is shown at any zoom above 7
- **THEN** state borders are drawn at full opacity as a solid line that is at least as wide as at zoom 7

#### Scenario: Default Germany view at zoom 6

- **WHEN** the map opens at the default Germany view (zoom 6)
- **THEN** no state border lines are drawn
- **AND** state names are shown as legible labels

### Requirement: Country borders stay more prominent than state borders

The embed basemap SHALL draw country (admin level 2) borders with at least 3:1 contrast against the land colour and at least as wide and as strong in contrast as state borders at every zoom where both are drawn.

#### Scenario: Country and state borders at the same zoom

- **WHEN** the map is shown at a zoom of 7 or above
- **THEN** the country border line is at least as wide as the state border line
- **AND** the country border colour has at least the same contrast against the land colour as the state border colour
