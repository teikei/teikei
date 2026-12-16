# map-controls Specification

## Purpose

Defines which on-map controls the embed map (`packages/embed`) shows, where they are placed, how the attribution looks, and which camera interactions users have.

## Requirements

### Requirement: Map shows zoom and geolocate controls without a compass

The embed map SHALL show zoom in, zoom out and geolocate controls in a single right-hand control stack, and SHALL NOT show a compass (reset bearing) button.

#### Scenario: Controls rendered on load

- **WHEN** the map page has loaded
- **THEN** the zoom in, zoom out and geolocate buttons are visible in the top-right control container
- **AND** no compass button (`.maplibregl-ctrl-compass`) exists in the page

### Requirement: Map stays north-up

The embed map SHALL NOT let users rotate or tilt the map through mouse, touch or keyboard interaction, so the bearing stays at 0.

#### Scenario: Rotation gesture attempted

- **WHEN** a user performs a rotation interaction (right-button drag, ctrl-drag, or a keyboard rotation shortcut)
- **THEN** the map bearing remains 0

### Requirement: Control stack is vertically centred on wider viewports

On viewports at least 768px wide, the right-hand control stack SHALL be vertically centred at 50% of the map height, aligned to the right edge.

#### Scenario: Desktop viewport

- **WHEN** the map is shown in a 1280×900 viewport
- **THEN** the vertical centre of the control stack is within a few pixels of 50% of the map height

### Requirement: Controls stay reachable on mobile

On viewports narrower than 768px, the control stack SHALL stay in the top-right corner, where the bottom sheet in its default state does not cover it.

#### Scenario: Mobile viewport with sidebar open

- **WHEN** the map is shown in a 390×844 viewport with the sidebar bottom sheet open
- **THEN** the zoom in button is visible and can be clicked

### Requirement: Attribution has a transparent background

The attribution control, including its compact toggle, SHALL render on a transparent background while keeping its existing links and their order.

#### Scenario: Attribution rendered

- **WHEN** the map page has loaded
- **THEN** the computed background colour of the attribution control is transparent
- **AND** the attribution still contains its site, privacy, imprint and map data links in the existing order
