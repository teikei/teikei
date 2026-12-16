# map-sidebar-entry-list Specification

## Purpose

Defines which entries the embed map sidebar lists for the current map view, so people find the farms and initiatives relevant to the area they are looking at.

## Requirements

### Requirement: Sidebar lists main entries located in view

In the all-entries scope, the sidebar SHALL list farms and initiatives whose own location is inside the current map view. It SHALL NOT list depots as entries.

#### Scenario: Farm in view

- **WHEN** a farm's location is inside the map view
- **THEN** the sidebar lists the farm

#### Scenario: Initiative out of view

- **WHEN** an initiative's location is outside the map view
- **THEN** the sidebar does not list the initiative

#### Scenario: Depot in view

- **WHEN** a depot's location is inside the map view
- **THEN** the depot itself is not a sidebar entry

### Requirement: Sidebar lists farms that have a depot in view

In the all-entries scope, the sidebar SHALL also list every farm linked (through the depot's `farmIds`) to at least one depot whose location is inside the current map view, even when the farm's own location is outside it. Each farm SHALL appear at most once, and entries SHALL keep the order of the entries listing.

#### Scenario: Farm out of view with a depot in view

- **WHEN** a farm's location is outside the map view and one of its depots is inside it
- **THEN** the sidebar lists the farm

#### Scenario: Farm out of view with no depot in view

- **WHEN** a farm's location and all of its depots are outside the map view
- **THEN** the sidebar does not list the farm

#### Scenario: Farm in view with depots in view

- **WHEN** a farm and two of its depots are inside the map view
- **THEN** the sidebar lists the farm once

#### Scenario: Map view changes

- **WHEN** the user pans the map so that a depot of an out-of-view farm comes into view
- **THEN** after the sidebar sync, the farm appears in the list and the entry count includes it

#### Scenario: Depot without farm ids

- **WHEN** a depot in view has no `farmIds`
- **THEN** no extra farm is listed because of it

### Requirement: Sidebar without a map view lists all main entries

When no map view is available, the sidebar SHALL list all farms and initiatives, as before.

#### Scenario: No map bounds yet

- **WHEN** entries load before the map has bounds
- **THEN** the sidebar lists every farm and initiative and no depot
