<script lang="ts">
	import { navigating, page } from '$app/state';
	import { goto, invalidateAll } from '$app/navigation';
	import { authStore } from '$lib/stores/auth.svelte';
	import { IsMobile } from '$lib/hooks/is-mobile.svelte';
	import { ErrorState, SidebarScrollArea, SidebarShell } from '$lib/components/layout';
	import type {
		DepotFeature,
		EntryFeature,
		EntryFeatureCollection,
		MainEntryFeature
	} from '$lib/types/entries';
	import type { RegionOption } from '$lib/utils/regions';
	import {
		EntriesList,
		EntryContactView,
		EntryHeader,
		MyEntriesCreateActions,
		MyEntriesList,
		ProfileSkeleton
	} from '$lib/components/domain/entries';
	import { DepotEditor } from '$lib/components/domain/depots';
	import { FarmProfile } from '$lib/components/domain/farms';
	import { InitiativeProfile } from '$lib/components/domain/initiatives';
	import { MapSidebarHeader } from '$lib/components/domain/map';
	import { networkSelection } from '$lib/stores/network-selection.svelte';
	import { createEntrySelection } from '$lib/stores/entry-selection.svelte';
	import { createSidebarCollapse } from '$lib/stores/sidebar-collapse.svelte';
	import { createSidebarScope } from '$lib/stores/sidebar-scope.svelte';
	import { createSidebarSearch } from '$lib/stores/sidebar-search.svelte';
	import { getFirstAssociatedFarmId, showDepotMutationToast } from '$lib/utils/depot-feedback';
	import { createEntryActions } from '$lib/utils/entry-actions';
	import { deriveOwnedEntryIds } from '$lib/utils/entry-ownership';
	import { routeBuilders } from '$lib/utils/routes';
	import {
		depotEditorReturnRoute,
		depotEditRoute,
		entryEditorCancelRoute,
		entryEditRoute
	} from '$lib/utils/sidebar-navigation';
	import { resolveSidebarView } from '$lib/utils/sidebar-view';
	import type { LoadErrorKind } from '$lib/utils/load-error';
	import * as m from '$lib/paraglide/messages.js';

	const isMobile = new IsMobile();

	const MAX_VISIBLE_ENTRIES = 200;

	interface MapSidebarProps {
		entries?: EntryFeatureCollection;
		myEntries?: EntryFeatureCollection;
		isMyEntriesLoading?: boolean;
		myEntriesError?: boolean;
		onEntryClick?: (feature: EntryFeature, options?: { openPopup?: boolean }) => void;
		onDetailClose?: () => void;
		countryOptions?: RegionOption[];
		stateOptions?: RegionOption[];
		selectedCountry?: string;
		selectedState?: string | null;
		onCountryChange?: (countryCode: string) => void;
		onStateChange?: (stateCode: string | null) => void;
		onResetView?: () => void;
		onRefreshMyEntries?: () => void | Promise<void>;
		/** Restore the pre-detail map viewport when going "back" (F12.3). */
		onRestoreDetailView?: () => void;
	}

	let {
		entries,
		myEntries,
		isMyEntriesLoading = false,
		myEntriesError = false,
		onEntryClick,
		onDetailClose,
		countryOptions = [],
		stateOptions = [],
		selectedCountry = '',
		selectedState = null,
		onCountryChange,
		onStateChange,
		onResetView,
		onRefreshMyEntries,
		onRestoreDetailView
	}: MapSidebarProps = $props();

	// Factory order is load-bearing: effects run in creation order, so these must be
	// created scope → collapse → selection → search, the order their effects ran in
	// before the split. `collapse`'s forbid-collapse effect reads state its auth-modal
	// effect writes in the same tick, so a reorder regresses silently.
	const scope = createSidebarScope();
	const baseEntries = $derived.by(() =>
		scope.isMyEntriesScope ? (myEntries?.features ?? []) : (entries?.features ?? [])
	);

	const detailData = $derived(page.data.detailData);
	const contactData = $derived(page.data.contactData);
	const editorData = $derived(page.data.editorData);
	const depotDetailData = $derived(page.data.depotDetailData);
	const depotEditorData = $derived(page.data.depotEditorData);
	// Loaders catch fetch failures (via loadCatching) and return this kind so
	// the drawer shows a designed error state instead of SvelteKit's error page
	// (14.2). 'not-found' gets its own copy and no retry; 'unavailable' offers one.
	const loadError = $derived(page.data.loadError as LoadErrorKind | undefined);
	const view = $derived(
		resolveSidebarView({
			detailData,
			contactData,
			editorData,
			depotEditorData,
			loadError,
			navigatingToRouteId: navigating.to?.route.id
		})
	);
	const owned = $derived(deriveOwnedEntryIds(myEntries?.features ?? []));
	const collapse = createSidebarCollapse({
		isAuthModalRoute: () => scope.isAuthModalRoute,
		isNonListMode: () => view.isNonListMode,
		isTaskLevel: () => view.isTaskLevel,
		isMobile: () => isMobile.current
	});
	const selection = createEntrySelection({
		entries: () => entries,
		isMyEntriesScope: () => scope.isMyEntriesScope,
		focusedEntry: () => view.focusedEntry,
		onEntryClick: (feature, options) => onEntryClick?.(feature, options)
	});
	const search = createSidebarSearch({
		isMyEntriesScope: () => scope.isMyEntriesScope
	});
	const entryActions = createEntryActions({
		ownedFarmIds: () => owned.farms,
		onRefreshMyEntries: () => onRefreshMyEntries?.()
	});

	// Owners get edit affordances instead of a contact CTA, so a contact deep link
	// for an entry they own redirects to its profile. Ownership resolves async (the
	// myEntries load), so this also closes the view if it opened before it resolved.
	$effect(() => {
		if (contactData && owned.mainEntries.has(contactData.properties.id)) {
			handleContactBack();
		}
	});

	// Called from outside, e.g. on a map marker click.
	export function openDetailView(feature: EntryFeature) {
		void selection.handleEntryClick(feature, { triggerPan: false });
	}

	// Expose search focusing for the app-root keyboard shortcut (`/` and ⌘K).
	// Only the list level has a search, so this is a no-op everywhere else.
	export function focusSearch() {
		// The input is disabled in my-entries scope — focusing a disabled input is
		// a silent no-op, so bail.
		if (view.isNonListMode || scope.isMyEntriesScope) {
			return;
		}
		collapse.expand();
		search.focusInput();
	}

	const visibleFeatures = $derived(baseEntries.slice(0, MAX_VISIBLE_ENTRIES));
	const hasCappedEntries = $derived(baseEntries.length > visibleFeatures.length);

	function handleDepotSelectFromProfile(depot: DepotFeature) {
		onEntryClick?.(depot as EntryFeature, { openPopup: true });
	}

	function handleDepotEditFromProfile(depot: DepotFeature) {
		void goto(depotEditRoute(depot.properties.id, detailData?.properties.id));
	}

	function handleAddDepotFromProfile() {
		const farmId = detailData?.properties.id;
		if (!farmId) {
			return;
		}
		void goto(routeBuilders.depot.createForFarm(farmId));
	}

	function handleCloseDetail() {
		// Closing the profile (route leave) is the lifecycle boundary for depot
		// emphasis — clear here, not on popup close, so dismissing only the map
		// popup keeps the selected depot highlighted while the profile stays open.
		networkSelection.clear();
		goto(routeBuilders.home());
		onDetailClose?.();
	}

	// Back returns to the list as it was: restore the pre-detail map viewport and
	// the list scroll position (F12.3).
	function handleDetailBack() {
		selection.requestScrollRestore();
		onRestoreDetailView?.();
		handleCloseDetail();
	}

	// Escape on the app root leaves a profile (or its load error) like Back. Task
	// levels ignore it so unsaved editor/contact input is never dropped.
	export function closeSelection(): boolean {
		if (view.shellMode !== 'detail') {
			return false;
		}
		handleDetailBack();
		return true;
	}

	// Back from the contact view (and a successful send) returns to the profile.
	// `replaceState` (as in `handleEditorCancel`) drops the contact entry rather
	// than stacking a second profile entry on top of it, so returning here twice
	// never buries the list under a pile of history.
	function handleContactBack() {
		if (!contactData) {
			return;
		}
		void goto(routeBuilders.entryDetail(contactData.properties.type, contactData.properties.id), {
			replaceState: true
		});
	}

	function handleEditFromDetail() {
		if (detailData) {
			void goto(entryEditRoute(detailData));
		}
	}

	async function handleEditorCancel() {
		if (editorData) {
			await goto(entryEditorCancelRoute(editorData.mode, detailData), { replaceState: true });
		}
	}

	// Both saving an edit and creating a new entry land on the read profile
	// (Feature 9): creation reuses the same section form as editing, so the owner
	// has already filled the whole form — no separate edit-mode refinement step.
	async function handleEditorSaved(savedEntry: MainEntryFeature) {
		await goto(routeBuilders.entryDetail(savedEntry.properties.type, savedEntry.properties.id), {
			replaceState: true
		});
	}

	const depotReturnFarmId = $derived(scope.parsedRoute.query.get('farm'));

	async function handleDepotEditorCancel() {
		await goto(depotEditorReturnRoute(depotReturnFarmId), { replaceState: true });
	}

	async function handleDepotEditorSaved(savedDepot: DepotFeature) {
		const action = depotEditorData?.mode === 'edit' ? 'updated' : 'created';
		// Returning to the originating farm profile needs no redundant "show farm" action.
		const toastFarmId = depotReturnFarmId ? null : getFirstAssociatedFarmId(savedDepot);
		await goto(depotEditorReturnRoute(depotReturnFarmId), { replaceState: true });
		showDepotMutationToast(action, toastFarmId);
	}

	function handleOpenAllEntriesScope() {
		void goto(routeBuilders.home());
	}

	function handleOpenMyEntriesScope() {
		void goto(routeBuilders.myEntries());
	}
</script>

<!-- Profiles and task levels have no search (see "Sidebar navigation" in
     packages/embed/README.md); a failed profile load keeps only the way back. -->
{#snippet detailErrorHeader()}
	<EntryHeader
		backLabel={m.nav_go_back()}
		backTestId="entry-detail-back"
		onBack={handleDetailBack}
	/>
{/snippet}
<SidebarShell
	bind:collapsed={() => collapse.collapsed, (value) => (collapse.collapsed = value)}
	mode={view.shellMode}
>
	{#if view.isNavigatingToDataRoute}
		<ProfileSkeleton />
	{:else if loadError === 'not-found'}
		{@render detailErrorHeader()}
		<ErrorState
			title={m.errors_not_found_title()}
			description={m.errors_not_found_description()}
			testId="detail-error-state"
		/>
	{:else if loadError}
		{@render detailErrorHeader()}
		<ErrorState onRetry={() => void invalidateAll()} testId="detail-error-state" />
	{:else if view.showDepotEditor && depotEditorData}
		{#key `${depotEditorData.mode}:${depotDetailData?.properties.id ?? 'new'}:${depotReturnFarmId ?? ''}`}
			<DepotEditor
				editorData={depotEditorData}
				entry={depotDetailData}
				presetFarmId={depotReturnFarmId}
				onCancel={handleDepotEditorCancel}
				onSaved={handleDepotEditorSaved}
			/>
		{/key}
	{:else if view.isFarmEditor && editorData}
		{#key `farm-edit:${detailData?.properties.id ?? 'new'}`}
			<FarmProfile
				entry={detailData}
				mode="edit"
				{editorData}
				canEdit={detailData ? owned.mainEntries.has(detailData.properties.id) : false}
				ownedDepotIds={owned.depots}
				onCancel={handleEditorCancel}
				onSaved={handleEditorSaved}
				onDepotSelect={handleDepotSelectFromProfile}
				onDepotEdit={handleDepotEditFromProfile}
				onDepotDelete={entryActions.deleteDepotFromProfile}
				onAddDepot={handleAddDepotFromProfile}
				selectedDepotId={networkSelection.selectedDepotId}
			/>
		{/key}
	{:else if view.isInitiativeEditor && editorData}
		{#key `initiative-edit:${detailData?.properties.id ?? 'new'}`}
			<InitiativeProfile
				entry={detailData}
				mode="edit"
				{editorData}
				canEdit={detailData ? owned.mainEntries.has(detailData.properties.id) : false}
				onCancel={handleEditorCancel}
				onSaved={handleEditorSaved}
			/>
		{/key}
	{:else if view.showContact && contactData}
		{#if !scope.isAuthInitialized}
			<!-- The form snapshots its prefill props at mount and never re-syncs, so a
			     contact deep link must wait for the session before mounting it —
			     otherwise a signed-in sender gets empty name/email fields. -->
			<ProfileSkeleton />
		{:else}
			{#key `contact:${contactData.properties.id}`}
				<EntryContactView
					entryId={contactData.properties.id}
					entryType={contactData.properties.type}
					entryName={contactData.properties.name}
					initialName={authStore.user?.name ?? ''}
					initialEmail={authStore.user?.email ?? ''}
					onBack={handleContactBack}
				/>
			{/key}
		{/if}
	{:else if view.isFarmDetail && detailData}
		{#key `farm:${detailData.properties.id}`}
			<FarmProfile
				entry={detailData}
				mode="read"
				canEdit={owned.mainEntries.has(detailData.properties.id)}
				ownedDepotIds={owned.depots}
				onBack={handleDetailBack}
				onEdit={handleEditFromDetail}
				onDepotSelect={handleDepotSelectFromProfile}
				onDepotEdit={handleDepotEditFromProfile}
				onDepotDelete={entryActions.deleteDepotFromProfile}
				onAddDepot={handleAddDepotFromProfile}
				selectedDepotId={networkSelection.selectedDepotId}
			/>
		{/key}
	{:else if view.isInitiativeDetail && detailData}
		{#key `initiative:${detailData.properties.id}`}
			<InitiativeProfile
				entry={detailData}
				mode="read"
				canEdit={owned.mainEntries.has(detailData.properties.id)}
				onBack={handleDetailBack}
				onEdit={handleEditFromDetail}
			/>
		{/key}
	{:else}
		<MapSidebarHeader
			bind:collapsed={() => collapse.collapsed, (value) => (collapse.collapsed = value)}
			bind:searchValue={() => search.value, (value) => (search.value = value)}
			bind:searchInputEl={() => search.inputEl, (value) => (search.inputEl = value)}
			isUserAuthenticated={scope.isUserAuthenticated}
			isMyEntriesScope={scope.isMyEntriesScope}
			showSearchSuggestions={search.showSuggestions}
			isSearchLoading={search.isLoading}
			searchSuggestions={search.suggestions}
			{countryOptions}
			{stateOptions}
			{selectedCountry}
			{selectedState}
			onOpenAllEntriesScope={handleOpenAllEntriesScope}
			onOpenMyEntriesScope={handleOpenMyEntriesScope}
			onCountrySelect={(countryCode) => onCountryChange?.(countryCode)}
			onStateSelect={onStateChange}
		/>
		{#if !collapse.effectiveCollapsed}
			<SidebarScrollArea
				bind:ref={() => selection.listScrollEl, (value) => (selection.listScrollEl = value)}
			>
				{#if scope.isMyEntriesScope}
					<MyEntriesCreateActions onCreate={entryActions.createEntry} />
					<MyEntriesList
						features={baseEntries as EntryFeature[]}
						isLoading={isMyEntriesLoading}
						hasError={myEntriesError}
						onRetry={() => void onRefreshMyEntries?.()}
						onEntryClick={(feature) => void selection.handleEntryClick(feature)}
						onEditEntry={entryActions.editEntry}
						onDeleteEntry={entryActions.deleteEntry}
						onRowActionTrigger={entryActions.stopRowActionEvent}
					/>
				{:else}
					<EntriesList
						features={visibleFeatures as EntryFeature[]}
						totalCount={baseEntries.length}
						{hasCappedEntries}
						onEntryClick={(feature) => void selection.handleEntryClick(feature)}
						{onResetView}
					/>
				{/if}
			</SidebarScrollArea>
		{/if}
	{/if}
</SidebarShell>
