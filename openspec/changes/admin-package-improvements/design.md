# Design

## Context

For motivation, see proposal.md (Why). This change was converted from the earlier `specs/admin-package-improvements` spec and plan, written 2026-07-08 and rechecked against the code on 2026-12-07.

Facts checked against the installed packages:

- react-admin 5.14.7. `Resource` renders its `list` and `edit` elements with no props, so `props.permissions` inside a list component is always `undefined`. The dashboard does receive `permissions`, because it is rendered through `WithPermissions`.
- `ra-data-feathers` is a legacy function-style provider. react-admin 5 still supports it through `convertLegacyDataProvider`.
- `dataProvider.getList` returns `{ data, total }`. The dashboard's `stats.find(...)` only works by accident: `admin/stats` returns a raw array, and `ra-data-feathers` adds `.data` and `.total` to that array in place.
- The API sends `roles` as an array of integer ids.
- The API is the security boundary. The `authorize` hook and `src/permissions.ts` check scope, condition and fields for every `/admin/*` service, so role checks in the admin client only decide what to show.
- `permissions.ts` lets the `admin` role update `admin/users` fields `['name', 'email', 'phone', 'admin_email_notifications']`. The client sends `adminEmailNotifications`, and so do the users repository and the Kysely types.
- `.ncurc.js` rejects every `@mui/*` upgrade because of the deprecated `@mui/styles` engine.
- The `test` script is `echo 'noop'`. The API and `packages/embed` already use vitest.

## Goals / Non-Goals

**Goals:**

- Fix the bugs and auth gaps without changing the security model.
- Remove dead code and duplication, so the remaining work and later MUI upgrades touch less code.
- Give the package a working test entry point, so each group can land tests for its own work.

**Non-Goals:**

- Moving the admin package to TypeScript.
- Visual redesign. Apart from the listed polish, forms and lists should look the same as before.

## Decisions

### Input defaults in the theme, not wrapper components

Set `variant='standard'` and the margin once through MUI `components.defaultProps` in `theme.js`, then remove the per-input props. A wrapper-component library would mean replacing every input import and keeping the wrappers in sync with react-admin's props. Theme defaults remove the noise with no new API.

### One enumerations module for ids the API exposes as integers

Role ids (`ROLE_USER = 1`, `ROLE_ADMIN = 2`, `ROLE_SUPERADMIN = 3`), badge ids and user states live in `src/lib/enumerations.js`. Comparisons are numeric, because that is what the API returns. Badge filter values are numbers in both the toolbar and the sidebar. Where a form already loads badges from `admin/badges`, the filters use those records too.

### Fix the field name on the server

Feature 10 changes the field list in `permissions.ts` to `adminEmailNotifications` rather than mapping the key in the client. The client, repository and types already use camelCase, so the snake_case entry is the only odd one out. It's a one-word fix, and an API test checks both the allowed fields and a forbidden one (`roles`).

### Status fetched once, at module level

`useStatus` caches its promise at module level, using react-admin's react-query client if that turns out simpler. It exposes booleans and returns "all features off" when the fetch fails. Consumers check `features.emailCampaigns` instead of `=== 'true'`.

### Vitest with jsdom for the admin package

This matches the API and embed packages and reuses the existing testing-library dev dependencies. The first test renders the login page. Later groups add unit tests for pure helpers: the cron explanation, `findCountInStats` and the auth provider's `checkError`/`getPermissions`.

### Keep the `FilterLiveSearch` fork only with a documented reason

Try react-admin's exported `FilterLiveSearch` once the theme defaults are in place. Keep the fork only if a concrete gap remains, and explain that gap in a comment in the code.

## Risks / Trade-offs

- [The theme `defaultProps` change affects how every input renders] → Before merging that group, compare all six edit forms and all list filter bars side by side with the previous version.
- [The admin package has no automated coverage beyond the new tests] → Each task names its manual check against a locally running API. Run `npm run build` after every group.
- [Pessimistic deletes are slower than undoable ones] → That's intended. Deleting real user data should need a confirmation, as sending a campaign and deactivating a user already do.
- [The role-id string comparison is only *likely* broken] → Check the runtime type on a real record before fixing it. The guarded numeric comparison is correct either way.
