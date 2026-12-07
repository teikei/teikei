# Proposal

## Why

`packages/admin` started on Create React App, moved to Vite and was upgraded to react-admin 5, but much of its code still follows react-admin 3 patterns. An audit on 2026-07-08 found real bugs, auth gaps, heavy duplication and dead code. A recheck on 2026-12-07 against the current code (after the Kysely and TypeScript migration of the API) confirmed that every finding still holds. Admins hit some of these bugs today: superadmins never see Delete buttons in the email lists, an expired session never logs out, and a plain admin can't change a user's "Receive Admin Emails" setting.

## What Changes

Bugs:

- Email campaign and email message lists read `permissions` from props, which react-admin 5 never passes, so their Delete buttons never render. Use `usePermissions()`.
- `AppMenu` reads an undefined `open`, which resolves to `window.open`, so the sidebar never collapses. Use `useSidebarState()`.
- The user form compares role ids as strings, but the API returns integers, so the admin-origins and notifications section is likely never shown. Guard against `undefined` roles and move the role ids into `src/lib/enumerations.js`.
- The `UsersEdit` transform deletes `origins`, but the form field is `adminOrigins`. Make it and the `EmailCampaignsCreate` transform return new objects instead of mutating their input.
- The API lets the `admin` role patch `admin_email_notifications`, but the client and repository use `adminEmailNotifications`, so the patch fails with 403. Fix the field list in `packages/api/src/permissions.ts`.

Auth and data handling:

- `authProvider` gets its own module. `checkError` logs out on 401/403, and `getPermissions` rejects cleanly when the token is missing or can't be decoded. `useStatus` moves out of `App.jsx`, which removes the circular import.
- `/status` is fetched once per session, its feature flags are normalized to booleans, and a failed fetch means all features are off.
- The dashboard reads the stats response explicitly, shows placeholders while loading, reports errors through `useNotify`, and falls back to a default instead of throwing on unknown resources.
- Jobs list: an invalid cron string no longer crashes the list, sorting is disabled per column, and the RPC buttons (send campaign, run job, change user state) report errors and refresh exactly once.

Maintenance:

- Delete dead CRA leftovers (`DocsPage`, `EntriesChart`, `App.css`, `logo.svg`, the passthrough `Pagination`, the stale `App.test.jsx`) and the dependencies they leave unused. Add a vitest smoke test as the package's first real test.
- Set the input defaults (`variant`, `margin`) once in the theme instead of on 167 inputs. Extract the address section, admin column, form toolbar, entry datagrid and stat card that the forms and lists repeat. Replace `makeStyles` and remove `@mui/styles`, which currently blocks MUI upgrades.
- Pass filters as arrays (react-admin 5 style) instead of `<Filter>`. Share the country and active filter lists, use one value type for badge filters, and render the users list filters without waiting for origins to load.
- UI polish: theme colors instead of hardcoded hex values, a distinct icon per resource, "Email" as the login label, pessimistic (confirmed) deletes, and consistent label casing.

Out of scope:

- Replacing `feathers-client` v2 / `ra-data-feathers`. react-admin 5 still supports the legacy provider through `convertLegacyDataProvider`.
- Create views for farms, depots, initiatives and users. Entries are created on the map, and admins only edit them.
- Translation cleanup beyond the login label.
- Moving the JWT out of localStorage, or other changes to the auth architecture.
- Changing the API stats service to return a paginated response.
- Any change to `packages/map` or `packages/embed`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. These are bug fixes and refactors of the admin UI that restore intended behavior, plus one fix to a permission field list. No main spec describes the admin UI, so the change sets `skip_specs: true`.

## Impact

- `packages/admin`: most of `src/components` and `src/resources`, `App.jsx`, `theme.js`, `package.json`, `.ncurc.js`, `index.html`, `public/manifest.json`. New modules `src/authProvider.js` and `src/hooks/useStatus.js`. New vitest setup.
- `packages/api`: one field name in `src/permissions.ts`, plus a test in `src/services/__test__/adminUsers.test.ts`.
- Dependencies removed from admin: `@mui/styles`, `@vitejs/plugin-react-refresh`, and `recharts`, `date-fns`, `prop-types` and `classnames` if nothing uses them any more. `@vitejs/plugin-react-swc` moves to `devDependencies`, and `vitest` is added.
- The admin package currently has no automated tests. Acceptance relies on `npm run build`, the new vitest tests and manual checks against a locally running API.
