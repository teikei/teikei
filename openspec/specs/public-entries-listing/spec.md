# public-entries-listing Specification

## Purpose

Defines what the bulk `GET /entries` listing returns to map clients, so they can show entries and their relations without per-entry requests.

## Requirements

### Requirement: Depots in the entries listing carry their farm ids

Every depot feature in `GET /entries`, both the public listing and `?mine=true`, SHALL include `farmIds`, an array of the ids of the active farms linked to that depot, ordered by id. A depot with no linked active farm SHALL have an empty array. Farm and initiative features SHALL NOT change.

#### Scenario: Depot linked to an active farm

- **WHEN** a client requests `GET /entries` and active depot 1 is linked to active farm 1
- **THEN** the feature for depot 1 has `properties.farmIds` equal to `["1"]`

#### Scenario: Inactive farms are left out

- **WHEN** a depot is linked to an active farm and to an inactive farm
- **THEN** its `farmIds` contain only the active farm's id

#### Scenario: Depot without farms

- **WHEN** an active depot has no linked active farm
- **THEN** its `farmIds` is an empty array

#### Scenario: Own entries listing

- **WHEN** a signed-in user requests `GET /entries?mine=true` and owns a depot linked to an active farm
- **THEN** that depot's feature includes `farmIds` with the farm's id
