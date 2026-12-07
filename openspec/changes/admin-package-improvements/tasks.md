# Tasks

All commands run in `packages/admin` unless noted. After every group, `npm run build`, `npm test` and the root `npm run lint` must pass. Manual checks run against a locally running API (`npm run dev` plus `npm run dev:admin` at the repo root).

## 1. Test setup and dead code

- [ ] 1.1 Replace `App.test.jsx` and `setupTests.js` with a vitest + jsdom setup and one smoke test that renders the login page, and wire `npm test` to `vitest run`. Verify that `npm test` runs and passes.
- [ ] 1.2 Delete `src/components/DocsPage.jsx`, `src/components/EntriesChart.jsx`, `src/App.css` and `src/logo.svg`, after confirming nothing imports them. Delete the passthrough `src/components/Pagination.jsx` and use react-admin's `Pagination` directly, or give it real defaults. Verify that `grep` finds no references and `npm run build` succeeds.
- [ ] 1.3 Clean `index.html` (stale CRA comments, the dead `logo192.png` apple-touch-icon) and the icon references in `public/manifest.json`. Verify that the built page loads with no 404s for icons.

## 2. Permission, form and transform bugs

- [ ] 2.1 Use `usePermissions()` instead of `const { permissions } = props` in `src/resources/emailCampaigns.jsx` and `src/resources/emailMessages.jsx`. Verify that a superadmin sees working Delete buttons in both lists, a plain admin doesn't, and `grep` finds no list reading `permissions` from props.
- [ ] 2.2 Add `ROLE_USER`, `ROLE_ADMIN` and `ROLE_SUPERADMIN` to `src/lib/enumerations.js`. In `src/components/UserFormUserTab.jsx`, first check the runtime type of `roles` on a real record, then guard against `undefined` and compare numerically. Use the constants in the `users.jsx` quick filters. Verify that editing an admin or superadmin user shows the admin-origins select and the "Receive Admin Emails" toggle, a plain user hides them, and toggling roles shows or hides the section without a crash.
- [ ] 2.3 Fix the `UsersEdit` transform in `src/resources/users.jsx` so it strips `roles` and `adminOrigins` (not `origins`) using rest/spread, and make the `EmailCampaignsCreate` transform non-mutating as well. Verify that a plain admin's user edit PATCH contains neither field (devtools network tab) and that neither transform uses `delete`.
- [ ] 2.4 (repo root, `packages/api`) Change the admin `admin/users:update` field list in `src/permissions.ts` to `adminEmailNotifications`. Add to `src/services/__test__/adminUsers.test.ts`: an admin can patch `name`, `email`, `phone` and `adminEmailNotifications`, and gets 403 when patching `roles`. Verify that `npm test` passes in `packages/api` and that a plain admin can toggle "Receive Admin Emails" in the UI and the setting persists after reload.

## 3. Auth provider and status

- [ ] 3.1 Move `authProvider` from `App.jsx` into `src/authProvider.js`. `checkError` rejects on 401/403, and `getPermissions` rejects cleanly when the token is missing or can't be decoded. Add vitest tests for both. Verify that the tests pass, and that with a garbage `feathers-jwt` in localStorage, opening any list redirects to the login screen.
- [ ] 3.2 Move `useStatus` into `src/hooks/useStatus.js`. Fetch `/status` once per session, normalize the flags to booleans, and treat a failed fetch as all features off. Update `jobs.jsx`, `emailCampaigns.jsx` and `emailMessages.jsx` to check booleans, and fix the `hasCreate` flash in `EmailCampaignsList`. Verify that no module imports from `../App`, that navigating between Jobs, Email Campaigns and Email Messages makes at most one `/status` request, and that the lists still render with the API stopped and no unhandled rejection.

## 4. Dashboard and jobs hardening

- [ ] 4.1 Rework `src/components/Dashboard.jsx`: read the stats response explicitly (`.data` or a raw array), start from `null` and show placeholders, report errors through `useNotify`, and skip the fetch for users without the admin role. Make `findCountInStats` return a fallback for unknown resources or states, and cover it with a unit test. Verify that the test passes, the counts match the filtered lists, and with the API stopped an error notification appears and nothing is logged as an unhandled rejection.
- [ ] 4.2 In `src/resources/jobs.jsx`, move the cron explanation into a guarded helper that falls back to the raw string, and unit-test it. Replace the invalid `Datagrid sort={false}` with `sortable={false}` on each column. Guard `useRecordContext()` destructuring in `jobs.jsx`, in `EditUserButton` in `bounces.jsx`, and in `EntryEditButton` in `UserForm.jsx`. Verify that the helper test passes and that the jobs column headers can't be clicked to sort.
- [ ] 4.3 In `SendCampaignButton.jsx`, `UserStateChangeButton.jsx` and the jobs `RunButton`, remove `useEffect(() => refresh(), [isLoading])`. Use `onSuccess`/`onError` with `useNotify` and refresh exactly once on success. Verify that a failed send, run or state change shows an error notification, and a successful one refreshes the view once (network tab).

## 5. Theme defaults, styling and deduplication

- [ ] 5.1 In `src/components/AppMenu.jsx`, read the sidebar state with `useSidebarState()`, and remove the undefined `open`, the `lodash` import and `classnames`. Verify that the sidebar toggle switches the menu between 240px and 55px.
- [ ] 5.2 Add `components.defaultProps` to `src/theme.js` (standard variant, no margin) and remove the per-input `variant='standard'` and `margin='none'` props. Verify that `grep -rc "variant='standard'" src` totals 0 and, comparing side by side, the six edit forms and all list filter bars look unchanged.
- [ ] 5.3 Extract `FormToolbar` (Cancel and Save, with `variant='filled'` on Cancel everywhere), `AdminFormSection` and `AddressFormSection`, and use them in `FarmForm`, `DepotForm` and `InitiativeForm`. Extract the shared farms/depots/initiatives datagrid. Verify that all three edit forms and lists work as before and that the package's line count drops noticeably.
- [ ] 5.4 Merge `UserCountCard` and `EntryCountCard` into one `StatCard` (with `img` alt text and without the phantom `classes.card`). Replace `TwoElementRow`'s double margin with MUI `Stack`/`Grid` spacing, keeping `ratio`. Verify that the dashboard and the forms that use `TwoElementRow` look unchanged.
- [ ] 5.5 Move the remaining `makeStyles` usages (`Dashboard.jsx`, `AppBar.jsx`, `StatCard`) to `sx` or `styled`. Remove `@mui/styles` from `package.json` and from the `.ncurc.js` reject list. Verify that `grep -r makeStyles src` finds nothing and `npm run build` succeeds.
- [ ] 5.6 Remove the dependencies the earlier groups left unused (`recharts`, `date-fns`, `prop-types`, `classnames`, `@vitejs/plugin-react-refresh`), move `@vitejs/plugin-react-swc` to `devDependencies`, and make sure `lodash` is neither used nor declared. Verify that `npx depcheck` reports no unused or missing dependencies.

## 6. Filters

- [ ] 6.1 Convert the farms, depots, initiatives, users and email messages lists from `<Filter>` to `filters={[...]}` arrays. Verify that `grep -rn "<Filter\b" src` finds nothing and every list's filters still work.
- [ ] 6.2 Try react-admin's `FilterLiveSearch` in place of the fork in `src/components/FilterLiveSearch.jsx`. Keep the fork only with a comment in the code that names the concrete gap. Verify that live search still filters every list that uses it.
- [ ] 6.3 Extract shared `CountryFilterList` and `ActiveFilterList` components and use them in the farms, depots and initiatives sidebars. Verify that the sidebar filters behave as before.
- [ ] 6.4 In `farms.jsx`, use numbers for badge filter values in both the toolbar and the sidebar, centralize the badge ids (constants, or records loaded from `admin/badges`), and stop `toggleBadgeFilter` from mutating its `filters` argument. Verify that choosing a badge in the toolbar marks the sidebar item as selected, and the other way round.
- [ ] 6.5 In `users.jsx`, render the static filters immediately and wait only for the origins select. Verify that the users list shows its filter toolbar on first load.

## 7. UI polish

- [ ] 7.1 Replace the hardcoded `#266050` and `#fffcf9` in `AppBar.jsx` and `EmailCampaignForm.jsx` with palette values, and delete the commented-out "API Docs" block. Verify that `grep -rn "#266050\|#fffcf9" src` finds them only in `theme.js`.
- [ ] 7.2 Give each resource a distinct MUI icon through `<Resource icon>` and use those icons in `AppMenu.jsx`. Verify that each sidebar entry shows its own icon.
- [ ] 7.3 Label the login field "Email", with a custom login page or an i18n override, and extend the login smoke test to check the label. Verify that the test passes.
- [ ] 7.4 Set `mutationMode='pessimistic'` on the list `DeleteButton`s (farms, depots, initiatives, users and the email lists). Verify that deleting asks for confirmation before any request is sent.
- [ ] 7.5 Make the casing of datagrid headers and sidebar quick-filter labels consistent. Rename `FarmsFilterSidebar` to `FilterSidebar`. Move the email messages pagination comment onto the `Pagination` props. Verify by visually checking every list.
