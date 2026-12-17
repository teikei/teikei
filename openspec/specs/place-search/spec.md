# place-search Specification

## Purpose

Defines what the map search in the embed frontend offers for a query (community entries and places), in which order, and how a selected place is addressed in the URL and framed on the map.

## Requirements

### Requirement: Entry results come before place results

The search suggestions in the map sidebar and in the search widget SHALL list farms, depots and initiatives before places. Places SHALL be the last group.

#### Scenario: Query matches entries and places

- **GIVEN** a query matches a farm, a depot, an initiative and a place
- **WHEN** the suggestions are shown
- **THEN** the groups appear in the order farms, depots, initiatives, places

#### Scenario: Query matches only places

- **GIVEN** a query matches no entry and at least one place
- **WHEN** the suggestions are shown
- **THEN** only the places group is shown

### Requirement: District-level places are not suggested

The search SHALL NOT suggest district-level administrative areas (Landkreise, Stadtkreise, Bezirke). Cities, streets, addresses, states and cantons SHALL still be suggested.

#### Scenario: Query names both a city and its district

- **GIVEN** HERE returns the city "Kassel" and the district "Landkreis Kassel" for the query "Kassel"
- **WHEN** the search suggestions are requested
- **THEN** "Kassel" is suggested
- **AND** "Landkreis Kassel" is not suggested

#### Scenario: Query names a state

- **WHEN** the search suggestions are requested for "Hessen"
- **THEN** the state "Hessen" is still suggested and labelled as a state

### Requirement: City results are linked by their number only

A selected city or other named place SHALL link to `#/locations/<number>`, without HERE's `here:cm:namedplace:` prefix. Other place results SHALL keep their full ID in the link. Links with a full ID SHALL keep working.

#### Scenario: Selecting a city

- **GIVEN** the place suggestion "Kassel" has the ID `here:cm:namedplace:20236524`
- **WHEN** the user selects it
- **THEN** the URL hash is `#/locations/20236524`
- **AND** the map shows Kassel

#### Scenario: Opening an old link with the full ID

- **WHEN** the user opens `#/locations/here%3Acm%3Anamedplace%3A20236524`
- **THEN** the map shows Kassel

#### Scenario: Selecting a street result

- **GIVEN** a place suggestion has the ID `here:af:streetsection:abc`
- **WHEN** the user selects it
- **THEN** the URL hash is `#/locations/here%3Aaf%3Astreetsection%3Aabc`

### Requirement: A selected place is framed on the map

When a place has a display area, the map SHALL frame that area, clear of the sidebar, and SHALL zoom in no further than the search result zoom level. When it has no display area, and for position links, the map SHALL centre on the point at the search result zoom level.

#### Scenario: Selecting a city

- **WHEN** the user selects the city "Kassel"
- **THEN** the map shows the whole city area of Kassel, not a street-level view of its centre

#### Scenario: Selecting a place with a small area

- **GIVEN** a place's display area would need a zoom above the search result zoom level
- **WHEN** the user selects it
- **THEN** the map zooms to the search result zoom level, centred on that area

#### Scenario: Place without an area

- **GIVEN** the geocoder returns no display area for a place
- **WHEN** the user selects it
- **THEN** the map centres on the place's position at the search result zoom level

#### Scenario: Position link

- **WHEN** the user opens `#/position/47.376887,8.541694`
- **THEN** the map centres on that position at the search result zoom level

### Requirement: Geocoder accepts a bare place number

The geocoder API SHALL treat a `locationid` made only of digits as the HERE named place `here:cm:namedplace:<digits>`. Any other `locationid` SHALL be looked up unchanged.

#### Scenario: Looking up a bare number

- **WHEN** a client posts `{ "locationid": "20236524" }` to `/geocoder`
- **THEN** the API looks up `here:cm:namedplace:20236524` at HERE and returns that place

#### Scenario: Looking up a full ID

- **WHEN** a client posts `{ "locationid": "here:af:streetsection:abc" }` to `/geocoder`
- **THEN** the API looks up `here:af:streetsection:abc` unchanged

### Requirement: Geocoder returns the display area

The geocoder API SHALL return a place's display area as a bounding box `[west, south, east, north]` in a `bbox` field when HERE provides one, and SHALL omit the field otherwise.

#### Scenario: Looking up a city

- **WHEN** a client posts `{ "locationid": "here:cm:namedplace:20236524" }` to `/geocoder`
- **THEN** the response contains the position and a `bbox` of four numbers around Kassel

#### Scenario: HERE returns no map view

- **GIVEN** HERE returns a result without a map view
- **WHEN** a client looks up its ID
- **THEN** the response has no `bbox` field
