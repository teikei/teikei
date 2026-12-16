# Design

## Context

See proposal.md for motivation. The embed map (`packages/embed/src/routes/Map.svelte`) renders svelte-maplibre's `NavigationControl` and `GeolocateControl` into MapLibre's `.maplibregl-ctrl-top-right` corner container. `NavigationControl` shows a compass by default (`showCompass` defaults to true). `MapLibre` sets no rotation props, so every rotation interaction is on. Control styling lives in `src/lib/design/map-controls.css`: the top-right container is offset `top: 3.75rem` and the attribution only gets a border radius, so MapLibre's default `rgba(255,255,255,.5)` background still shows. On mobile, the sidebar is a bottom sheet (default snap 52dvh, peek 156px).

## Goals / Non-Goals

**Goals:**

- Meet the `map-controls` spec using MapLibre's own control containers, props and handlers, plus CSS in the existing design file.

**Non-Goals:**

- Custom control components, changing the attribution content, `GeocoderPreviewMap.svelte`, and the legacy `packages/map`.

## Decisions

1. **Hide the compass with `showCompass={false}`** on `NavigationControl`. The zoom buttons stay in the same control. A custom control would be more code for no gain.
2. **Turn rotation off entirely.** Without a compass, an accidentally rotated map could not be reset. Pass `dragRotate={false}` and `pitchWithRotate={false}` to `MapLibre`. Touch and keyboard rotation have no prop, so an `$effect` calls `map.touchZoomRotate.disableRotation()` and `map.keyboard.disableRotation()` once `map` is bound. `pre-detail-camera.svelte.ts` keeps working unchanged because bearing and pitch stay 0. Alternative rejected: keep rotation and rely on users never rotating.
3. **Centre the stack with CSS on the corner container**, scoped to `@media (min-width: 768px)`: `.maplibregl-ctrl-top-right { top: 50%; transform: translateY(-50%); }`. Also drop the top margin of its first control (MapLibre adds `margin: 10px 10px 0 0`, so the first control's top margin would push the stack off-centre); later controls keep theirs as the gap between groups. The base rule keeps `top: 3.75rem` for mobile, so the stack stays clear of the bottom sheet and the existing mobile e2e test keeps passing. Alternatives rejected: centring on mobile too (the default 52dvh sheet would cover the stack), and moving the controls into an app-owned overlay (that would lose MapLibre's layout).
4. **Use a transparent attribution background, not the map background colour.** Set `background: transparent` on `.maplibregl-ctrl-attrib`, its compact variant and the compact toggle `.maplibregl-ctrl-attrib-button`. The map background (`map[450]` in `map-style.ts`) is computed in JS and has no CSS variable. Exposing one would be extra plumbing for a colour the issue names only as the second choice. MapLibre's dark default text is unreadable on the dark map surface of both themes, so the text and links use `--map-popup-foreground` (the existing light token for text on dark map surfaces) with a faint `--map-base` halo, and the black info icon is inverted. No background is added back.

## Risks / Trade-offs

- [Attribution text is harder to read over dark or busy map areas] → The palettes are muted. Check it visually in the `teikei` and `client-demo` themes, and set a light text colour from an existing map token.
- [`transform` on the top-right container creates a containing block] → Only the zoom and geolocate controls live there. The attribution is in bottom-right, so its expanded compact state is not affected.
- [Users lose rotation] → This is intended. A farm-finder map does not need it, and the issue asks to remove the rotation button.
