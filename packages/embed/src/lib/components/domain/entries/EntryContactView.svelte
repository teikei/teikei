<script lang="ts">
	import { SidebarScrollArea } from '$lib/components/layout';
	import EntryHeader from './EntryHeader.svelte';
	import EntryContactForm from './EntryContactForm.svelte';
	import { toastSuccess } from '$lib/utils/toast';
	import { getPlaceIcon } from '$lib/utils/marker-icons';
	import type { MainEntryType } from '$lib/types/entries';
	import * as m from '$lib/paraglide/messages.js';

	interface EntryContactViewProps {
		entryId: string;
		entryType: MainEntryType;
		/** Shown in the header so the sender knows which entry they are contacting. */
		entryName: string;
		/** Prefill values (from the authenticated session); fields stay editable. */
		initialName?: string;
		initialEmail?: string;
		/** Return to the profile view (Feature 5: the contact view replaces it). */
		onBack: () => void;
	}

	let {
		entryId,
		entryType,
		entryName,
		initialName = '',
		initialEmail = '',
		onBack
	}: EntryContactViewProps = $props();

	// A successful send returns to the profile with a toast (F5.4); the profile
	// remounts scrolled to the top (top-scroll on return, per plan task 5.1).
	function handleSent() {
		toastSuccess(m.entry_contact_success());
		onBack();
	}
</script>

<EntryHeader
	icon={getPlaceIcon(entryType)}
	title={entryName}
	backLabel={m.entry_contact_back()}
	backTestId="entry-contact-back"
	{onBack}
/>

<SidebarScrollArea>
	<div class="p-4">
		<EntryContactForm {entryId} {entryType} {initialName} {initialEmail} onSent={handleSent} />
	</div>
</SidebarScrollArea>
